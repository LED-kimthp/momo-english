// Claude 도움을 부르는 곳. "모모 켜기"로 연 이 컴퓨터(localhost)에서만 있고, 온라인 주소에서는 늘 꺼져 있습니다.
import { state } from './store.js';
import { REPLIES } from './content.js';

let status = { on: false };
const ask = async (name, body, ms, signal) => {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  const stop = () => ac.abort();
  signal?.addEventListener('abort', stop, { once: true });
  try {
    const r = await fetch(`helper/${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ac.signal });
    return r.ok ? await r.json() : null;
  } catch { return null; } finally { clearTimeout(t); signal?.removeEventListener('abort', stop); }
};
export async function findHelper() {
  if (location.hostname === 'localhost') status = (await ask('status', {}, 1500)) || { on: false };
  return status;
}
export const hasHelper = () => status.on;
export const helping = () => status.on && state.set.helper;

// 음성 인식이 받아 적은 말(heard)이 어느 답인지 짐작하고, 딴 이야기면 모모가 받아 줄 말을 고릅니다
// → { match: { id, score, guessed } | null, reply: { id, act } | null }
export async function understand(heard, answers, { question = '', chat = false, signal } = {}) {
  const list = answers.slice(0, 12);
  if (!helping() || !heard?.length || !list.length) return { match: null, reply: null };
  const r = await ask('understand', { heard: heard.slice(0, 5).map((t) => t.slice(0, 200)), answers: list.map((a) => String(a.say || a.en)), question: question.slice(0, 200), chat }, 3000, signal);
  const hit = list[r?.index ?? -1];
  return { match: hit ? { id: hit.id, score: 0.7, guessed: true } : null, reply: (chat && !hit && REPLIES.find((x) => x.id === r?.reply)) || null };
}
// 이름 대신 "첫째 아이"처럼 부르는 말만 보냅니다
export async function report(kids) {
  return (await ask('report', { kids }, 45000))?.text || null;
}
