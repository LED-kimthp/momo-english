// Claude 도움을 부르는 곳. 길은 세 가지이고, 위에서부터 되는 것을 씁니다.
//  1) "모모 켜기"로 연 컴퓨터(localhost): 키는 실행 프로그램 쪽에 있고, 이 화면은 모릅니다 (tools/helper.mjs)
//  2) 보호자 방에서 넣은 키: 이 브라우저에만 저장하고, Anthropic에만 보냅니다
//  3) 온라인 주소: 우리 연결(server/momo.js)에 부탁합니다. 키는 그쪽 비밀 저장소에만 있고, 이 화면은 모릅니다.
//     지금은 비밀번호 없이 열려 있고, 하루 횟수만 정해 두었습니다. 서버에서 문을 잠그면 비밀번호를 한 번 넣은 기기만 씁니다.
//     그때도 비밀번호가 아니라 출입증만 이 기기에 남깁니다
import { state } from './store.js';
import { REPLIES } from './content.js';
import { KEY_SHAPE, MODEL, PER_DAY, dollars, noUse, readChoice, reportRequest, textOf, turnDay, understandRequest } from './claude.js';

const API = 'https://api.anthropic.com/v1/';
const ONLINE = 'https://alluyuuliogbkvrwagrl.supabase.co/functions/v1/momo-helper', HOME = 'led-kimthp.github.io';
const KEY = 'momo-english-key', USED = 'momo-english-usage', PASS = 'momo-english-pass';
const read = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const write = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); return true; } catch { return false; } };
const usage = () => { try { return turnDay({ ...noUse(), ...JSON.parse(read(USED) || '{}') }); } catch { return turnDay(noUse()); } };

let server = false, refused = false, online = false;
let pass = read(PASS), door = ''; // door: new(아직 비밀번호가 없음) | shut(비밀번호를 넣어야 함) | ''(열려 있거나 모름)
// 정해진 시간 안에 답이 없으면 null
async function within(ms, signal, run) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  const stop = () => ac.abort();
  signal?.addEventListener('abort', stop, { once: true });
  try { return await run(ac.signal); } catch { return null; } finally { clearTimeout(t); signal?.removeEventListener('abort', stop); }
}
const askServer = (name, body, ms, signal) => within(ms, signal, async (s) => {
  const r = await fetch(`helper/${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: s });
  return r.ok ? r.json() : null;
});
const askOnline = (name, body, ms, signal) => within(ms, signal, async (s) => {
  const r = await fetch(ONLINE, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, ask: name, pass }), signal: s });
  return r.ok ? r.json() : null;
});
const headers = (key) => ({ 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true', 'content-type': 'application/json' });
async function askClaude(body, ms, signal) {
  const used = usage();
  if (refused || used.dayCalls >= PER_DAY) return null;
  used.dayCalls++;
  used.calls++;
  write(USED, JSON.stringify(used));
  const r = await within(ms, signal, async (s) => {
    const res = await fetch(`${API}messages`, { method: 'POST', headers: headers(read(KEY)), body: JSON.stringify(body), signal: s });
    if (res.status === 401 || res.status === 403) refused = true; // 키가 틀렸으면 더 부르지 않습니다
    return res.ok ? res.json() : null;
  });
  if (!r) return null;
  const now = usage();
  now.in += r.usage?.input_tokens || 0;
  now.out += r.usage?.output_tokens || 0;
  write(USED, JSON.stringify(now));
  return r.stop_reason === 'end_turn' ? r : null;
}

const mine = () => !server && !refused && !!read(KEY);
export const hasHelper = () => server || mine() || online;
export const helping = () => hasHelper() && state.set.helper;
export const ownKey = () => mine(); // 이 브라우저에 넣은 키로 켜졌는지
export const viaOnline = () => online && !server && !mine(); // 키 없이 우리 연결로 켜졌는지
export const byPass = () => viaOnline() && !!pass; // 비밀번호로 들어온 기기인지
// 켤 때 답이 없었으면 놀이 뒤에서 다시 확인합니다. 하루 종일 켜 두는 화면이 도움 없이 남지 않게요
const RETRY = [5000, 15000, 60000, 300000];
let tries = 0, later = 0;
function lookAgain(most = Infinity) {
  clearTimeout(later);
  if (tries >= most) return;
  later = setTimeout(() => { if (!hasHelper()) findHelper(); }, RETRY[Math.min(tries++, RETRY.length - 1)]);
  later.unref?.();
}
export async function findHelper() {
  if (location.hostname === 'localhost') {
    const s = await askServer('status', {}, 4000);
    server = !!s?.on;
    if (server) return s;
    if (!s) lookAgain(3);
  }
  if (location.hostname === HOME) {
    const s = await askOnline('status', {}, 6000);
    if (!s) lookAgain(); else tries = 0;
    online = !!s?.on;
    door = s?.door || '';
    if (door) { pass = ''; write(PASS, ''); } // 비밀번호가 바뀌었으면 다시 물어봅니다
    if (viaOnline()) return s;
  }
  const used = usage();
  return { on: mine(), calls: used.calls, dollars: dollars(used) };
}
// 비밀번호로 들어갈 곳인지 → '' | new | shut. 한 번 들어온 기기와 연결이 없는 곳에서는 묻지 않습니다
export async function needsPass(found) {
  if (location.hostname !== HOME || pass || mine()) return '';
  await found;
  return door;
}
// 비밀번호를 넣거나(open), 설정 번호로 처음 정하기(set) → ok | wrong | wait | new | offline
export async function openDoor(password, code = '', signal) {
  const r = await askOnline(code ? 'set' : 'open', code ? { password, code } : { password }, 10000);
  if (signal?.aborted) return 'offline';
  if (r?.said !== 'ok') return r?.said || 'offline';
  pass = r.pass;
  write(PASS, pass);
  online = true;
  door = '';
  return 'ok';
}
export const PIN = /^\d{4}$/; // 비밀번호는 숫자 네 자리
export function leaveDoor() { pass = ''; write(PASS, ''); online = false; }
// 키를 넣으면 먼저 맞는 키인지 물어봅니다 (요금이 들지 않는 확인) → ok | empty | link | cut | other | shape | refused | scope | offline | full
export async function saveKey(raw) {
  const key = String(raw || '').replace(/\s/g, '');
  if (!key) return 'empty';
  if (/^https?:/i.test(key)) return 'link';
  if (/^sk-ant/.test(key) && /…|\.\.|\*|•/.test(key)) return 'cut'; // 목록에 줄여 적힌 이름표
  if (/^(sk-(?!ant)|AIza|gsk_|xai-)/.test(key)) return 'other';
  if (!KEY_SHAPE.test(key)) return 'shape';
  const code = await within(10000, null, async (s) => (await fetch(`${API}models/${MODEL}`, { headers: headers(key), signal: s })).status);
  if (code === 401 || code === 403) return 'refused';
  if (code === 400) return 'scope'; // 작업 공간이 정해지지 않은 키 (Scope: Organization)
  if (code !== 200) return 'offline';
  if (!write(KEY, key)) return 'full';
  refused = false;
  state.set.helper = true;
  return 'ok';
}
export function forgetKey() { write(KEY, ''); }

// 음성 인식이 받아 적은 말(heard)이 어느 답인지 짐작하고, 딴 이야기면 모모가 받아 줄 말을 고릅니다
// → { match: { id, score, guessed } | null, reply: { id, act } | null, about: 아이가 꺼낸 낱말 | null }
export async function understand(heard, answers, { question = '', chat = false, signal } = {}) {
  const list = answers.slice(0, 12);
  if (!helping() || !heard?.length || !list.length) return { match: null, reply: null, about: null };
  const q = { heard: heard.slice(0, 5).map((t) => t.slice(0, 200)), answers: list.map((a) => String(a.say || a.en)), question: question.slice(0, 200), chat };
  const r = server ? await askServer('understand', q, 3000, signal) : viaOnline() ? await askOnline('understand', q, 4000, signal) : readChoice(await askClaude(understandRequest(q), 3000, signal), q);
  const hit = list[r?.index ?? -1];
  return { match: hit ? { id: hit.id, score: 0.7, guessed: true } : null, reply: (chat && !hit && REPLIES.find((x) => x.id === r?.reply)) || null, about: r?.about || null };
}
// 이름 대신 "첫째 아이"처럼 부르는 말만 보냅니다
export async function report(kids) {
  return (server ? (await askServer('report', { kids }, 45000))?.text : viaOnline() ? (await askOnline('report', { kids }, 45000))?.text : textOf(await askClaude(reportRequest(kids), 45000))) || null;
}
