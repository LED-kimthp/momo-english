// 보호자 방: 톱니바퀴를 1초 넘게 꾹 눌러야 열립니다.
import { h } from './ui.js';
import { WORDS, SENTENCES } from './content.js';
import { state, save, reset } from './store.js';
import { keepVoice } from './audio.js';
import { retryMic, denied, missing } from './speech.js';
import { TINT } from './crew.js';
import { tuneMusic } from './music.js';
import { madeOn, refresh } from './fresh.js';
import { byPass, findHelper, forgetKey, hasHelper, leaveDoor, ownKey, report, saveKey, viaOnline } from './helper.js';

const SAID = {
  ok: '연결됐어요! 이제 모모가 아이 말을 더 잘 알아들어요.',
  link: '지금은 인터넷 주소가 복사되어 있어요. 키를 다시 복사한 뒤 한 번 더 눌러 주세요.',
  empty: '복사된 글이 없어요. 키를 복사한 뒤 다시 눌러 주세요.',
  cut: '가운데가 점으로 줄여진 키예요. 전체 키는 만들 때 한 번만 보여요. 적어 둔 곳이 없으면 위의 "새 키 만들기"로 새로 만들어 주세요.',
  other: '다른 회사의 키 같아요. Claude 키는 sk-ant- 로 시작해요.',
  shape: (n) => `지금 복사된 글은 ${n}자이고, 키가 아니에요. Claude 키는 sk-ant- 로 시작해요. 키를 다시 복사한 뒤 눌러 주세요.`,
  refused: 'Claude가 받아 주지 않는 키예요. 일부만 복사됐거나 지워진 키일 수 있어요. 새 키를 만들어 넣어 주세요.',
  scope: '작업 공간이 정해지지 않은 키 같아요. 새 키를 만들 때 Scope에서 Organization 말고 작업 공간 하나(Default 등)를 골라 주세요.',
  offline: '지금은 확인하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.',
  full: '이 창에는 저장할 수 없어요. 시크릿 창이 아닌 보통 창에서 열어 주세요.',
};

// keyOnly: 주소 끝에 #key를 붙여 열었을 때. 키 넣는 칸만 보여 줍니다
export function openParent(onClose, keyOnly = false) {
  const box = h('dialog', { class: 'parent' });
  let used = null, note = '', busy = false, said = '', trying = false;
  const put = async (key) => {
    trying = true; said = ''; draw();
    const why = SAID[await saveKey(key)];
    said = typeof why === 'function' ? why(key.trim().length) : why;
    save();
    used = await findHelper();
    trying = false; draw();
  };
  const paste = async () => { // 복사해 둔 키를 단추 하나로
    let text = '';
    try { text = await navigator.clipboard.readText(); } catch { said = '복사한 글을 읽지 못했어요. 아래 칸을 누르고 직접 붙여 넣어 주세요.'; draw(); box.querySelector('.key')?.focus(); return; }
    put(text);
  };
  // 이름은 보내지 않고, 돌아온 글에만 이 기기에서 이름을 넣어 보여 줍니다
  const tidy = async () => {
    const team = state.duo ? state.kids.map((k, i) => ({ label: i ? '둘째 아이' : '첫째 아이', name: k.name, words: k.words })) : [{ label: '우리 아이', name: '', words: state.words }];
    const send = team.map(({ label, words }) => ({ label, words: [...WORDS, ...SENTENCES].filter((w) => words[w.id]).sort((a, b) => words[b.id].t - words[a.id].t).slice(0, 60).map((w) => ({ word: w.en, tried: words[w.id].t, understood: words[w.id].o })) }));
    if (!send.some((k) => k.words.length)) { note = '아직 연습한 낱말이 없어요. 한번 놀고 나서 눌러 주세요.'; draw(); return; }
    busy = true; draw();
    note = (await report(send)) || '지금은 정리하지 못했어요. 잠시 뒤에 다시 눌러 주세요.';
    for (const k of team) if (k.name) note = note.replaceAll(k.label, k.name);
    busy = false;
    used = await findHelper();
    draw();
  };
  const draw = () => {
    const record = (title, words) => {
      const seen = [...SENTENCES, ...WORDS].filter((w) => words[w.id]).map((w) => ({ w, ...words[w.id] }));
      const good = seen.filter((s) => s.o / s.t >= 0.6), more = seen.filter((s) => s.o / s.t < 0.6);
      return [title && h('h4', {}, title), h('dl', {}, h('dt', {}, '잘하는 말'), h('dd', { lang: 'en' }, list(good)), h('dt', {}, '더 해 볼 말'), h('dd', { lang: 'en' }, list(more)))];
    };
    const check = (on, title, note, fn) => h('label', { class: 'opt' },
      h('input', { type: 'checkbox', checked: on, onchange: (e) => { fn(e.target.checked); save(); } }), h('span', {}, h('b', {}, title), note));
    const called = (k, i) => k.name || (i ? '두 번째 아이' : '첫 번째 아이');
    const person = (k, i) => h('fieldset', { class: 'kid', style: { '--tint': TINT[i] } },
      h('legend', {}, i ? '두 번째 아이' : '첫 번째 아이'),
      h('label', {}, '이름 ', h('input', { type: 'text', maxlength: '8', value: k.name, autocomplete: 'off', oninput: (e) => { k.name = e.target.value.trim(); k.sure = !!k.name; keepVoice(k, null); save(); } })),
      h('label', {}, '말하기 ', h('select', { onchange: (e) => { k.level = e.target.value; save(); } },
        h('option', { value: 'easy', selected: k.level === 'easy' }, '짧은 문장 (4세 추천)'),
        h('option', { value: 'grow', selected: k.level !== 'easy' }, '긴 문장도 (5세 추천)'))));
    const list = (arr) => (arr.length ? arr.map((s) => s.w.en).join(' · ') : '아직 없어요');
    const mic = (v, title, note) => h('label', { class: 'opt' },
      h('input', { type: 'radio', name: 'mic', value: v, checked: state.set.mic === v, onchange: () => { state.set.mic = v; retryMic(); save(); } }),
      h('span', {}, h('b', {}, title), note));
    let sure = false;
    const claude = [
      ...(hasHelper() ? [
        viaOnline() && !byPass() && h('p', {}, 'Claude 도움이 켜져 있어요.'),
        byPass() && h('p', {}, '비밀번호로 들어온 기기라서 Claude 도움이 켜져 있어요. ', h('button', { class: 'link', onclick: () => { leaveDoor(); location.reload(); } }, '이 기기에서 나가기')),
        check(state.set.helper, '못 알아들은 말을 짐작하고, 딴 이야기도 받아 주기', (viaOnline() ? '브라우저가 받아 적은 글을 이 앱의 서버(Supabase)를 거쳐 Anthropic의 Claude에게 보냅니다. 서버에는 쓴 횟수만 남고, 아이가 한 말은 남지 않습니다.' : '브라우저가 받아 적은 글을 Anthropic의 Claude에게 보냅니다.') + ' 아이 이름과 목소리는 따로 보내지 않지만, 아이가 말한 내용에 이름이 들어 있으면 함께 갈 수 있습니다. Claude는 녹음된 모모의 말 가운데서 고르기만 합니다.', (v) => { state.set.helper = v; }),
        !keyOnly && h('p', { class: 'fine' }, h('button', { class: 'plain', disabled: busy, onclick: tidy }, busy ? '정리하고 있어요…' : '연습 기록 정리해 보기')),
        note && h('p', { class: 'note', 'aria-live': 'polite' }, note),
        used?.calls > 0 && h('p', { class: 'fine' }, `이번 달에 ${used.calls}번 썼고, 요금은 약 ${used.dollars.toFixed(3)}달러예요. (어림값)`),
        ownKey() && h('p', { class: 'fine' }, '키는 이 브라우저에만 저장되어 있어요. ', h('button', { class: 'link', onclick: () => { forgetKey(); said = '키를 지웠어요.'; draw(); } }, '키 지우기')),
      ] : [
        h('p', {}, 'Claude API 키를 넣으면 모모가 잘못 알아들은 말도 짐작하고, 딴 이야기도 받아 줍니다. 없어도 놀이는 모두 됩니다.'),
        h('button', { class: 'solid', disabled: trying, onclick: paste }, trying ? '확인하고 있어요…' : '복사한 키 넣기'),
        h('label', { class: 'fine' }, '직접 붙여 넣기 ', h('input', { class: 'key', type: 'password', autocomplete: 'off', placeholder: 'sk-ant-…', disabled: trying, onchange: (e) => { if (e.target.value.trim()) put(e.target.value); } })),
        h('p', { class: 'fine' }, '키를 적어 둔 곳이 없으면 ', h('a', { href: 'https://platform.claude.com/settings/keys', target: '_blank', rel: 'noopener noreferrer' }, '새 키 만들기'), '를 누르고, 만들자마자 나오는 긴 글자를 복사해 오세요.'),
        h('p', { class: 'fine' }, '키는 이 브라우저에만 저장되고, Claude를 부를 때 Anthropic에만 보냅니다. 여럿이 쓰는 컴퓨터에는 넣지 마세요. 켜면 브라우저가 받아 적은 아이의 말이 글로 Anthropic에 전송됩니다.'),
      ]),
      said && h('p', { class: 'note', 'aria-live': 'polite' }, said)];
    if (keyOnly) {
      box.replaceChildren(h('div', { class: 'sheet' }, h('h2', {}, 'Claude 도움 켜기'), claude, h('div', { class: 'row' }, h('button', { class: hasHelper() ? 'solid' : 'plain', onclick: () => box.close() }, hasHelper() ? '놀러 가기' : '키 없이 놀기'))));
      return;
    }
    box.replaceChildren(h('div', { class: 'sheet' },
      h('h2', {}, '보호자 방'),
      h('h3', {}, '누가 노나요'),
      check(state.duo, '둘이 번갈아 놀기', '차례가 되면 아이의 동물 친구가 나옵니다.', (v) => { state.duo = v; draw(); }),
      state.duo && h('div', { class: 'kids' }, state.kids.map(person)),
      state.duo && h('p', { class: 'fine' }, '이름은 이 기기에만 저장되고 화면에만 보입니다. ',
        h('button', { class: 'link', onclick: (e) => { for (const k of state.kids) k.pal = null; save(); e.target.textContent = '다음에 이어서 놀 때 다시 골라요'; } }, '동물 친구 다시 고르기')),
      h('h3', {}, '큰 화면 놀이'),
      check(state.set.auto, '손대지 않고 저절로 이어 하기', '모모의 말이 끝나면 마이크가 켜지고, 놀이가 끝나면 다음 놀이로 넘어갑니다.', (v) => { state.set.auto = v; }),
      h('label', { class: 'fine' }, '한 번에 할 놀이 ', h('select', { onchange: (e) => { state.set.games = Number(e.target.value); save(); } },
        [1, 2, 3, 4, 5, 6].map((n) => h('option', { value: n, selected: state.set.games === n }, `${n}가지`)))),
      check(state.set.camera, '카메라 놀이', '손을 움직여 빛을 비추거나, 말한 그림이 손 위에 내려앉습니다. 그 무대에서만 켜지고, 화면은 이 기기 안에서만 봅니다. 저장하거나 보내지 않습니다.', (v) => { state.set.camera = v; }),
      check(state.set.music, '피아노 배경음악', '모모가 말할 때는 작아지고, 아이 말을 들을 때는 꺼집니다.', (v) => { state.set.music = v; tuneMusic(); }),
      h('h3', {}, '아이 말소리 듣기'),
      missing() ? h('p', { class: 'warn' }, '이 컴퓨터에서 마이크를 찾지 못했어요. 마이크를 연결한 뒤 새로고침해 주세요.') : denied() && h('p', { class: 'warn' }, '마이크가 막혀 있어요. 브라우저 주소창의 사이트 설정에서 마이크를 허용한 뒤 새로고침해 주세요.'),
      mic('hear', '말을 알아듣고 대답하기', '브라우저의 음성 인식을 씁니다. 브라우저에 따라 말소리가 구글이나 애플 서버로 전송되어 처리될 수 있습니다.'),
      mic('echo', '내 목소리 다시 들려주기', '기기 안에서만 잠깐 녹음해 바로 들려줍니다. 저장하거나 전송하지 않습니다. 맞고 틀림은 판단하지 않습니다.'),
      mic('off', '마이크 쓰지 않기', '말한 뒤 단추를 누르거나 그림을 골라 놉니다.'),
      h('h3', {}, '화면'),
      h('label', { class: 'opt' },
        h('input', { type: 'checkbox', checked: state.set.korean, onchange: (e) => { state.set.korean = e.target.checked; save(); } }),
        h('span', {}, h('b', {}, '한국어 뜻 보여 주기'))),
      h('h3', {}, '연습한 문장과 낱말'),
      state.duo ? state.kids.map((k, i) => record(called(k, i), k.words)) : record('', state.words),
      h('h3', {}, 'Claude 도움'), claude,
      h('h3', {}, '도움말'),
      h('ul', {},
        h('li', {}, '큰 화면 놀이에서 스페이스 키나 발표용 리모컨의 다음 단추를 누르면 바로 넘어갑니다. Esc 키를 누르면 멈춥니다.'),
        h('li', {}, '소리가 안 나면 휴대폰의 무음 모드와 음량을 확인해 주세요.'),
        h('li', {}, '카카오톡 안에서 열면 마이크가 안 될 수 있습니다. 크롬이나 사파리로 열어 주세요.'),
        h('li', {}, `이 화면은 ${madeOn().toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}에 올린 판이에요. 새 판은 저절로 받아요. `, h('button', { class: 'link', onclick: refresh }, '지금 새 판 받기')),
        h('li', {}, '음성 인식은 아이 발음을 자주 놓칩니다. 두 번 말하면 맞지 않아도 별을 줍니다.')),
      h('div', { class: 'row' },
        h('button', { class: 'plain', onclick: (e) => {
          if (!sure) { sure = true; e.target.textContent = '스티커와 기록을 모두 지울까요? 한 번 더 누르면 지워집니다'; return; }
          reset(); draw();
        } }, '처음부터 다시 시작'),
        h('button', { class: 'solid', onclick: () => box.close() }, '닫기'))));
  };
  draw();
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => { box.remove(); onClose?.(); });
  document.body.append(box);
  box.showModal();
  findHelper().then((s) => { if (s.on && box.isConnected) { used = s; draw(); } });
}
