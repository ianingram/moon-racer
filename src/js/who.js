const Q = new URLSearchParams(location.search);
const EMBED = Q.get('from') === 'amenti';
const PIECE_NAME = { k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' };
const SIDE_HUE = { w: 0x35e6ff, b: 0xff8a2a };
let ME = { n: 'X', p: 'q', s: 'w', f: 3, r: 7, hue: 0x7cff4f, key: 'x', emblem: '\u2715' };
let FIELD = [['Amenti Interface', 'q', 0xffd23a, 'amenti', '\u2625'], ['GannLab', 'r', 0x35e6ff, 'gannlab', '\u2691'], ['Treasure Chess', 'n', 0xff2bd6, 'chess', '\u265E'], ['Amenti.live', 'b', 0xff7a18, 'amentilive', '\u2609'], ['The Pathfinder', 'k', 0x9fb3c2, 'pathfinder', null]]
  .map(([n, p, hue, key, emblem], k) => ({ n, p, s: 'b', f: [3, 0, 1, 2, 4][k], r: 0, hue, key, emblem }));
try {
  const me = Q.get('me') && JSON.parse(Q.get('me')), riv = Q.get('rivals') && JSON.parse(Q.get('rivals'));
  if (me) ME = Object.assign(ME, me, { hue: SIDE_HUE[me.s] || ME.hue, key: me.s === 'b' ? 'b' : 'w', emblem: null });
  if (riv && riv.length) FIELD = riv.slice(0, 8).map(r => Object.assign({}, r, { hue: SIDE_HUE[r.s] || 0xff8a2a, key: r.s === 'w' ? 'w' : 'b', emblem: null }));
} catch (e) { console.log('[moon-racer] could not read the race from the board: ' + e.message); }
