# Builds cape.html (the Cape Ring) from hells-template.html and the modules in js/.
# Run from anywhere:  python3 src/assemble.py   -> writes cape.html beside src/ (the repo root).
import os
BASE = os.path.dirname(os.path.abspath(__file__)) + '/'
H = open(BASE + 'hells-template.html').read().split('\n')
L = lambda a, b: '\n'.join(H[a-1:b])            # 1-based inclusive line ranges of hells-canyon.html
J = lambda f: open(BASE + 'js/' + f).read()
head = L(1, 199)
def rep(s, a, b, n=1):
    assert s.count(a) >= 1, ('missing', a[:80]); return s.replace(a, b) if n == 0 else s.replace(a, b, n)
head = head.replace(head[head.index('<!DOCTYPE html>'):head.index('<html lang')], '''<!DOCTYPE html>
<!--
   REPO: moon-racer/cape.html
   ==========================================================================
   MOON RACER — the Cape ring: from the chess board, 15 km over Cape Canaveral
   ==========================================================================
   Amenti's chess board floats at 15.24 km over the sea off Cape Canaveral.
   From any ship on it you can race: off your square, down to the deck, and
   round the Cape ring — south down the coast to Fort Pierce, inland over the
   farms to Lake Okeechobee, out at Jupiter Inlet, across the Gulf Stream to
   Grand Bahama, north to Walker's Cay, and home over the open Atlantic, about
   790 km and never more than 300 km from the board — then climb home and
   land on your own square. Your rivals are the other side's pieces still on
   the board, by name. It is only for fun: the game of chess waits, unchanged.

   THE GROUND is real. Beside this page, the stage pack:
     cape-atlas-0.jpg, cape-atlas-1.jpg  Sentinel-2 cloudless imagery (EOX,
                              Copernicus data 2016, CC BY 4.0), 50 m a pixel,
                              in 51.2 km tiles along the ring
     cape-mask.png            where the water is (red) and the deep sea
                              (green), from the open terrain tiles and the
                              imagery, 150 m a pixel
     cape-far.jpg, cape-far-aux.png  the far ground, 800 km round the board
   Florida is flat, so the land is drawn level at sea level.

   THE CRAFT flies by the same rules as every stage: fuel from water on the
   deck, heat from speed in thick air, the vortex to shed it, the cold core
   and ice. J floods and jumps from any open water.

   Opened from the chess game (?from=amenti&me=…&rivals=…) it races those
   pieces and, landing, tells the game the result. Opened on its own it
   races the Moon Racer fleet's five.

   Keys: ← → or A D turn · ↑ ↓ or W S climb and dive · SPACE vent · E / Q throttle up
   and down · J flood and jump · P pause · R restart · G glow · N sound.
   ==========================================================================
-->
''')
head = rep(head, '#copBar{right:20px;top:calc(104px + env(safe-area-inset-top,0px))}', '#copBar{right:20px;top:calc(128px + env(safe-area-inset-top,0px))}')
head = rep(head, '<title>Moon Racer — Hells Canyon</title>', '<title>Moon Racer — The Cape Ring</title>')
head = rep(head, '<div class="b">STAGE ONE · SNAKE RIVER · HELLS CANYON</div>', '<div class="b" id="stageName">THE CAPE RING · FROM THE BOARD</div>')
head = rep(head, '<div class="g" id="best"></div></div>', '<div class="g" id="place"></div><div class="g" id="best"></div><div class="g" id="nav" style="color:var(--brass)"></div></div>\n<div id="navArrow" aria-hidden="true" style="position:fixed;z-index:6;left:50%;top:50%;width:0;height:0;display:none;pointer-events:none"><div style="position:absolute;left:-14px;top:-18px;width:28px;height:36px;color:#ffd070;font:28px/36px ui-monospace,Menlo,monospace;text-align:center;text-shadow:0 0 8px rgba(255,208,112,.8)">\u25B2</div></div>')
head = rep(head, '<h2>DOWN ON CRAIG MOUNTAIN · FINISH</h2>', '<h2>HOME ON THE BOARD · FINISH</h2>')
head = rep(head, '''  <div class="row">LEG ONE, GIZA TO HERE <b id="endRace"></b></div>
  <button type="button" id="again">FLY IT AGAIN · R</button>
  <div style="display:flex;gap:8px"><a class="endlink" href="start.html">NEW RACE</a><a class="endlink" href="index.html">HOME</a></div>''',
'''  <div class="row">PLACE <b id="endPlace"></b></div>
  <div id="endTable" style="display:flex;flex-direction:column;gap:3px;font-size:11px;letter-spacing:.08em;color:var(--dim);margin-top:4px"></div>
  <button type="button" id="again">FLY IT AGAIN · R</button>
  <div style="display:flex;gap:8px"><a class="endlink" href="hangar.html">HANGAR</a><a class="endlink" href="index.html" id="homeLink">HOME</a><button type="button" class="endlink" id="backBtn" style="display:none;margin:0;background:transparent;color:var(--ink)">BACK TO THE MATCH</button></div>''')
head = rep(head, '''  <h2>HELLS CANYON · BEFORE THE RUN</h2>
  <p id="preDone" style="display:none">That's the course. Down in the canyon is where you'll race it.</p>
  <button type="button" id="reconBtn">RECON · FLY THE COURSE HIGH WITH THE PATHFINDER</button>
  <button type="button" id="runBtn" class="primary">START THE RUN · ENTER</button>
  <p class="small">Recon is untimed practice about 1,500 ft over the high ground: fuel and heat are held, and the copilot points out the gates, the jump points and the landing field. Enter starts the run at any time.</p>''',
'''  <h2>THE CAPE RING · BEFORE THE RACE</h2>
  <p id="preWho"></p>
  <p id="preDone" style="display:none"></p>
  <div id="skyPick" style="display:flex;gap:6px;flex-wrap:wrap"></div>
  <button type="button" id="runBtn" class="primary">START THE RACE · ENTER</button>
  <button type="button" id="leaveBtn" style="display:none">BACK TO THE MATCH</button>
  <p class="small">Off your square and down to the deck, five hundred feet over the water. Round the ring through the gold gates — Port Canaveral, Sebastian and Fort Pierce, Lake Okeechobee, Jupiter Inlet, the Gulf Stream, Grand Bahama, Walker's Cay — then climb home and land on your own square. About 790 km. The chess waits.</p>''')
head = rep(head, '<div class="hud" id="keys">← → TURN · ↑ ↓ CLIMB / DIVE · SPACE VENT · J FLOOD &amp; JUMP · E / Q THROTTLE · P PAUSE · R RESTART · G GLOW</div>',
       '<div class="hud" id="keys">← → TURN · ↑ ↓ CLIMB / DIVE · SPACE VENT · J FLOOD &amp; JUMP · E / Q THROTTLE · P PAUSE · R RESTART · G GLOW · N SOUND</div>')
head = rep(head, '<p>This stage needs WebGL', '<p>This stage needs WebGL')
js_top = L(200, 213)
render = L(462, 480).replace("scene.fog = new THREE.Fog(0xb9d2de, 2600, 11000);", "scene.fog = new THREE.Fog(0xb9d2de, 2600, 11000);").replace(
  "const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 1, 30000);", "const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 1, 60000);")
render = rep(render, "sun.position.set(-3000, 4200, -1500);       // afternoon, from the south-west", "sun.position.set(-3000, 4200, 4300);        // (set from the sky chosen, below)")
render = rep(render, "const SKY = new THREE.Color(0x9cc6de), SPACE = new THREE.Color(0x05070d);", "const SKY = new THREE.Color(0x9cc6de), SPACE = new THREE.Color(0x05070d);   // (SKY is set from the sky chosen, below)")
beacon = L(534, 550)
clouds = L(625, 647).replace("for (let k = 0; k < 16; k++) {", "for (let k = 0; k < 44; k++) {").replace(
  "const i = Math.floor((0.08 + 0.88 * (k + hash(k, 2)) / 16) * ROWS);", "const i = Math.floor((0.05 + 0.9 * (k + hash(k, 2)) / 44) * ROWS);").replace(
  "const c = riverAt(i).addScaledVector(N[i], (hash(k, 5) - 0.5) * 900);", "const c = riverAt(i).addScaledVector(N[i], (hash(k, 5) - 0.5) * 2400);").replace(
  "Dense and puffy over the canyon", "Dense and puffy over the ring")
craft = L(673, 719)
pf = L(721, 766)
jumpc = '''/* ================================================================= jumping
   On the deck over any open water, flood the engines (hold J) and let go:
   a steam blast throws the craft up and on in a long arc, and you come
   out cool. Out here there are no loops to cut — it is speed and cooling. */
const JUMP_G = 60, JUMP_VY = 220, JUMP_VF = 480;
const FIRST_JUMP_ROW = 0;
const jumpPoints = [];'''
pfstate = L(856, 856)
water_rain = L(858, 892)
lineat = '''/* the flight line: the course at gate height, smoothly between rows */
function lineAt(r) {
  const i = Math.max(0, Math.min(ROWS - 2, Math.floor(r))), f = r - i;
  const p = riverAt(i).lerp(riverAt(i + 1), f);
  p.y = i < 300 ? BOARD_Y + (32 - BOARD_Y) * Math.sin(Math.min(1, i / 300) * Math.PI / 2) : 32;    // down from the board over the first 12 km, then at gate height
  return p;
}'''
spray = L(900, 918)
flight = L(920, 968)
copilot = L(969, 1073)
rest = L(1120, 1146)
step = L(1148, 1559)
fin = L(1561, 1577)
hud = L(1579, 1632)
tail = L(1634, 1659)
# ---- flight: reset and the race carry-in
flight = rep(flight, '''const RACE_KEY = 'moonracer.race';
const race = (() => { try { const r = JSON.parse(localStorage.getItem(RACE_KEY) || 'null');
  return r && r.at === 'hells-canyon' && Date.now() - (r.stamp || 0) < 3 * 3600e3 ? r : null; } catch (e) { return null; } })();
if (race) console.log('[moon-racer] race carried in: fuel ' + Math.round(race.fuel * 100) + '%, heat ' + Math.round(race.heat * 100) + '%, clock ' + race.t.toFixed(1) + ' s');
else console.log('[moon-racer] no race in progress — practice run');
const raceT0 = race ? race.t : 0;''', '''const race = null, raceT0 = 0;          // (the Cape ring is its own race)''')
flight = rep(flight, '''  mode = mode || 'run';
  const i = 18, c = riverAt(i);
  Object.assign(S, { mode, pos: new THREE.Vector3(c.x, 10, c.z), yaw: Math.atan2(T[i].x, -T[i].z), pitch: 0, roll: 0, phase: mode === 'recon' ? 'recon' : 'river', startY: 10,''',
'''  mode = mode || 'run';
  const i = 0, c = squareAt(ME.f, ME.r), aim = riverAt(30);
  Object.assign(S, { mode, pos: c.clone(), yaw: Math.atan2(aim.x - c.x, -(aim.z - c.z)), pitch: 0, roll: 0, phase: 'river', startY: c.y,''')
flight = rep(flight, "v: 0, throttle: 0.22, fuel: race ? race.fuel : 0.8, heat: race ? race.heat : 0.1,", "v: 0, throttle: 0.22, fuel: 0.9, heat: 0.1,")
flight = rep(flight, '''  if (mode === 'recon') { S.pos.y = RECON_Y[i]; S.started = true; S.v = 180; S.throttle = 0.25; PF.pos.copy(lineAt(i)); }
  document.getElementById('pre').classList.toggle('on', mode === 'pre');''', '''  rivalsReset(); S.placeAt = 0;
  document.getElementById('pre').classList.toggle('on', mode === 'pre');''')
flight = rep(flight, "if (e.key === 'Enter' && (S.mode === 'pre' || S.mode === 'recon')) reset('run');", "if (e.key === 'Enter' && S.mode === 'pre') reset('run');")
# ---- copilot KB tweaks
copilot = rep(copilot, "{ k: ['land', 'landing', 'pyramid', 'beacon', 'finish', 'field', 'end'], a: 'A leg ends only when you land. After the last gate, follow the beacon to the pyramid and set down inside the gold ring, below about ninety speed.' },",
  "{ k: ['land', 'landing', 'board', 'square', 'beacon', 'finish', 'home', 'end'], a: 'The race ends only when you land. After the green Home Stretch gate, climb back up to the board, fifteen kilometres up, and set down on your own square, slowly — below about ninety.' },\n  { k: ['lost', 'where', 'grid', 'square', 'squares', 'navigate', 'navigation', 'course', 'board', 'theater'], a: 'The race is flown over a great chess board, eight squares by eight, thirty-seven kilometres each, with the course at its centre. The top right of your screen says which square you are over. If you stray, I will send you to a square — the White knight on B1, say, or E4 — and the gold arrow points to the course. The edge of the board is the edge of the race.' },\n  { k: ['rival', 'rivals', 'race', 'queen', 'rook', 'knight', 'bishop', 'king', 'who', 'place'], a: 'Your rivals are the other side\\u2019s pieces still on the board. The queen is fastest; the rook is strong in the straights and slow in the turns; the bishop cuts corners; the knight jumps; the king is steady. Land before them.' },")
copilot = rep(copilot, "{ k: ['jump', 'jumping', 'flood', 'j', 'hogback', 'shortcut', 'bend', 'bends', 'loop'], a: 'On the deck over the water, hold J to flood the engines. The charge builds, and so does the heat. Let go and the energy dumps into the river as a steam blast that throws you over the ridge between two loops. You come out cool. Fly through the cyan jump gate at the top and the gold gates on the loop you jumped are cleared. The first stretch below the dam is river only.' },",
  "{ k: ['jump', 'jumping', 'flood', 'j'], a: 'On the deck over open water, hold J to flood the engines. The charge builds, and so does the heat. Let go and the steam blast throws you up and on in a long arc, and you come out cool.' },")
copilot += '''
/* what the copilot watches on the ring */
function copRules() {
  if (S.mode === 'pre') { copSay('The board, fifteen kilometres over the Cape. When you\\u2019re ready, we dive.', '!pre', 2); return; }
  if (!S.started) { copSay('On your square. Stand by — the race starts on go.', '!entry', 2); return; }
  if (S.over) { copSay(S.place === 1 ? 'Home first. Well flown.' : 'Home. Well flown.', '!down', 5); return; }
  copSay('Off the board and down to the deck — five hundred feet over the water. Throttle with E. Follow my vapour through the gold.', '!go', 3);
  if (S.cut !== COP.cutWas) {
    COP.cutWas = S.cut;
    if (S.cut === 2) copSay('Engines broken down — too hot. Glide; they come back at thirty percent.', null, 4);
    else if (S.cut === 3) copSay('Intakes iced. Let go of space and get out of the wet air — heat melts it.', null, 4);
    else if (S.cut === 1) copSay('Engines cut — heat. When they come back, ease off or vent.', null, 3);
    else copSay('Engines back.', null, 2);
  }
  if (S.phase === 'land') {
    copSay('That\\u2019s the Home Stretch. Climb home to the board and land on your own square, slowly.', '!land', 4);
    const sq = squareAt(ME.f, ME.r), d = Math.hypot(S.pos.x - sq.x, S.pos.z - sq.z);
    if (d < 300 && Math.abs(S.pos.y - sq.y) < 200 && S.v > 90) copSay('Too fast to land. Under ninety, on your square.', 'landfast', 3, 10);
  }
  if (S.cut <= 0 && (S.heatEq || 0) > 1.02 && S.heat > 0.55 && !S.venting) copSay('Heat will settle over the limit. Ease off, climb, or hold space to vent.', 'heatEq', 2, 18);
  if (S.fuel < 0.3 && !S.skim) copSay('Fuel under thirty percent. Down to the deck over the water to drink.', 'fuel', 2, 25);
  if (S.skim && S.heat > 0.7) copSay('You\\u2019re drinking hot. Ease the throttle while you drink.', 'skimhot', 1, 25);
  const over = S.row > 0 && S.row < ROWS ? (S.row > 1180 && S.row < 1700) : false;
  if (over && !S.overWater) copSay('Over the farmland now — no water to drink until the lake. Fill up before Fort Pierce next time.', '!land1', 2);
  if (S.missed > (COP.missed || 0)) { COP.missed = S.missed; copSay('Missed a gate — three seconds.', 'miss', 1, 6); }
  /* finding the way: far off, by the theater's squares ("proceed to the White knight, B1"); nearer, by the clock */
  if (S.phase === 'river' && S.t > 15) {
    const off = NAV.d * M_PER_UNIT / 1000, aim = riverAt(NAV.row + 60);
    const tq = squareOf(aim), same = tq && NAV.sq && tq.name === NAV.sq.name;
    if (off > 8) copSay('Off course, over ' + squareSay(NAV.sq) + '. ' + (same ? 'The course runs through this square' : 'Proceed to ' + squareSay(tq)) + ' — at ' + clockOf(aim) + ', ' + Math.round(off) + ' kilometres.', 'navfar', 3, 16);
    else if (off > 3) copSay('Course ' + Math.round(off) + ' kilometres, ' + clockOf(aim) + '.', 'navnear', 2, 12);
    const q = NAV.sq; if (q && q.name !== NAV.lastSq) { const was = NAV.lastSq; NAV.lastSq = q.name; if (was && S.pos.y > 600) copSay('Over ' + squareSay(q) + '.', null, 1); }
    const m = 5 * KM; if (S.pos.x < TH_X0 + m || S.pos.x > TH_X0 + TH_W - m || S.pos.z < TH_Z0 + m || S.pos.z > TH_Z0 + TH_W - m) copSay('The edge of the board ahead. Turn back in.', 'edge', 3, 12);
  }
  for (const L of LANDMARKS) { const d = Math.hypot(S.pos.x - L.at.x, S.pos.z - L.at.z); if (d < 1400 && S.pos.y < 1500) copSay(L.name.charAt(0).toUpperCase() + L.name.slice(1) + ', ' + clockOf(L.at) + '.', '!lm' + L.name, 1); }
  for (const g of gates) if (g.name && !g.done && g.row - S.row > 0 && g.row - S.row < 50) copSay(g.name.toLowerCase().replace(/(^|[\\s'])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace("'S ", "'s ") + ' ahead.' + (g.finish ? ' The last gate.' : ''), '!g' + g.k, 2);
  const P = placeNow(); if (P !== COP.place && S.t > 20) { const up = COP.place && P < COP.place; COP.place = P; copSay((up ? 'Up to ' : 'Now ') + ordinal(P) + ' of ' + (RIVALS.length + 1) + '.', null, 1); }
}
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : Math.min(n % 10, 4) % 4] || 'th');
document.getElementById('again').addEventListener('click', () => reset('run'));
document.getElementById('runBtn').addEventListener('click', () => reset('run'));
/* back to the chess game: the board takes it from here */
function backToMatch() { try { parent.postMessage({ moonracer: 'back', result: S.result || null }, '*'); } catch (e) {} }
if (EMBED) {
  for (const id of ['backBtn', 'leaveBtn']) { const b = document.getElementById(id); b.style.display = ''; b.addEventListener('click', backToMatch); }
  document.getElementById('homeLink').style.display = 'none';
  document.querySelector('#title a').removeAttribute('href'); document.querySelector('#title a').addEventListener('click', backToMatch);
}
/* the sky: four times of day, each with its painting; choosing one starts the page again in that light */
{ const box = document.getElementById('skyPick');
  for (const [k, p] of Object.entries(SKY_PRESETS)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = p.name.toUpperCase();
    b.style.cssText = 'flex:1;min-height:34px;font-size:10px;letter-spacing:.16em' + (k === SKY_KEY ? ';border-color:var(--brass);color:var(--brass)' : '');
    b.addEventListener('click', () => { if (k === SKY_KEY) return; try { localStorage.setItem('moonracer.cape.sky', k); } catch (e) {}
      const u = new URL(location.href); u.searchParams.set('sky', k); location.replace(u.href); });
    box.appendChild(b); } }
document.getElementById('preWho').textContent = 'You fly ' + ME.n + ' (' + PIECE_NAME[ME.p] + '). Against you: ' + RIVALS.map(r => r.n + ' (' + PIECE_NAME[r.p] + ')').join(', ') + '.';
'''
rest = rep(rest, '  return { i, u: unsqueeze(i, p.clone().sub(A[i]).dot(N[i])) - OFF[i] };', '  return { i, u: p.clone().sub(A[i]).dot(N[i]) };')
rest = rep(rest, "let best = null; try { best = parseFloat(localStorage.getItem('moonracer.best.hells')) || null; } catch (e) {}", "let best = null; try { best = parseFloat(localStorage.getItem('moonracer.best.cape')) || null; } catch (e) {}")
# ---- step()
step = rep(step, '''  const overWater = Math.abs(at.u) < RIVER_W / 2 + 2;''', '''  const overWater = waterAt(S.pos) > 0.5;''')
step = rep(step, '''  const wet = underRain(S.pos);''', '''  /* a storm: it rains (you drink, as under rain), the air is rough, and the cold wet air carries heat away fast */
  const storm = stormAt(S.pos), wet = underRain(S.pos) || !!storm;
  if (storm && S.started && !S.over) {
    S.pitch += (Math.random() - 0.5) * dt * 4; S.roll += (Math.random() - 0.5) * dt * 6; S.pos.y += (Math.random() - 0.5) * dt * 90;
    if (S.stormWas !== storm) { S.stormWas = storm; say('STORM · ROUGH AIR', 1.6); copSay('Into the storm. Rough air — but it rains, so you drink, and it cools the engines.', 'storm', 2, 40); }
  } else S.stormWas = null;''')
step = rep(step, '''  const shedRate = (0.02 + 0.14 * rho * (1 + 1.5 * coldAir)) * (venting ? 3 : 1);''', '''  const shedRate = (0.02 + 0.14 * rho * (1 + 1.5 * coldAir)) * (venting ? 3 : 1) * (storm ? 1.7 : 1);''')
step = rep(step, '''    else if (S.row < FIRST_JUMP_ROW) { if (clock - (S.jHint || -9) > 3) { S.jHint = clock; say('RIVER ONLY HERE — LEARN THE LINE', 1.8); } }
''', '')
step = rep(step, "say('GET DOWN TO THE DECK OVER THE WATER TO FLOOD', 1.8)", "say('GET DOWN TO THE DECK OVER THE WATER TO FLOOD', 1.8)")
step = rep(step, '''  const ground = Math.max(0, height(at2.i, at2.u), pyramidTop(S.pos));
  /* ON THE FIELD. After the last gate, touch down inside the finish ring,
     slowly, to finish */
  if (S.phase === 'land' && !S.over) {
    const f = FIELD.finish, d = Math.hypot(S.pos.x - f.c.x, S.pos.z - f.c.z);
    if (d < FIELD_SIZE.ringR && S.pos.y - f.y < 14 && S.v < 90) { say('DOWN · ' + f.name, 2.4); finish(); }
  }
  const soft = S.v < 90 && fieldPull(S.pos)[0] >= 1;            // setting down on a field costs nothing''',
'''  /* THE BOARD is solid: over it, its squares are the ground */
  const onBoard = Math.abs(S.pos.x) < 4 * SQ && Math.abs(S.pos.z) < 4 * SQ && S.pos.y > BOARD_Y - 40;
  const ground = onBoard ? BOARD_Y + 1 : 0;
  /* HOME. After the Home Stretch, set down on your own square, slowly, to finish */
  if (S.phase === 'land' && !S.over) {
    const sq = squareAt(ME.f, ME.r);
    if (Math.abs(S.pos.x - sq.x) < SQ * 0.7 && Math.abs(S.pos.z - sq.z) < SQ * 0.7 && S.pos.y - sq.y < 14 && S.v < 90) { say('HOME · ' + ME.n.toUpperCase(), 2.4); finish(); }
  }
  const soft = S.v < 90 && onBoard;            // settling on the board costs nothing''')
step = rep(step, '''  if (S.jump && S.jump.vy < 0 && S.pos.y < ground + 18) {
    const onWater = Math.abs(at2.u) < RIVER_W / 2 + 6;''', '''  if (S.jump && S.jump.vy < 0 && S.pos.y < ground + 18) {
    const onWater = overWater;''')
step = rep(step, '''  /* on the finish field too early: say why it will not count */
  if (S.phase === 'river' && S.started && !S.over && soft && S.pos.y - FIELD.finish.y < 30 && clock - (S.earlyT || -9) > 4) {
    S.earlyT = clock; say('FLY THE GRANDE RONDE GATE FIRST', 2.6);
  }''', '''  /* back on the board too early: say why it will not count */
  if (S.phase === 'river' && S.started && !S.over && soft && S.t > 30 && clock - (S.earlyT || -9) > 4) {
    S.earlyT = clock; say('FLY THE HOME STRETCH GATE FIRST', 2.6);
  }''')
step = rep(step, '''    if (ground > 1 && S.v > 40 && !soft && clock - S.hitT > 1.0) {''', '''    if (false && ground > 1 && S.v > 40 && !soft && clock - S.hitT > 1.0) {''')
step = rep(step, '''  if (S.pos.y > 7000) S.pos.y = 7000;                         // the top of the stage
  if (Math.abs(at2.u) > HALF - 200) {                          // the edge of the map
    S.pos.addScaledVector(N[at2.i], -Math.sign(at2.u) * (Math.abs(at2.u) - (HALF - 200)));
  }

  if (S.mode === 'recon' && !S.reconDone && S.row > (gates.length ? gates[gates.length - 1].row : ROWS - 30) - 5) {
    S.reconDone = true; PF.mode = 'field';
    document.getElementById('pre').classList.add('on'); document.getElementById('preDone').style.display = 'block';
    console.log('[moon-racer] recon complete');
  }
  if (S.phase === 'depart' && Math.abs(at2.u) < 300 && S.pos.y < 200) { S.phase = 'river'; say('INTO THE CANYON', 1.6); }''',
'''  if (S.pos.y > 7000) S.pos.y = 7000;                         // the top of the stage
  /* THE EDGE OF THE BOARD is the edge of the race: the curtain turns you back in */
  { const m = 300, x0 = TH_X0 + m, x1 = TH_X0 + TH_W - m, z0 = TH_Z0 + m, z1 = TH_Z0 + TH_W - m;
    if (S.pos.x < x0 || S.pos.x > x1 || S.pos.z < z0 || S.pos.z > z1) {
      S.pos.x = Math.min(x1, Math.max(x0, S.pos.x)); S.pos.z = Math.min(z1, Math.max(z0, S.pos.z));
      const back = Math.atan2(TH_X0 + TH_W / 2 - S.pos.x, -(TH_Z0 + TH_W / 2 - S.pos.z)); let d = back - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); S.yaw += d * Math.min(1, dt * 1.5);
      if (clock - (S.edgeT || -9) > 3) { S.edgeT = clock; say('THE EDGE OF THE BOARD', 1.6); }
    } }''')
step = rep(step, '''        const miss = S.pos.distanceTo(g.at) > 40;''', '''        const miss = S.pos.distanceTo(g.at) > g.r;''')
step = rep(step, '''      if (g.done || g.skip) continue;''', '''      if (g.done || g.skip || Math.abs(g.row - S.row) > 60) continue;     // only the gates near you along the ring (the ring comes back past the board)''')
step = rep(step, '''          S.phase = 'land';
          say('GRANDE RONDE · NOW LAND ON ' + FIELD.finish.name, 3);
          console.log('[moon-racer] last gate — landing at ' + FIELD.finish.name);''', '''          S.phase = 'land';
          say('HOME STRETCH · NOW CLIMB HOME AND LAND ON YOUR SQUARE', 3);
          console.log('[moon-racer] last gate — home to the board');''')
step = rep(step, '''    const off = S.phase === 'river' && Math.abs(at2.u) > RIVER_W / 2 + 260 && S.pos.y < 900;''', '''    const off = S.phase === 'river' && S.row > 300 && Math.abs(at2.u) > 2500 && S.pos.y < 900;''')
step = rep(step, '''    if (S.mode === 'recon' && S.reconDone) {}
    else if (S.phase === 'land' && PF.mode !== 'field') { PF.mode = 'field'; toWater.visible = waterMark.visible = false; }
    if (PF.mode === 'field') {
      /* over the finish pyramid, a beacon to land by; and the line to it */
      const f = FIELD.finish, target = new THREE.Vector3(f.c.x, f.y + FIELD_SIZE.pyH + 30, f.c.z);
      const step = Math.max(500, S.v * 1.8) * dt, gap = target.clone().sub(PF.pos);
      PF.pos.add(gap.length() > step ? gap.setLength(step) : gap);
      toField.geometry.setFromPoints([S.pos.clone(), new THREE.Vector3(f.c.x, f.y + 2, f.c.z)]); toField.computeLineDistances();
      toField.visible = true;''', '''    if (S.phase === 'land' && PF.mode !== 'field') { PF.mode = 'field'; toWater.visible = waterMark.visible = false; }
    if (PF.mode === 'field') {
      /* over your square, a beacon to land by; and the line to it */
      const sq = squareAt(ME.f, ME.r), target = sq.clone().add(new THREE.Vector3(0, 40, 0));
      const step = Math.max(500, S.v * 1.8) * dt, gap = target.clone().sub(PF.pos);
      PF.pos.add(gap.length() > step ? gap.setLength(step) : gap);
      toField.geometry.setFromPoints([S.pos.clone(), sq.clone()]); toField.computeLineDistances();
      toField.visible = true;''')
step = rep(step, '''      if (S.mode === 'run' && !PF.arc) {
        const jp = jumpPoints.find(j => !j.demo && PF.row >= j.i0 && PF.row < j.i1);''', '''      if (false) {
        const jp = null;''')
step = rep(step, '''      /* the way to water: the nearest river point */
      const w = riverAt(at2.i); w.y = 0.6;''', '''      /* the way to water: the course line, which is over water most of the way */
      const w = riverAt(Math.min(ROWS - 1, at2.i + 10)); w.y = 0.6;''')
step = rep(step, '''      const farFromWater = Math.abs(at2.u) > RIVER_W / 2 + 120 || S.pos.y > 150;''', '''      const farFromWater = !overWater || S.pos.y > 150;''')
step = rep(step, '''  const lowOver = Math.max(0, 1 - S.pos.y / 40) * (Math.abs(at2.u) < RIVER_W ? 1 : 0.35);''', '''  const lowOver = Math.max(0, 1 - S.pos.y / 40) * (overWater ? 1 : 0.35);''')
step = rep(step, '''  const gAt = locate(camPos, CAM_TRACK), gy = Math.max(0, height(gAt.i, gAt.u)) + 4;''', '''  const gy = (Math.abs(camPos.x) < 4 * SQ && Math.abs(camPos.z) < 4 * SQ && camPos.y > BOARD_Y - 40 ? BOARD_Y + 1 : 0) + 4;''')
step = rep(step, '''  scene.fog.far = 11000 + Math.max(0, alt - 600) * 6;''', '''  scene.fog.far = 11000 + Math.max(0, alt - 600) * 9;
  domeStep(alt);
  /* inside a cloud the world goes white */
  { let k = 0; const cp = camera.position;
    for (const cl of clouds) { const dx = (cp.x - cl.at.x) / cl.r, dz = (cp.z - cl.at.z) / cl.r, dy = (cp.y - cl.at.y) / (cl.h * 0.55); const e = dx * dx + dy * dy + dz * dz; if (e < 1) k = Math.max(k, Math.min(1, (1 - e) * 2.5)); }
    if (k > 0) { scene.fog.color.lerp(new THREE.Color(cl_white(k)), k); scene.fog.near *= 1 - k; scene.fog.far = scene.fog.far * (1 - k) + 260 * k; } else scene.fog.near = 2600; }
  groundU.fogColor.value.copy(scene.fog.color); groundU.fogNear.value = scene.fog.near; groundU.fogFar.value = scene.fog.far * 1.6; groundU.time.value = clock;
  groundU.skyCol.value.copy(SKY);''')
step = rep(step, '''  /* the HUD */
  hud(rho, skimming, inCloud);''', '''  rivalsStep(dt); navUpdate(); skyStep(dt); courseU.camPos.value.copy(camera.position);
  /* the theater's names: shown from high up, for the squares round you */
  { const hi = THREE.MathUtils.smoothstep(camera.position.y, 500, 1500);
    for (const s of TH_LABELS) { const d = s.position.distanceTo(camera.position), near = 1 - THREE.MathUtils.smoothstep(d, 1.8 * TH_U, 2.6 * TH_U);
      s.material.opacity = hi * near * 0.9; s.visible = s.material.opacity > 0.01; s.scale.set(d * 0.42, d * 0.105, 1); s.position.y = 60 + d * 0.01; } }
  /* the HUD */
  hud(rho, skimming, inCloud);''')
step = rep(step, "add(new THREE.Vector3(0, 10 + S.v * 0.004, 0));", "add(new THREE.Vector3(0, 16 + S.v * 0.006, 0));   // a little higher than the canyon's, so the wings read")
step = rep(step, "  if (!S.started) { S.pos.y = S.startY; }", "  if (!S.started) { S.pos.copy(squareAt(ME.f, ME.r)); }")
# ---- finish
fin = '''function finish() {
  S.over = true;
  const total = S.t;
  if (best === null || total < best) { best = total; try { localStorage.setItem('moonracer.best.cape', String(best)); } catch (e) {} }
  const home = RIVALS.filter(r => r.done).length; S.place = home + 1;
  /* the table: those home before you, you, then the rest in the order they are now */
  const rows = RIVALS.filter(r => r.done).sort((a, b) => a.finishT - b.finishT).map(r => [r.n, PIECE_NAME[r.p], fmt(r.finishT)]);
  rows.push([ME.n + ' (you)', PIECE_NAME[ME.p], fmt(total)]);
  RIVALS.filter(r => !r.done).sort((a, b) => b.row - a.row).forEach(r => rows.push([r.n, PIECE_NAME[r.p], 'still flying']));
  document.getElementById('endTable').innerHTML = rows.map((r, k) => '<div style="display:flex;justify-content:space-between;gap:16px"><span>' + (k + 1) + '. ' + r[0].replace(/</g, '&lt;') + ' · ' + r[1] + '</span><b style="font-weight:400;color:var(--ink)">' + r[2] + '</b></div>').join('');
  document.getElementById('endTime').textContent = fmt(total);
  document.getElementById('endGates').textContent = S.gatesDone + ' / ' + gates.length;
  document.getElementById('endPen').textContent = S.missed ? S.missed + ' · +' + (S.missed * 3) + ' s' : 'none';
  document.getElementById('endBest').textContent = fmt(best);
  document.getElementById('endPlace').textContent = ordinal(S.place) + ' of ' + (RIVALS.length + 1);
  S.result = { time: total, place: S.place, of: RIVALS.length + 1, me: ME.n, table: rows };
  try { if (EMBED) parent.postMessage({ moonracer: 'finish', result: S.result }, '*'); } catch (e) {}
  document.getElementById('end').style.display = 'flex';
  S.throttle = 0.2;
  console.log('[moon-racer] the Cape ring finished: ' + fmt(total) + ', ' + ordinal(S.place) + ' of ' + (RIVALS.length + 1) + ', missed ' + S.missed);
}'''
# ---- hud
hud = rep(hud, '''  document.getElementById('jumpTxt').textContent = S.jump ? 'IN THE ARC' : S.charge > 0 ? Math.round(S.charge * 100) + '%' : S.row < FIRST_JUMP_ROW ? 'RIVER ONLY' : 'J';''',
  '''  document.getElementById('jumpTxt').textContent = S.jump ? 'IN THE ARC' : S.charge > 0 ? Math.round(S.charge * 100) + '%' : 'J';''')
hud = rep(hud, '''  document.getElementById('gates').textContent = S.mode === 'recon' ? 'RECON · PRACTICE · ENTER TO START THE RUN'
    : S.mode === 'pre' ? 'BEFORE THE RUN'
    : S.phase === 'land'
    ? 'LAND · ' + FIELD.finish.name + ' ' + (Math.hypot(S.pos.x - FIELD.finish.c.x, S.pos.z - FIELD.finish.c.z) * M_PER_UNIT / 1000).toFixed(1) + ' km'
    : 'GATES ' + S.gatesDone + ' / ' + gates.length;
  document.getElementById('best').textContent = (race ? 'RACE ' + fmt(raceT0 + S.t) + ' · ' : '') + (best !== null ? 'BEST ' + fmt(best) : '');''',
'''  const sqH = squareAt(ME.f, ME.r);
  document.getElementById('gates').textContent = S.mode === 'pre' ? 'BEFORE THE RACE'
    : S.phase === 'land' ? 'HOME · YOUR SQUARE ' + (sqH.distanceTo(S.pos) * M_PER_UNIT / 1000).toFixed(1) + ' km'
    : 'GATES ' + S.gatesDone + ' / ' + gates.length + ' · ' + Math.round((LEN - S.row * STEP) / KM) + ' km TO GO';
  if (S.started && !S.over && clock - (S.placeAt || 0) > 0.5) { S.placeAt = clock; document.getElementById('place').textContent = 'PLACE ' + placeNow() + ' / ' + (RIVALS.length + 1); }
  document.getElementById('best').textContent = best !== null ? 'BEST ' + fmt(best) : '';
  { const nv = document.getElementById('nav'), arr = document.getElementById('navArrow');
    const q = NAV.sq, off = NAV.d * M_PER_UNIT / 1000;
    nv.textContent = (q ? 'OVER ' + squareLabel(q) : 'OFF THE BOARD') + (S.started && S.phase === 'river' && off > 1.5 ? ' · COURSE ' + off.toFixed(1) + ' km · ' + clockOf(riverAt(NAV.row + 40)).toUpperCase() : '');
    const show = S.started && !S.over && S.phase === 'river' && off > 3;
    arr.style.display = show ? '' : 'none';
    if (show) { const p = riverAt(NAV.row + 40), want = Math.atan2(p.x - S.pos.x, -(p.z - S.pos.z)); let d = want - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      const R = Math.min(innerWidth, innerHeight) * 0.36; arr.style.transform = 'translate(' + (Math.sin(d) * R).toFixed(0) + 'px,' + (-Math.cos(d) * R).toFixed(0) + 'px) rotate(' + d.toFixed(3) + 'rad)'; } }''')
hud = rep(hud, '''    for (const f of FIELDS) { x0 = Math.min(x0, f.c.x - 300); x1 = Math.max(x1, f.c.x + 300); z0 = Math.min(z0, f.c.z - 300); z1 = Math.max(z1, f.c.z + 300); }
''', '''    x0 = Math.min(x0, TH_X0); x1 = Math.max(x1, TH_X0 + TH_W); z0 = Math.min(z0, TH_Z0); z1 = Math.max(z1, TH_Z0 + TH_W);   // the whole theater board
''')
hud = rep(hud, '''  for (const f of FIELDS) { const [fx, fy] = M(f.c); mx.strokeStyle = '#ffd070'; mx.lineWidth = 1.5; mx.beginPath(); mx.arc(fx, fy, 5, 0, Math.PI * 2); mx.stroke(); mx.fillStyle = '#ffd070'; mx.fillRect(fx - 1.5, fy - 1.5, 3, 3); }''',
'''  { const [fx, fy] = M(new THREE.Vector3()); mx.strokeStyle = '#ffd070'; mx.lineWidth = 1.5; mx.strokeRect(fx - 4, fy - 4, 8, 8); }
  for (const R of RIVALS) { const [rx, ry] = M(R.pos); mx.fillStyle = '#' + new THREE.Color(R.hue).getHexString(); mx.beginPath(); mx.arc(rx, ry, 2.6, 0, Math.PI * 2); mx.fill(); }''')
hud = rep(hud, '''  mx.clearRect(0, 0, mapC.width, mapC.height);''', '''  mx.clearRect(0, 0, mapC.width, mapC.height);
  mx.strokeStyle = 'rgba(255,208,112,.28)'; mx.lineWidth = 1; mx.beginPath();          // the theater board's squares
  for (let k = 0; k <= 8; k++) { const [ax, ay] = M(new THREE.Vector3(TH_X0 + k * TH_U, 0, TH_Z0)), [bx, by] = M(new THREE.Vector3(TH_X0 + k * TH_U, 0, TH_Z0 + TH_W));
    const [cx2, cy2] = M(new THREE.Vector3(TH_X0, 0, TH_Z0 + k * TH_U)), [dx2, dy2] = M(new THREE.Vector3(TH_X0 + TH_W, 0, TH_Z0 + k * TH_U));
    mx.moveTo(ax, ay); mx.lineTo(bx, by); mx.moveTo(cx2, cy2); mx.lineTo(dx2, dy2); }
  mx.stroke();''')
hud = rep(hud, "mx.strokeStyle = 'rgba(143,196,216,.9)'; mx.lineWidth = 2; mx.beginPath();\n  for (let i = 0; i < ROWS; i += 5)", "mx.strokeStyle = 'rgba(143,196,216,.9)'; mx.lineWidth = 1.5; mx.beginPath();\n  for (let i = 0; i < ROWS; i += 5)")
# the craft: the winged Moon Racer craft, in your side's colour (the stage's simple X is gone)
_c0 = craft.index('const craft = new THREE.Group();'); _c1 = craft.index('const glowTex')
craft = craft[:_c0] + '''const craft = stageCraft(ME.p, ME.key, ME.hue, ME.emblem, true);
''' + craft[_c1:]
craft = craft.replace("X, simply: dark hull, gold trim, a green sail.", "Yours: the Moon Racer craft with a gull's wings (see the craft, above), in your side's colour.")
tail = tail.replace('requestAnimationFrame(frame);\n</script>', 'requestAnimationFrame(frame);\nwindow.__mr = { S, RIVALS, gates, squareAt, ME, FINISH_ROW, riverAt, ROWS, TH_LABELS, camera, NAV, STORMS, clouds, LANDMARKS };   // (for testing, from the console)\n</script>')
out = '\n'.join([head, js_top, J('course.js'), render, J('preset.js'), J('skydome.js'), J('ground.js'), beacon, J('sky.js'), J('landmarks.js'), J('gates.js'), J('theater.js'), J('who.js'), J('fleetcraft.js'), J('craft5.js'), craft, J('rivals.js').replace("let ME = {", "let ME = {"), J('vapour.js'), J('sound.js'), pf, jumpc, pfstate, water_rain, lineat, spray, flight, copilot, rest, step, fin, hud, tail])
# the frost lerps from the craft's own paint, pearl or oak, toward white
out = out.replace('''    hm.color.setRGB(0.105 + 0.75 * ic, 0.1 + 0.78 * ic, 0.114 + 0.82 * ic); hm.roughness = 0.5 + 0.4 * ic; }''',
'''    const b0 = hm.userData.base || (hm.userData.base = hm.color.clone()), r0 = hm.userData.r0 ?? (hm.userData.r0 = hm.roughness);
    hm.color.copy(b0).lerp(FROST, ic); hm.roughness = r0 + (0.9 - r0) * ic; }''')
out = out.replace("/* frost: the hull whitens with ice;", "const FROST = new THREE.Color(0.86, 0.89, 0.94);\n  /* frost: the hull whitens with ice;")
# the moving surfaces follow the flying
out = out.replace('''  /* the look of it */
  craft.position.copy(S.pos);''', '''  /* the moving surfaces follow the flying: ailerons the bank, elevators the pitch, the rudder the turn, flaps and slats
     when she slows to land (and at rest on her square) */
  { const yr = (S.yaw - (S.yaw0 ?? S.yaw)) / Math.max(dt, 1e-3), cl = v => Math.max(-1, Math.min(1, v)); S.yaw0 = S.yaw;
    S.rudder = (S.rudder || 0) + (cl(yr / 0.7) - (S.rudder || 0)) * Math.min(1, dt * 6);
    actuateCraft(craft, { roll: cl(S.roll / 0.6), pitch: cl(S.pitch / 0.35), yaw: S.rudder, flap: S.flapK || 0 });
    { const k = S.cut || S.fuel <= 0 ? 0 : 0.12 + 0.88 * S.throttle;   // the flame and the engines' sound follow the throttle; nothing with the engines out
      buildCraft5.thrust(craft, k, performance.now() / 1000); SND.engine(k); SND.hiss(S.venting ? 0.75 : 0); } }

  /* the look of it */
  craft.position.copy(S.pos);''')
# the vapour and the sweep, after she is placed for the frame
out = out.replace('''  craft.rotateZ(S.roll);
''', '''  craft.rotateZ(S.roll);
  /* the air made visible, and the wings swept to the speed (see vapour, above); flaps only while the wings are forward */
  { craft.updateMatrixWorld(true);
    const hum = humidity(rho, skimming || inCloud ? 1 : wet ? 0.8 : 0.25);
    const vs = VAP.step(PV, { v: S.v, yaw: S.yaw, roll: S.roll, pitch: S.pitch, flap: S.flapK || 0, hum, dt });
    S.flapK = Math.max(0, Math.min(1, (150 - S.v) / 90)) * (1 - Math.min(1, vs.sweep / 0.3));
    if (vs.crossed && S.started) { VAP.boom(S.pos.clone(), S.yaw, hum); copSay(vs.up ? 'Through the barrier.' : 'Subsonic.', 'mach', 2, 8); }
    if (vs.sweep > 0.95 && !S.hyper) { S.hyper = true; copSay('Hypersonic. Wings back.', 'hyper', 2, 12); }
    else if (vs.sweep < 0.85 && S.hyper) { S.hyper = false; copSay('Wings coming forward.', 'hyperOff', 1, 12); }
    VAP.stepRings(dt); }
''', 1)
out = out.replace('''    R.mesh.position.copy(R.pos); R.mesh.rotation.set(0, -R.yaw, 0);
''', '''    R.mesh.position.copy(R.pos); R.mesh.rotation.set(0, -R.yaw, 0);
    if (R.vap) { R.mesh.updateMatrixWorld(true); const ra = Math.exp(-Math.max(0, R.pos.y) / ATMO_H), wk = R.pos.y < DECK * 1.25 && waterAt(R.pos) > 0.5 ? 1 : 0.3;
      const vs = VAP.step(R.vap, { v: R.v, yaw: R.yaw, roll: 0, pitch: 0, flap: 0, hum: humidity(ra, wk), dt });
      if (vs.crossed && camera.position.distanceTo(R.pos) < 3000) VAP.boom(R.pos.clone(), R.yaw, 0.5); }
''', 1)
# your sail in your colour, after ME is known


# the sound: the air and the boom, the rivals' booms by distance, the jump's blast, quiet while paused
for a, b in [
  ("    if (vs.crossed && S.started) { VAP.boom(S.pos.clone(), S.yaw, hum); copSay(",
   "    SND.air(Math.min(1, S.v / 1300), vs.M);\n    if (vs.crossed && S.started) { VAP.boom(S.pos.clone(), S.yaw, hum); SND.boom(1); copSay("),
  ("      if (vs.crossed && camera.position.distanceTo(R.pos) < 3000) VAP.boom(R.pos.clone(), R.yaw, 0.5); }",
   "      if (vs.crossed && camera.position.distanceTo(R.pos) < 3000) { VAP.boom(R.pos.clone(), R.yaw, 0.5); SND.boom(1 - camera.position.distanceTo(R.pos) / 3600); } }"),
  ("    S.jump = { vy: JUMP_VY * c,", "    SND.blast(); S.jump = { vy: JUMP_VY * c,"),
  ("&& S.started && !S.over) { paused = !paused;", "&& S.started && !S.over) { paused = !paused; SND.pause(paused);"),
  ("function copilotPause(on) { paused = on && !S.over ? true : on ? paused : false;", "function copilotPause(on) { paused = on && !S.over ? true : on ? paused : false; SND.pause(paused);"),
]:
    assert out.count(a) == 1, a[:60]; out = out.replace(a, b)

# the bay: the Cape Ring starts from the hangar bay too
_snip = open(BASE + 'js/bay-snippet.html').read(); _i = out.index('<meta charset'); _j = out.index('>', _i) + 1; out = out[:_j] + '\n' + _snip.rstrip() + out[_j:]
open(BASE + '../cape.html','w').write(out)
print(len(out.split('\n')), 'lines')
