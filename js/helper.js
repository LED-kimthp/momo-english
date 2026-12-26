// Claude 도움을 부르는 곳. 보호자가 자기 키를 넣었을 때만 켜집니다. 길은 두 가지입니다.
//  1) "모모 켜기"로 연 컴퓨터(localhost): 키는 실행 프로그램 쪽에 있고, 이 화면은 모릅니다 (tools/helper.mjs)
//  2) 그 밖의 곳(온라인 주소, 휴대폰, 맥): 보호자 방에서 넣은 키를 이 브라우저에만 저장하고, Anthropic에만 보냅니다
import { state } from './store.js';
import { REPLIES } from './content.js';
import { KEY_SHAPE, MODEL, PER_DAY, dollars, noUse, readChoice, reportRequest, textOf, turnDay, understandRequest } from './claude.js';

const API = 'https://api.anthropic.com/v1/';
const KEY = 'momo-english-key', USED = 'momo-english-usage';
const read = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const write = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); return true; } catch { return false; } };
const usage = () => { try { return turnDay({ ...noUse(), ...JSON.parse(read(USED) || '{}') }); } catch { return turnDay(noUse()); } };

let server = false, refused = false;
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
export const hasHelper = () => server || mine();
export const helping = () => hasHelper() && state.set.helper;
export const ownKey = () => mine(); // 이 브라우저에 넣은 키로 켜졌는지
export async function findHelper() {
  if (location.hostname === 'localhost') {
    const s = await askServer('status', {}, 1500);
    server = !!s?.on;
    if (server) return s;
  }
  const used = usage();
  return { on: mine(), calls: used.calls, dollars: dollars(used) };
}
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
// → { match: { id, score, guessed } | null, reply: { id, act } | null }
export async function understand(heard, answers, { question = '', chat = false, signal } = {}) {
  const list = answers.slice(0, 12);
  if (!helping() || !heard?.length || !list.length) return { match: null, reply: null };
  const q = { heard: heard.slice(0, 5).map((t) => t.slice(0, 200)), answers: list.map((a) => String(a.say || a.en)), question: question.slice(0, 200), chat };
  const r = server ? await askServer('understand', q, 3000, signal) : readChoice(await askClaude(understandRequest(q), 3000, signal), q);
  const hit = list[r?.index ?? -1];
  return { match: hit ? { id: hit.id, score: 0.7, guessed: true } : null, reply: (chat && !hit && REPLIES.find((x) => x.id === r?.reply)) || null };
}
// 이름 대신 "첫째 아이"처럼 부르는 말만 보냅니다
export async function report(kids) {
  return (server ? (await askServer('report', { kids }, 45000))?.text : textOf(await askClaude(reportRequest(kids), 45000))) || null;
}
