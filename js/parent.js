// 보호자 방: 톱니바퀴를 1초 넘게 꾹 눌러야 열립니다.
import { h } from './ui.js';
import { WORDS } from './content.js';
import { state, save, reset } from './store.js';
import { retryMic, denied } from './speech.js';

export function openParent(onClose) {
  const box = h('dialog', { class: 'parent' });
  const draw = () => {
    const seen = WORDS.filter((w) => state.words[w.id]).map((w) => ({ w, ...state.words[w.id] }));
    const good = seen.filter((s) => s.o / s.t >= 0.6), more = seen.filter((s) => s.o / s.t < 0.6);
    const list = (arr) => (arr.length ? arr.map((s) => s.w.en).join(', ') : '아직 없어요');
    const mic = (v, title, note) => h('label', { class: 'opt' },
      h('input', { type: 'radio', name: 'mic', value: v, checked: state.set.mic === v, onchange: () => { state.set.mic = v; retryMic(); save(); } }),
      h('span', {}, h('b', {}, title), note));
    let sure = false;
    box.replaceChildren(h('div', { class: 'sheet' },
      h('h2', {}, '보호자 방'),
      h('h3', {}, '아이 말소리 듣기'),
      denied() && h('p', { class: 'warn' }, '마이크가 막혀 있어요. 브라우저 주소창의 사이트 설정에서 마이크를 허용한 뒤 새로고침해 주세요.'),
      mic('hear', '말을 알아듣고 대답하기', '브라우저의 음성 인식을 씁니다. 브라우저에 따라 말소리가 구글이나 애플 서버로 전송되어 처리될 수 있습니다.'),
      mic('echo', '내 목소리 다시 들려주기', '기기 안에서만 잠깐 녹음해 바로 들려줍니다. 저장하거나 전송하지 않습니다. 맞고 틀림은 판단하지 않습니다.'),
      mic('off', '마이크 쓰지 않기', '말한 뒤 단추를 누르거나 그림을 골라 놉니다.'),
      h('h3', {}, '화면'),
      h('label', { class: 'opt' },
        h('input', { type: 'checkbox', checked: state.set.korean, onchange: (e) => { state.set.korean = e.target.checked; save(); } }),
        h('span', {}, h('b', {}, '한국어 뜻 보여 주기'))),
      h('h3', {}, '연습한 낱말'),
      h('dl', {}, h('dt', {}, '잘하는 말'), h('dd', { lang: 'en' }, list(good)), h('dt', {}, '더 해 볼 말'), h('dd', { lang: 'en' }, list(more))),
      h('h3', {}, '도움말'),
      h('ul', {},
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
}
