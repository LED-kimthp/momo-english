"""앱 음성(audio/*.mp3)을 만드는 스크립트.

공개 음성 모델 Kokoro-82M (Apache-2.0)을 씁니다.
  pip install kokoro-onnx soundfile numpy   (ffmpeg 필요)
  node tools/clips.mjs > clips.json
  python tools/voice.py clips.json model.onnx voices.bin audio [바꿀 clip id ...]

낱말 하나만 만들면 앞에 짧은 "어" 소리가 붙습니다. 그래서 낱말(w- c- l- z- cnt-)은
"Listen: tree!"처럼 문장으로 만든 뒤 뒷부분만 잘라 씁니다. 받아쓰기로 확인해 고른
앞말과 속도는 tools/takes.json 에 있습니다.
"""
import io, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

VOICE = {"momo": "af_heart", "kid": "af_bella"}
SOLO = re.compile(r"^(w|c|l|z|cnt)-")
TAKES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "takes.json")


def speak(k, text, who="momo", speed=0.9):
    return k.create(text, voice=VOICE[who], speed=speed, lang="en-us", trim=False)


def solo(k, text, lead, speed):
    """앞말 뒤의 조용한 틈을 찾아 그 뒤만 돌려줍니다."""
    if not lead:
        return speak(k, text, speed=speed)
    a, sr = speak(k, f"{lead} {text}", speed=speed)
    n = int(sr * 0.01)
    rms = np.array([np.sqrt(np.mean(a[i:i + n] ** 2)) for i in range(0, len(a) - n, n)])
    start = int(np.argmax(rms > 0.02)) + 15
    run = 0
    for i in range(start, len(rms)):
        run = run + 1 if rms[i] < 0.008 else 0
        if run >= 4:
            while i < len(rms) and rms[i] < 0.008:
                i += 1
            return a[max(0, (i - 2) * n):], sr
    return None, sr


def finish(a, sr, path):
    # 앞뒤 무음을 정리하되 끝소리(t, k, s)가 잘리지 않게 여유를 둡니다.
    loud = np.where(np.abs(a) > 0.006)[0]
    a = a[max(0, loud[0] - int(sr * 0.03)): loud[-1] + int(sr * 0.14)].copy()
    a = a / max(1e-6, np.abs(a).max()) * 0.89
    n = int(sr * 0.008)
    a[:n] *= np.linspace(0, 1, n)
    a[-n * 4:] *= np.linspace(1, 0, n * 4)
    wav = io.BytesIO()
    sf.write(wav, a, sr, format="WAV")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "-", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ar", "24000", "-ac", "1", "-b:a", "40k", path], input=wav.getvalue(), check=True)
    return len(a) / sr


if __name__ == "__main__":
    src, model, voices, out, *only = sys.argv[1:]
    clips = [c for c in json.load(open(src, encoding="utf-8")) if not only or c["id"] in only]
    takes = json.load(open(TAKES, encoding="utf-8")) if os.path.exists(TAKES) else {}
    os.makedirs(out, exist_ok=True)
    k = Kokoro(model, voices)

    def make(c):
        if SOLO.match(c["id"]):
            a, sr = solo(k, c["text"], *takes.get(c["id"], ["Listen:", 0.85]))
        else:
            a, sr = speak(k, c["text"], c["who"], c.get("speed", 0.9))
        return finish(a, sr, f"{out}/{c['id']}.mp3")

    with ThreadPoolExecutor(2) as ex:
        total = sum(ex.map(make, clips))
    print(f"{len(clips)} clips, {total:.0f}s")
