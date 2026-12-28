// 비밀번호 화면: 온라인 주소를 처음 연 기기에서 한 번만 나옵니다. 비밀번호가 맞는지는 이 화면이 아니라 서버가 확인합니다.
import { h, bump } from './ui.js';
import { MOMO_SVG } from './momo.js';
import { PIN, openDoor } from './helper.js';

const SAID = {
  wrong: '비밀번호가 달라요. 다시 넣어 주세요.',
  code: '설정 번호가 달라요. 다시 확인해 주세요.',
  wait: '여러 번 틀려서 잠시 쉬고 있어요. 15분 뒤에, 그래도 안 되면 내일 다시 넣어 주세요.',
  offline: '지금은 확인하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.',
  short: '비밀번호는 숫자 네 자리예요.',
};

export function passScreen(root, door, signal) {
  return new Promise((ok, no) => {
    const first = door === 'new'; // 아직 아무도 비밀번호를 정하지 않았을 때
    const field = (label, props) => h('label', {}, label, h('input', { maxlength: '64', required: true, autocapitalize: 'off', spellcheck: 'false', ...props }));
    const code = first && field('설정 번호', { type: 'text', name: 'code', autocomplete: 'off', maxlength: '20' });
    const word = field(first ? '새 비밀번호 (숫자 네 자리)' : '비밀번호 (숫자 네 자리)', { type: 'password', name: 'password', inputmode: 'numeric', maxlength: '4', class: 'pin', autocomplete: first ? 'new-password' : 'current-password' });
    const btn = h('button', { class: 'enter' }, first ? '정하고 들어가기' : '들어가기');
    const note = h('p', { class: 'note', 'aria-live': 'polite' }, first ? '설치할 때 받은 설정 번호를 넣고, 앞으로 쓸 비밀번호를 정해 주세요.' : '이 기기에서는 한 번만 넣으면 돼요.');
    const without = h('button', { type: 'button', class: 'link', hidden: first }, 'Claude 도움 없이 놀기');
    const form = h('form', { class: 'pass', novalidate: true }, h('div', { class: 'face', html: MOMO_SVG }), h('h2', {}, '모모랑 영어놀이'), code, word, btn, note, without);
    const cover = h('div', { class: 'cover gate' }, form);
    const ac = new AbortController(); // 화면을 닫은 뒤에 늦게 온 답은 버립니다
    const leave = () => { ac.abort(); cover.remove(); ok(); };
    without.addEventListener('click', leave);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const password = word.lastElementChild.value, num = code ? code.lastElementChild.value.trim() : '';
      if (!PIN.test(password)) { note.textContent = SAID.short; bump(form, 'shake'); return; }
      btn.disabled = true;
      note.textContent = '확인하고 있어요…';
      const said = await openDoor(password, num, ac.signal);
      if (ac.signal.aborted) return;
      btn.disabled = false;
      if (said === 'ok') { leave(); return; }
      if (!first) word.lastElementChild.value = '';
      if (said !== 'wrong') without.hidden = false; // 연결이 안 되거나 쉬는 동안에도 갇히지 않게
      note.textContent = SAID[first && said === 'wrong' ? 'code' : said] || SAID.offline;
      bump(form, 'shake');
    });
    signal.addEventListener('abort', () => { ac.abort(); cover.remove(); no(new DOMException('stopped', 'AbortError')); }, { once: true });
    root.append(cover);
    root.classList.add('waiting');
    (code || word).lastElementChild.focus({ preventScroll: true });
  });
}
