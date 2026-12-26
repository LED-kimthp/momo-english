// Claude 도움: 못 알아들은 말을 한 번 더 짐작하고, 보호자 기록을 정리합니다. 이 컴퓨터에서 켠 큰 화면에서만 씁니다.
//  - 키는 이 파일이 있는 서버 쪽에만 있고 화면(브라우저)으로 보내지 않습니다.
//  - 보내는 것: 음성 인식이 받아 적은 글, 그때 고를 수 있던 답, 낱말별 횟수. 아이 이름과 목소리는 보내지 않습니다.
//  - 늦거나 실패하면 null을 돌려주고, 놀이는 원래 방식대로 이어집니다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { PER_DAY, dollars, noUse, readChoice, reportRequest, textOf, turnDay, understandRequest } from '../js/claude.js';

const USAGE = process.env.MOMO_USAGE || path.join(os.homedir(), '.momo-english-usage.json');

export function readKey() {
  if (process.env.MOMO_API_KEY) return process.env.MOMO_API_KEY.trim();
  if (process.platform === 'darwin') { // 맥에서는 키체인 (tools/mac.sh)
    try { return execFileSync('/usr/bin/security', ['find-generic-password', '-s', 'momo-english', '-w'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; }
  }
  if (process.platform !== 'win32' || !fs.existsSync(path.join(os.homedir(), '.momo-english-key'))) return '';
  try {
    return execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(import.meta.dirname, 'key.ps1'), '-Read'], { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { return ''; }
}

export async function createHelper(key = readKey()) {
  if (!key) return null;
  let sdk;
  try { sdk = (await import('@anthropic-ai/sdk')).default; } catch { return null; } // 아직 설치하지 않음
  const client = new sdk({ apiKey: key, baseURL: process.env.MOMO_API_URL || 'https://api.anthropic.com' });
  let off = false; // 키가 틀렸으면 더 부르지 않습니다

  let used = noUse();
  try { used = { ...used, ...JSON.parse(fs.readFileSync(USAGE, 'utf8')) }; } catch { /* 처음 */ }
  const ask = async (send) => {
    turnDay(used);
    if (off || used.dayCalls >= PER_DAY) return null;
    used.dayCalls++;
    used.calls++;
    try {
      const r = await send();
      used.in += r.usage.input_tokens;
      used.out += r.usage.output_tokens;
      return r.stop_reason === 'end_turn' ? r : null;
    } catch (e) {
      if (e instanceof sdk.AuthenticationError || e instanceof sdk.PermissionDeniedError) { off = true; console.error('Claude 도움을 쓸 수 없어요. API 키를 확인해 주세요.'); }
      else if (e instanceof sdk.RateLimitError) console.error('Claude 도움: 지금은 사용량이 많아요.');
      else if (e instanceof sdk.APIConnectionError) { /* 인터넷이 느리거나 끊김: 원래 방식으로 */ }
      else if (e instanceof sdk.APIError) console.error(`Claude 도움: 오류 ${e.status}`);
      else console.error('Claude 도움: 답을 읽지 못했어요.');
      return null;
    } finally {
      try { fs.writeFileSync(USAGE, JSON.stringify(used)); } catch { /* 기록만 못 함 */ }
    }
  };

  return {
    status() { turnDay(used); return { on: !off, calls: used.calls, dollars: dollars(used) }; },
    // { heard: ["lab bit", ...], answers: ["rabbit", ...], question, chat }
    async understand(q) { return readChoice(await ask(() => client.messages.create(understandRequest(q), { timeout: 2600, maxRetries: 0 })), q); },
    async report({ kids }) { return textOf(await ask(() => client.messages.create(reportRequest(kids), { timeout: 40000, maxRetries: 1 }))) || null; },
  };
}

// 화면에서 온 부탁을 받습니다. 모양이 다르면 버립니다.
const text = (v, n) => typeof v === 'string' && v.trim() !== '' && v.length <= n;
const count = (v) => Number.isInteger(v) && v >= 0 && v < 1e6;
export async function answer(helper, name, body) {
  if (name === 'status') return helper ? helper.status() : { on: false };
  if (!helper) return null;
  if (name === 'understand') {
    const { heard, answers, question = '', chat = false } = body;
    if (!Array.isArray(heard) || !heard.length || heard.length > 6 || !heard.every((t) => text(t, 200))) return null;
    if (!Array.isArray(answers) || !answers.length || answers.length > 12 || !answers.every((t) => text(t, 60))) return null;
    if (typeof question !== 'string' || question.length > 200) return null;
    return helper.understand({ heard, answers, question, chat: chat === true });
  }
  if (name === 'report') {
    const kids = Array.isArray(body.kids) ? body.kids.slice(0, 2) : [];
    if (!kids.length || !kids.every((k) => text(k.label, 20) && Array.isArray(k.words) && k.words.length <= 80 && k.words.every((w) => text(w.word, 60) && count(w.tried) && count(w.understood)))) return null;
    return { text: await helper.report({ kids: kids.map(({ label, words }) => ({ label, words: words.map(({ word, tried, understood }) => ({ word, tried, understood })) })) }) };
  }
  return null;
}
