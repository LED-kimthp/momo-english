// 효과음: 소리 파일 없이 그 자리에서 만들어 냅니다. 화면에서 움직이는 것마다 제 소리가 나게 합니다.
// fx(이름, { at: 화면의 가로 자리 0–1, size: 크기 0.5–2, t: 길이(초) })
export function createSounds(ctx, bus) {
  let out = bus, start = 0, big = 1; // 지금 만드는 소리의 자리와 크기
  // keep: 끝나기 전까지 그대로 이어지는 소리 (미끄러지기, 엔진, 바람)
  const cut = (g, s, t, v, attack = 0.012, keep = false) => {
    const up = s + Math.min(attack, t / 2);
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), up);
    if (keep) g.gain.setValueAtTime(Math.max(0.0002, v), Math.max(up, s + t * 0.62));
    g.gain.exponentialRampToValueAtTime(keep ? 0.004 : 0.0001, s + t);
    g.gain.linearRampToValueAtTime(0, s + t + 0.015);
  };
  function tone(f, { to = f, t = 0.15, at = 0, type = 'sine', v = 0.5, wob = 0, speed = 7, attack, keep } = {}) {
    const s = start + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f / big, s);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to / big), s + t);
    if (wob) { // 떨리는 소리
      const l = ctx.createOscillator(), d = ctx.createGain();
      l.frequency.value = speed;
      d.gain.value = wob;
      l.connect(d).connect(o.frequency);
      l.start(s); l.stop(s + t + 0.02);
    }
    cut(g, s, t, v, attack, keep);
    o.connect(g).connect(out);
    o.start(s);
    o.stop(s + t + 0.02);
  }
  let hiss = null;
  function noise({ t = 0.1, at = 0, f = 1800, to = f, v = 0.5, q = 0.8, type = 'bandpass', attack = 0.004, keep } = {}) {
    if (!hiss) {
      hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = start + at, src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = hiss;
    src.loop = true;
    lp.type = type;
    lp.frequency.setValueAtTime(f / big, s);
    lp.frequency.exponentialRampToValueAtTime(Math.max(40, to / big), s + t);
    lp.Q.value = q;
    cut(g, s, t, v, attack, keep);
    src.connect(lp).connect(g).connect(out);
    src.start(s, Math.random());
    src.stop(s + t + 0.02);
  }
  const many = (n, gap, f) => { for (let i = 0; i < n; i++) f(i, i * gap); };
  const rnd = (a, b) => a + Math.random() * (b - a);

  const FX = {
    // 누르기와 알림
    tap: () => tone(520, { to: 700, t: 0.09, v: 0.3 }),
    click: () => { noise({ t: 0.03, f: 3200, v: 0.7 }); tone(900, { to: 500, t: 0.04, v: 0.25 }); },
    no: () => tone(260, { to: 200, t: 0.18, type: 'triangle', v: 0.35 }),
    mic: () => tone(660, { to: 990, t: 0.12, v: 0.3 }),
    ask: () => { tone(523, { t: 0.13, type: 'triangle', v: 0.34 }); tone(659, { to: 988, at: 0.13, t: 0.24, type: 'triangle', v: 0.36 }); }, // 응? 하고 올라가는 소리
    echo: () => { tone(1250, { to: 2000, t: 0.08, v: 0.22 }); tone(1500, { to: 2500, at: 0.11, t: 0.09, v: 0.24 }); tone(2100, { to: 1300, at: 0.22, t: 0.1, v: 0.2 }); }, // 앵무새 짹짹
    // 기쁜 소리
    star: () => [784, 988, 1319].forEach((f, i) => tone(f, { at: i * 0.08, t: 0.28, type: 'triangle', v: 0.4 })),
    sparkle: () => many(7, 0.055, (i, at) => tone(rnd(1500, 3600), { at, t: 0.22, v: 0.13 })),
    tada: () => { [523, 659, 784].forEach((f, i) => tone(f, { at: i * 0.11, t: 0.2, type: 'triangle', v: 0.4 })); [1047, 784, 659, 523].forEach((f) => tone(f, { at: 0.36, t: 0.8, type: 'triangle', v: 0.26 })); noise({ at: 0.36, t: 0.9, f: 7000, v: 0.28, type: 'highpass' }); tone(120, { to: 55, at: 0.36, t: 0.22, v: 0.7 }); },
    bell: () => { [1, 2.76, 5.4].forEach((k, i) => tone(880 * k, { t: 1.1 / (i + 1), v: 0.3 / (i + 1) })); },
    coin: () => { tone(988, { t: 0.09, type: 'square', v: 0.12 }); tone(1319, { at: 0.08, t: 0.4, type: 'square', v: 0.12 }); },
    drum: () => { many(14, 0.045, (i, at) => noise({ at, t: 0.05, f: 900, v: 0.25 + i * 0.05, q: 0.6 })); tone(130, { to: 60, at: 0.66, t: 0.25, v: 0.8 }); noise({ at: 0.66, t: 0.8, f: 6000, v: 0.35, type: 'highpass' }); }, // 두구두구 짠
    // 움직이는 소리
    whoosh: ({ t = 0.45 } = {}) => noise({ t, f: 350, to: 1500, v: 0.75, q: 0.7, attack: t * 0.4, keep: true }),
    slide: ({ t = 0.4 } = {}) => noise({ t, f: 500, to: 1100, v: 0.4, q: 1.2, attack: t * 0.35, keep: true }),
    up: ({ t = 0.5 } = {}) => tone(330, { to: 1250, t, type: 'sine', v: 0.32, wob: 14, attack: 0.05, keep: true }), // 휘이익 올라가는 피리
    down: ({ t = 0.5 } = {}) => tone(1250, { to: 260, t, type: 'sine', v: 0.32, wob: 14, attack: 0.05, keep: true }),
    grow: ({ t = 0.6 } = {}) => { tone(110, { to: 520, t, type: 'sawtooth', v: 0.13, wob: 10, speed: 18, keep: true }); tone(165, { to: 780, t, type: 'triangle', v: 0.3, keep: true }); },
    shrink: ({ t = 0.5 } = {}) => { tone(900, { to: 1900, t: t * 0.4, type: 'triangle', v: 0.16 }); tone(1500, { to: 380, t, type: 'triangle', v: 0.28, wob: 30, speed: 20 }); },
    roll: ({ t = 0.8 } = {}) => many(Math.max(4, Math.round(t / 0.075)), 0.075, (i, at) => noise({ at, t: 0.07, f: i % 2 ? 240 : 330, v: 3, q: 1.6 })), // 데굴데굴
    boing: () => { tone(170, { to: 520, t: 0.26, type: 'triangle', v: 0.42, wob: 26, speed: 24 }); },
    spring: () => tone(240, { to: 420, t: 0.6, type: 'triangle', v: 0.4, wob: 90, speed: 15 }),
    step: () => { noise({ t: 0.05, f: 420, v: 0.9 }); tone(150, { to: 80, t: 0.07, v: 0.4 }); },
    steps: () => many(4, 0.16, (i, at) => { noise({ at, t: 0.05, f: i % 2 ? 380 : 480, v: 0.9 }); tone(i % 2 ? 140 : 165, { to: 80, at, t: 0.07, v: 0.4 }); }),
    thud: () => { tone(140, { to: 45, t: 0.22, v: 0.9 }); noise({ t: 0.12, f: 260, v: 1 }); },
    flap: () => many(5, 0.09, (i, at) => noise({ at, t: 0.07, f: 700, to: 300, v: 0.7, q: 0.6, attack: 0.02 })),
    // 물건 소리
    pop: () => { noise({ t: 0.09, f: 1500, v: 1.2 }); tone(420, { to: 90, t: 0.12, v: 0.5 }); },
    bang: () => { noise({ t: 0.5, f: 1200, to: 120, v: 1.6, q: 0.4 }); tone(160, { to: 38, t: 0.45, v: 1 }); many(6, 0.07, (i, at) => noise({ at: at + 0.12, t: 0.05, f: rnd(1500, 4500), v: 0.35 })); }, // 펑!
    crash: () => { noise({ t: 1.1, f: 5200, v: 0.6, type: 'highpass' }); many(7, 0.05, (i, at) => { tone(rnd(300, 1500), { at, t: 0.12, type: 'square', v: 0.09 }); noise({ at, t: 0.06, f: rnd(400, 2600), v: 0.8 }); }); }, // 와장창
    door: () => { tone(210, { to: 330, t: 0.5, type: 'sawtooth', v: 0.09, wob: 34, speed: 27, attack: 0.08 }); noise({ at: 0.5, t: 0.09, f: 300, v: 1.1 }); },
    knock: () => many(3, 0.17, (i, at) => { tone(230, { to: 130, at, t: 0.07, v: 0.7 }); noise({ at, t: 0.04, f: 900, v: 0.7 }); }),
    zip: () => tone(300, { to: 1900, t: 0.3, type: 'sawtooth', v: 0.18, wob: 60, speed: 70, keep: true }),
    splash: () => { noise({ t: 0.5, f: 1800, to: 500, v: 1.1, q: 0.5 }); many(6, 0.06, (i, at) => tone(rnd(500, 1100), { to: rnd(1200, 1900), at: at + 0.1, t: 0.07, v: 0.16 })); },
    bubble: () => many(4, 0.09, (i, at) => tone(rnd(280, 480), { to: rnd(900, 1300), at, t: 0.08, v: 0.26 })),
    drip: () => tone(700, { to: 1500, t: 0.07, v: 0.35 }),
    munch: () => many(3, 0.17, (i, at) => noise({ at, t: 0.1, f: 900, v: 1.4, q: 1.4 })),
    crunch: () => many(5, 0.05, (i, at) => noise({ at, t: 0.05, f: rnd(1400, 3400), v: 0.8, q: 1.2 })),
    crack: () => { many(3, 0.12, (i, at) => noise({ at, t: 0.04, f: 2600 + i * 500, v: 1, q: 2 })); noise({ at: 0.36, t: 0.16, f: 1800, v: 1 }); }, // 알에 금 가는 소리
    squish: () => { noise({ t: 0.18, f: 500, to: 1300, v: 1.1, q: 2 }); tone(180, { to: 330, t: 0.16, v: 0.35, wob: 30, speed: 30 }); },
    burp: () => many(9, 0.045, (i, at) => tone(105 - i * 4 + (i % 2) * 22, { to: 70, at, t: 0.07, type: 'sawtooth', v: 0.4 })),
    sneeze: () => { noise({ t: 0.4, f: 700, to: 2400, v: 0.35, attack: 0.3 }); noise({ at: 0.46, t: 0.28, f: 2600, to: 700, v: 1.5, q: 0.5 }); tone(620, { to: 210, at: 0.46, t: 0.2, type: 'triangle', v: 0.4 }); },
    snore: () => { noise({ t: 0.8, f: 180, to: 330, v: 1.1, q: 2.4, attack: 0.4, keep: true }); tone(900, { to: 1500, at: 0.95, t: 0.5, v: 0.07, wob: 40 }); },
    // 탈것과 날씨
    honk: () => { [0, 0.2].forEach((at) => [392, 494].forEach((f) => tone(f, { at, t: 0.15, type: 'square', v: 0.13 }))); },
    engine: ({ t = 1 } = {}) => { tone(62, { to: 105, t, type: 'sawtooth', v: 0.24, wob: 9, speed: 23, attack: 0.1, keep: true }); tone(124, { to: 210, t, type: 'square', v: 0.07, wob: 14, speed: 23, attack: 0.1, keep: true }); },
    brake: () => tone(1500, { to: 760, t: 0.42, type: 'sawtooth', v: 0.16, wob: 60, speed: 40, keep: true }),
    train: () => { many(8, 0.13, (i, at) => noise({ at, t: 0.08, f: i % 4 ? 1500 : 900, v: 0.6 })); [622, 740, 932].forEach((f) => tone(f, { at: 0.15, t: 0.7, type: 'triangle', v: 0.17, attack: 0.08, keep: true })); },
    rocket: ({ t = 1.4 } = {}) => { noise({ t, f: 220, to: 1300, v: 1.3, q: 0.4, attack: t * 0.3, keep: true }); tone(70, { to: 420, t, type: 'sawtooth', v: 0.14, wob: 12, speed: 31 }); },
    wind: ({ t = 1.2 } = {}) => noise({ t, f: 420, to: 900, v: 0.6, q: 3.5, attack: t * 0.45, keep: true }),
    rain: ({ t = 1.4 } = {}) => { noise({ t, f: 5200, v: 0.14, type: 'highpass', attack: 0.2 }); many(Math.round(t * 11), 0.09, (i, at) => tone(rnd(900, 2100), { to: rnd(1400, 2600), at: at + rnd(0, 0.05), t: 0.04, v: 0.08 })); },
    thunder: () => { noise({ t: 1.4, f: 160, to: 60, v: 2, q: 0.5 }); many(4, 0.13, (i, at) => noise({ at, t: 0.2, f: rnd(90, 260), v: 1.2 })); },
  };
  const LOUD = { sparkle: 1.7, coin: 2, slide: 2, door: 1.8, flap: 1.6, bubble: 1.4, snore: 2, engine: 1.3, honk: 1.4, wind: 2.2, rain: 1.8, whoosh: 1.2, bang: 0.75, sneeze: 0.8 }; // 재어 보고 맞춘 크기
  FX.names = () => Object.keys(FX).filter((k) => k !== 'names');
  FX.play = (name, { at = 0.5, size = 1, t, v = 1 } = {}) => {
    if (!FX[name] || name === 'play') return;
    start = ctx.currentTime;
    big = Math.max(0.4, Math.min(2.5, size)) ** 0.6; // 큰 것은 낮게, 작은 것은 높게
    const g = ctx.createGain(), side = ctx.createStereoPanner?.();
    g.gain.value = v * (LOUD[name] || 1);
    if (side) { side.pan.value = Math.max(-0.8, Math.min(0.8, (at - 0.5) * 1.6)); g.connect(side).connect(bus); } else g.connect(bus);
    out = g;
    FX[name](t ? { t } : {});
    setTimeout(() => { g.disconnect(); side?.disconnect(); }, 4000);
  };
  return FX;
}
