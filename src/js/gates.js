/* ------------------------------------------------------------- the gates
   Gold rings at deck height every 5 km or so, and at the named places. The
   last, the Home Stretch, is green: after it, climb home and land on your
   own square of the board. */
const gates = [];
{
  const nearestRow = (lat, lon) => { const p = toXZ(lat, lon); let bi = 0, bd = 1e12;
    for (let i = 0; i < ROWS; i++) { const d = A[i].distanceToSquared(p); if (d < bd) { bd = d; bi = i; } } return bi; };
  const named = RING.filter((w, k) => w[2] && k > 0).map(w => ({ i: nearestRow(w[0], w[1]), name: w[2], finish: w[2] === 'HOME STRETCH' }));
  const finishI = named.find(n => n.finish).i;
  const list = [];
  for (let i = 330; i < finishI - 20; i += 26) if (!named.some(n => Math.abs(n.i - i) < 14)) list.push({ i, name: '' });
  for (const n of named) list.push(n);
  list.sort((a, b) => a.i - b.i);
  const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, 0.7), toneMapped: false });
  const fin = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 2.6, 1.2), toneMapped: false });
  const geo = new THREE.TorusGeometry(40, 2.2, 8, 40), geoN = new THREE.TorusGeometry(52, 3, 8, 48);
  list.forEach((g, k) => {
    const c = riverAt(g.i); c.y = 34;
    const ring = new THREE.Mesh(g.name ? geoN : geo, g.finish ? fin : gold);
    ring.position.copy(c);
    ring.lookAt(c.clone().add(T[g.i]));
    scene.add(ring);
    gates.push({ at: c, row: g.i, n: T[g.i].clone(), name: g.name, finish: g.finish, mesh: ring, done: false, k: k + 1, r: g.name ? 52 : 40 });
  });
  console.log('[moon-racer] ' + gates.length + ' gates, ' + named.length + ' named');
}
const FINISH_ROW = gates[gates.length - 1].row;
