import { openBoard } from '../board.js';

export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'wish', 5);
  await b.end();
}
