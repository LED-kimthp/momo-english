// 음성으로 만들 문장 목록을 JSON으로 출력합니다: node tools/clips.mjs > clips.json
import { clips } from '../js/content.js';
process.stdout.write(JSON.stringify(clips(), null, 1));
