// 온라인 주소에서 여는 모모의 Claude 도움. Supabase Edge Function으로 돌고, 키는 그곳의 비밀 저장소에만 있습니다.
//  - 아무 말이나 Claude에게 전하는 길이 아닙니다. 정해진 두 가지 부탁(understand, report)만 모양을 확인하고 받습니다.
//  - 비밀번호를 한 번 넣은 기기만 쓸 수 있습니다. 비밀번호(숫자 네 자리)는 저장하지 않고, 열 번 틀리면 15분, 하루에 서른 번 틀리면 다음 날까지 쉽니다.
//  - 하루에 부를 수 있는 횟수를 정해 두고, 횟수와 토큰 수만 적습니다. 아이가 한 말은 저장하지도, 기록에 남기지도 않습니다.
//  - `npm run build`가 이 파일을 server/momo-helper.ts 한 파일로 묶습니다. 올리는 것은 그 파일입니다.
import { MODEL, PER_DAY, REPORTS_PER_DAY, dollars, readChoice, reportRequest, textOf, tidyReport, tidyUnderstand, understandRequest } from '../js/claude.js';

const HOME = 'https://led-kimthp.github.io';
const LONGEST = 20000; // 부탁 하나의 크기 (글자)
const KEYS = ['ANTHROPIC_API_KEY', 'CLAUDE_API_KEY']; // 비밀 저장소에서 키를 찾을 이름

const hex = (bytes) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
const utf8 = (s) => new TextEncoder().encode(s);
const mark = async (token) => hex(await crypto.subtle.digest('SHA-256', utf8(token)));
// 비밀번호 → 기기에 남길 출입증. 서버에는 출입증도 비밀번호도 아닌 mark(출입증)만 남습니다
async function pass(password, salt) {
  const base = await crypto.subtle.importKey('raw', utf8(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: utf8(salt), iterations: 100000 }, base, 256));
}

// env(이름) → 값 | undefined, later(약속): 답을 보낸 뒤에 마저 할 일
export async function handle(req, env, later = () => {}) {
  const from = req.headers.get('origin') === HOME;
  const headers = { 'access-control-allow-origin': HOME, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST', 'access-control-max-age': '86400', vary: 'origin', 'cache-control': 'no-store' };
  const send = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json' } });
  if (!from) return send(403, null);
  if (req.method === 'OPTIONS') return send(204);
  if (req.method !== 'POST') return send(405, null);
  const key = KEYS.map(env).find(Boolean);
  if (!key) return send(200, { on: false });

  let body;
  try {
    const raw = await req.text();
    if (raw.length > LONGEST) return send(413, null);
    body = JSON.parse(raw);
  } catch { return send(400, null); }

  // 횟수를 세는 곳 (server/momo.sql). 여기가 안 되면 세지 못하므로 Claude도 부르지 않습니다.
  const store = async (name, args = {}) => {
    let secret = env('SUPABASE_SERVICE_ROLE_KEY');
    try { secret = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}').default || secret; } catch { /* 예전 방식의 열쇠 */ }
    const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: secret, ...(secret?.startsWith('sb_') ? {} : { authorization: `Bearer ${secret}` }), 'content-type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(2000) });
    if (!r.ok) throw new Error('store');
    return r.status === 204 ? null : r.json();
  };
  const given = /^[0-9a-f]{64}$/.test(body?.pass) ? await mark(body.pass) : ''; // 이 기기의 출입증
  const ask = async (kind, limit, request, ms) => {
    if (await store('momo_take', { given, kind, most: limit }) !== true) return null;
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'content-type': 'application/json' }, body: JSON.stringify(request), signal: AbortSignal.timeout(ms) });
    if (!r.ok) { console.error(`claude ${r.status}`); return null; } // 무엇을 물었는지는 남기지 않습니다
    const out = await r.json();
    later(store('momo_spent', { tokens_in: out.usage?.input_tokens || 0, tokens_out: out.usage?.output_tokens || 0 }).catch(() => {}));
    return out.stop_reason === 'end_turn' ? out : null;
  };

  try {
    // 비밀번호로 들어오기(open), 설정 번호로 비밀번호 정하기(set) → { said: ok | wrong | wait | new, pass }
    if (body?.ask === 'open' || body?.ask === 'set') {
      const { password, code } = body, first = body.ask === 'set';
      if (typeof password !== 'string' || !/^\d{4}$/.test(password)) return send(400, null);
      if (first && (typeof code !== 'string' || !code.trim() || code.length > 20)) return send(400, null);
      const door = await store('momo_door');
      if (door.shut) return send(200, { said: 'wait' });
      if (!first && !door.ready) return send(200, { said: 'new' });
      const salt = first ? hex(crypto.getRandomValues(new Uint8Array(16))) : door.salt;
      const token = await pass(password, salt);
      const said = await store('momo_enter', { given: await mark(token), ...(first ? { code, new_salt: salt } : {}) });
      return send(200, said === 'ok' ? { said, pass: token } : { said });
    }
    if (body?.ask === 'status') {
      const used = await store('momo_month', { given }); // 문이 열려 있으면 비밀번호 없이도 답이 옵니다
      if (!used) return send(200, { on: false, door: (await store('momo_door')).ready ? 'shut' : 'new' }); // 문이 잠겨 있거나, 잠갔는데 아직 비밀번호가 없음
      return send(200, { on: true, model: MODEL, calls: used.calls, dollars: dollars(used) });
    }
    if (body?.ask === 'understand') {
      const q = tidyUnderstand(body);
      return q ? send(200, readChoice(await ask('understand', PER_DAY, understandRequest(q), 3200), q)) : send(400, null);
    }
    if (body?.ask === 'report') {
      const kids = tidyReport(body);
      return kids ? send(200, { text: textOf(await ask('report', REPORTS_PER_DAY, reportRequest(kids), 40000)) || null }) : send(400, null);
    }
    return send(400, null);
  } catch { return send(503, null); } // 놀이는 원래 방식대로 이어집니다
}
