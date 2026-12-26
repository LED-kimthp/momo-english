// 보호자 방: 톱니바퀴를 1초 넘게 꾹 눌러야 열립니다.
import { h } from './ui.js';
import { WORDS, SENTENCES } from './content.js';
import { state, save, reset } from './store.js';
import { retryMic, denied, missing } from './speech.js';
import { TINT } from './crew.js';
import { tuneMusic } from './music.js';
import { findHelper, hasHelper, report } from './helper.js';

export function openParent(onClose) {
  const box = h('dialog', { class: 'parent' });
  let used = null, note = '', busy = false;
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
      h('label', {}, '이름 ', h('input', { type: 'text', maxlength: '8', value: k.name, autocomplete: 'off', oninput: (e) => { k.name = e.target.value.trim(); save(); } })),
      h('label', {}, '말하기 ', h('select', { onchange: (e) => { k.level = e.target.value; save(); } },
        h('option', { value: 'easy', selected: k.level === 'easy' }, '쉬운 낱말만 (4세 추천)'),
        h('option', { value: 'grow', selected: k.level !== 'easy' }, '조금씩 어렵게 (5세 추천)'))));
    const list = (arr) => (arr.length ? arr.map((s) => s.w.en).join(' · ') : '아직 없어요');
    const mic = (v, title, note) => h('label', { class: 'opt' },
      h('input', { type: 'radio', name: 'mic', value: v, checked: state.set.mic === v, onchange: () => { state.set.mic = v; retryMic(); save(); } }),
      h('span', {}, h('b', {}, title), note));
    let sure = false;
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
        [2, 3, 4].map((n) => h('option', { value: n, selected: state.set.games === n }, `${n}가지`)))),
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
      hasHelper() && [h('h3', {}, 'Claude 도움'),
        check(state.set.helper, '못 알아들은 말을 짐작하고, 딴 이야기도 받아 주기', '브라우저가 받아 적은 글을 Anthropic의 Claude에게 보냅니다. 아이 이름과 목소리는 따로 보내지 않지만, 아이가 말한 내용에 이름이 들어 있으면 함께 갈 수 있습니다. Claude는 녹음된 모모의 말 가운데서 고르기만 합니다.', (v) => { state.set.helper = v; }),
        h('p', { class: 'fine' }, h('button', { class: 'plain', disabled: busy, onclick: tidy }, busy ? '정리하고 있어요…' : '연습 기록 정리해 보기')),
        note && h('p', { class: 'note', 'aria-live': 'polite' }, note),
        used && h('p', { class: 'fine' }, `이번 달에 ${used.calls}번 썼고, 요금은 약 ${used.dollars.toFixed(3)}달러예요. (어림값)`)],
      h('h3', {}, '도움말'),
      h('ul', {},
        h('li', {}, '큰 화면 놀이에서 스페이스 키나 발표용 리모컨의 다음 단추를 누르면 바로 넘어갑니다. Esc 키를 누르면 멈춥니다.'),
        h('li', {}, '소리가 안 나면 휴대폰의 무음 모드와 음량을 확인해 주세요.'),
        h('li', {}, '카카오톡 안에서 열면 마이크가 안 될 수 있습니다. 크롬이나 사파리로 열어 주세요.'),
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
