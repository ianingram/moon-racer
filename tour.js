/*
   REPO: moon-racer/tour.js
   MOON RACER — THE SHIP TOUR (1 Dec 2026; plans/ship-tour). Shared by drum.html, cockpit.html, quarters.html,
   briefing.html and observation.html: the stops, the tour's state, the card at each stop and the deck map.
   You land in the open bay, step down onto the drop deck and work up through the drum to the flight deck (deck 4:
   the cockpit and Captain Ingram's suite), then ride the Spiral home.
   State: localStorage 'moonracer.shiptour' = { stop, t } (briefing.html's 'moonracer.tour' is the site tour, not this).
   Then shore leave: fifteen minutes to explore before all hands are called to the briefing (see SHORE LEAVE below).
   A page joins in with  MRTour.page('<page>')  — it shows the card only when the tour is on (or ?tour=N is in its URL).
*/
(function () {
  const KEY = 'moonracer.shiptour';
  const STOPS = [
    null,
    { deck: 1, title: 'THE BAY', text: 'The drop ship rises through the open iris in the keel and settles on the bay. The iris closes under you.' },
    { deck: 1, title: 'FEET ON THE DECK', text: 'Welcome aboard the Amenti Studios airship. The deck crew salute the moment your feet touch the deck. Helmet in your pack; your board rode up in the hold and is here with you \u2014 B steps you on and off it, C calls it over.' },
    { deck: 1, title: 'THE DROP DECK', text: 'The fleet of five stands round the bow side of the bay; the bay ring glows in the floor. Walk it, or ride your board at deck power. The lift is on the starboard side: follow the gold beacon.' },
    { deck: 1, title: 'UP', text: 'The lift runs from the drop deck to the flight deck. E calls it; choose a deck. (The fire poles are for coming down.)' },
    { deck: 2, title: 'THE RING DECK', text: 'The balcony round the well, looking down on the drop deck. Behind the doors: the eleven department rooms and the drop board studio (room 01, the cyan sign). Park your board in a rack to go in. When you are ready, back to the lift for deck 3.' },
    { deck: 3, title: 'DECK 3', text: 'The briefing room is at the bow, the observation deck at the stern: E at either door. The Spiral starts here too. The lift goes on up to the flight deck.' },
    { deck: 4, title: 'THE FLIGHT DECK', text: 'The top of the drum: the cockpit, forward, and Captain Ingram’s suite beside it.' },
    { deck: 3, title: 'THE WAY DOWN', text: 'Ride the Spiral home to the drop deck: the slow lane outside, the fast lane inside with its drop slots. W to go.' },
  ];
  const DECKS = ['', 'THE DROP DECK', 'THE RING DECK', 'DECK 3', 'THE FLIGHT DECK'];
  const get = () => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && Date.now() - (s.t || 0) < 6 * 3600e3 ? s : null; } catch (e) { return null; } };
  const set = s => { try { if (s) localStorage.setItem(KEY, JSON.stringify({ ...s, t: Date.now() })); else localStorage.removeItem(KEY); } catch (e) {} };
  const urlStop = () => { const m = /[?&]tour(?:=(\d+))?(?:&|$)/.exec(location.search); return m ? (m[1] ? +m[1] : 1) : 0; };

  /* ---- the look: Menlo, gold on near-black, like every page aboard */
  const css = `
#mrtCard{position:fixed;left:18px;top:62px;z-index:30;width:min(460px,calc(100vw - 36px));background:rgba(7,9,12,.9);border:1px solid rgba(212,175,80,.6);box-shadow:0 0 40px rgba(0,0,0,.6);font:12px/1.65 Menlo,Consolas,monospace;color:#e8dcc0;padding:12px 14px 12px;display:none}
#mrtCard.on{display:block}#mrtCard .k{font-size:10px;letter-spacing:.2em;color:#8fa0b0}#mrtCard h3{margin:2px 0 6px;font:15px Menlo,monospace;letter-spacing:.22em;color:#d4af50;font-weight:400}
#mrtCard p{margin:0 0 10px}#mrtCard .b{display:flex;flex-wrap:wrap;gap:6px}#mrtCard button{background:none;border:1px solid rgba(212,175,80,.55);color:#f2efe6;font:11px Menlo,monospace;letter-spacing:.12em;padding:5px 9px;cursor:pointer}
#mrtCard button.go{border-color:#d4af50;background:rgba(212,175,80,.16);color:#ffe6a8}#mrtCard button:hover{background:rgba(212,175,80,.28)}#mrtCard .x{position:absolute;right:8px;top:6px;border:0;padding:2px 6px;color:#8fa0b0}
#mrtPill{position:fixed;left:18px;top:62px;z-index:30;display:none;background:rgba(7,9,12,.85);border:1px solid rgba(212,175,80,.5);color:#d4af50;font:11px Menlo,monospace;letter-spacing:.16em;padding:5px 10px;cursor:pointer}#mrtPill.on{display:block}
#mrtCard .m{float:right;margin:2px 0 6px 12px}#mrtCard .m svg{display:block;width:118px;height:89px}
#mrtFade{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .45s;z-index:40}`;
  let built = false, cardEl, pillEl, fadeEl, curStop = 0;
  function build() { if (built) return; built = true;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    cardEl = Object.assign(document.createElement('div'), { id: 'mrtCard' }); pillEl = Object.assign(document.createElement('div'), { id: 'mrtPill' });
    fadeEl = Object.assign(document.createElement('div'), { id: 'mrtFade' });
    document.body.append(cardEl, pillEl, fadeEl);
    pillEl.onclick = () => { pillEl.classList.remove('on'); cardEl.classList.add('on'); }; }

  /* the deck map, in the card: the drum in section, its four decks, the stop you are at */
  function map(n) { const s = STOPS[n]; if (!s) return '';
    const W = 170, H = 128, y = d => H - 14 - (d - 1) * 30, x0 = d => 38 - (d - 1) * 7, x1 = d => W - 8 + (d - 1) * 0;
    let g = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${W}" height="${H}" fill="rgba(7,9,12,.78)" stroke="rgba(212,175,80,.45)"/>`;
    g += `<path d="M30 ${y(1) + 4} L22 ${y(4) - 10} M${W - 14} ${y(1) + 4} L${W - 6} ${y(4) - 10}" stroke="#55606c" fill="none"/>`;
    for (let d = 1; d <= 4; d++) { const on = d === s.deck; g += `<line x1="${x0(d)}" y1="${y(d)}" x2="${x1(d) - 10}" y2="${y(d)}" stroke="${on ? '#d4af50' : '#6c7783'}" stroke-width="${on ? 2.5 : 1.2}"/>`;
      g += `<text x="6" y="${y(d) + 4}" font-family="Menlo,monospace" font-size="10" fill="${on ? '#ffd070' : '#8fa0b0'}">${d}</text>`;
      if (on) g += `<circle cx="${(x0(d) + x1(d)) / 2 - 5}" cy="${y(d) - 7}" r="5" fill="#d4af50"/><text x="${(x0(d) + x1(d)) / 2 + 4}" y="${y(d) - 3}" font-family="Menlo,monospace" font-size="9" fill="#ffd070">${n}</text>`; }
    g += `<line x1="${W - 22}" y1="${y(1)}" x2="${W - 22}" y2="${y(4)}" stroke="#8fe6a0" stroke-width="1.5" stroke-dasharray="3 2"/>`;
    g += `<text x="${W / 2}" y="${H - 2}" text-anchor="middle" font-family="Menlo,monospace" font-size="8.5" letter-spacing="1" fill="#8fa0b0">${DECKS[s.deck]}</text></svg>`;
    return g; }

  /* the card at a stop. opts.buttons: [{ label, go: true|false, fn }]; SKIP and LEAVE are added */
  function card(n, opts = {}) { build(); const s = STOPS[n] || {}; curStop = n;
    const title = opts.title || s.title, text = opts.text || s.text, k = opts.k || (n ? `THE SHIP TOUR · STOP ${n} OF 8 · DECK ${s.deck}` : 'THE SHIP TOUR');
    cardEl.innerHTML = `<button class="x" title="fold the card">–</button><div class="m">${map(n)}</div><div class="k">${k}</div><h3>${title}</h3><p>${text}</p><div class="b" style="clear:both"></div>`;
    const row = cardEl.querySelector('.b');
    for (const b of opts.buttons || []) { const e = document.createElement('button'); e.textContent = b.label; if (b.go) e.className = 'go'; e.onclick = () => b.fn(); row.appendChild(e); }
    if (!opts.noLeave) { const e = document.createElement('button'); e.textContent = '✕ LEAVE THE TOUR'; e.onclick = () => { end(); if (opts.onLeave) opts.onLeave(); }; row.appendChild(e); }
    cardEl.querySelector('.x').onclick = () => fold(); cardEl.classList.add('on'); pillEl.classList.remove('on');
    pillEl.textContent = `◉ TOUR · ${n || ''}${n ? '/8 ' : ''}${title}`; }
  function fold() { build(); cardEl.classList.remove('on'); pillEl.classList.add('on'); }
  function hide() { build(); cardEl.classList.remove('on'); pillEl.classList.remove('on'); }
  function go(n) { set({ stop: n }); }
  function end() { set(null); hide(); }
  function fade(on) { build(); fadeEl.style.opacity = on ? 1 : 0; }
  function leaveTo(url, n) { if (n) go(n); fade(true); setTimeout(() => { location.href = url; }, 480); }

  /* the pages beyond the drum: one card each, and the way on */
  const PAGES = {
    cockpit: { stop: 7, text: 'The cockpit: her helm, the globe and the course. Captain Ingram’s suite is beside it, on the port side of the flight deck.',
      buttons: [{ label: '▸ THE CAPTAIN’S SUITE', go: true, url: 'quarters.html?tour=7' }, { label: '▾ THE WAY DOWN', url: 'drum.html?tour=8', n: 8 }] },
    quarters: { stop: 7, title: 'THE CAPTAIN’S SUITE', text: 'Captain Ingram’s suite: the office and its bookcase, the lounge under the glass with the envelope overhead, the photographs. Look closer at anything with E.',
      buttons: [{ label: '▾ STOP 8 · THE WAY DOWN', go: true, url: 'drum.html?tour=8', n: 8 }, { label: '◂ THE COCKPIT', url: 'cockpit.html?tour=7' }] },
    briefing: { stop: 6, title: 'THE BRIEFING ROOM', text: 'Deck 3, at the bow: the map table, where missions are set and the sites briefed. Captain Ingram gives the debrief here.',
      buttons: [{ label: '▴ UP TO THE FLIGHT DECK', go: true, url: 'cockpit.html?tour=7', n: 7 }, { label: '◂ BACK TO DECK 3', url: 'drum.html?tour=6&at=brief' }] },
    observation: { stop: 6, title: 'THE OBSERVATION DECK', text: 'Deck 3, at the stern: the long windows and the world going by below.',
      buttons: [{ label: '▴ UP TO THE FLIGHT DECK', go: true, url: 'cockpit.html?tour=7', n: 7 }, { label: '◂ BACK TO DECK 3', url: 'drum.html?tour=6&at=obs' }] },
  };
  function page(id) { const P = PAGES[id]; if (!P) return false; const u = urlStop(), s = get(); if (!u && !s) return false;
    if (id === 'quarters' && (u === 9 || (!u && s && s.stop === 9))) {   /* the tour's end: at the door of the captain's suite */
      set(null); const show = () => card(0, { k: 'THE SHIP TOUR · COMPLETE', title: 'THE CAPTAIN’S SUITE', noLeave: true, text: 'You have seen her from the bay to the flight deck. This is Captain Ingram’s door: the office, the lounge under the glass, the photographs. Make yourself at home; E looks closer at anything. When you leave by the door, the ship is yours: go ashore, or explore her.',
        buttons: [{ label: 'COME IN', go: true, fn: () => hide() }] });
      if (document.body) show(); else addEventListener('DOMContentLoaded', show); console.log('[moon-racer] the ship tour: complete, at the suite'); return true; }
    const n = u || P.stop; go(n);
    const show = () => card(P.stop, { title: P.title, text: P.text, buttons: P.buttons.map(b => ({ label: b.label, go: b.go, fn: () => leaveTo(b.url, b.n) })) });
    if (document.body) show(); else addEventListener('DOMContentLoaded', show);
    console.log('[moon-racer] the ship tour: ' + id); return true; }

  /* ---- SHORE LEAVE IS SHORT (1 Dec 2026). Leave the captain's suite to explore the ship and the clock starts: thirty
     minutes. Five before the end the ship's announcement gives five minutes' warning; at thirty the deck officer calls all hands to
     assemble in the briefing room, and a minute later you are taken there. There Captain Ingram briefs you, and you go
     ashore. State: localStorage 'moonracer.liberty' = { t0, len (minutes), warned, called, callT }. ?liberty=N (minutes)
     starts it on any page, for testing. Going ashore clears it (here, and in hangar.html). */
  const LKEY = 'moonracer.liberty', PAGE = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
  const lget = () => { try { const L = JSON.parse(localStorage.getItem(LKEY) || 'null'); return L && Date.now() - L.t0 < 3 * 3600e3 ? L : null; } catch (e) { return null; } };
  const lset = L => { try { if (L) localStorage.setItem(LKEY, JSON.stringify(L)); else localStorage.removeItem(LKEY); } catch (e) {} };
  const LEAVE_MIN = 30;   /* shore leave, in minutes: the one number to change */
  function liberty(on, len = LEAVE_MIN) { lset(on ? { t0: Date.now(), len, warned: false, called: false } : null); }
  let siteName = null; const site = () => { try { return localStorage.getItem('moonracer.at') || 'giza'; } catch (e) { return 'giza'; } };
  fetch('sites.json').then(r => r.json()).then(j => { const s = (j.sites || []).find(x => x.id === site()); if (s) siteName = s.name; }).catch(() => {});
  const nm = () => (siteName || site().replace(/^./, c => c.toUpperCase())).toUpperCase();
  /* THE SHIP'S PA: the two-tone call chime through the drum's loudspeakers (a little echo off the hull), a hiss of open
     line under the voice, and the announcement read out (en-GB; silent if the voice is off: 'moonracer.voice'). */
  function ac() { try { return window.__mrtAC || (window.__mrtAC = new (window.AudioContext || window.webkitAudioContext)()); } catch (e) { return null; } }
  function chime() { const A = ac(); if (!A) return; try { if (A.state === 'suspended') A.resume();
    const out = A.createGain(), dl = A.createDelay(), fb = A.createGain(), bp = A.createBiquadFilter(); out.gain.value = .9; dl.delayTime.value = .19; fb.gain.value = .33; bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = .7;
    out.connect(bp); bp.connect(A.destination); bp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(A.destination);
    [[784, 0], [622, .55]].forEach(([f, d]) => { for (const [m, a] of [[1, .14], [2.01, .035], [3.02, .012]]) { const o = A.createOscillator(), g = A.createGain(), t = A.currentTime + d; o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + 1.5); o.connect(g).connect(out); o.start(t); o.stop(t + 1.6); } }); } catch (e) {} }
  function hiss(secs) { const A = ac(); if (!A) return; try { const n = A.createBufferSource(), b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = b; n.loop = true; const f = A.createBiquadFilter(), g = A.createGain(), t = A.currentTime + 1.1; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = .5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.012, t + .15); g.gain.setValueAtTime(.012, t + secs); g.gain.linearRampToValueAtTime(0, t + secs + .3);
    n.connect(f).connect(g).connect(A.destination); n.start(t); n.stop(t + secs + .4); } catch (e) {} }
  function pa(text) { chime(); let on = true; try { on = localStorage.getItem('moonracer.voice') !== 'off'; } catch (e) {} if (!on || !('speechSynthesis' in window)) return;
    const vs = speechSynthesis.getVoices(), v = vs.find(x => /en-GB/i.test(x.lang) && /Daniel|Arthur|Google UK English Male/i.test(x.name)) || vs.find(x => /en-GB/i.test(x.lang)) || vs.find(x => /^en/i.test(x.lang));
    const u = new SpeechSynthesisUtterance(text); if (v) u.voice = v; u.rate = .94; u.pitch = .88; hiss(Math.max(3, text.length / 13));
    setTimeout(() => { try { speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }, 1300); }
  function goAshore() { lset(null); leaveTo('hangar.html?ashore=' + encodeURIComponent(site())); }
  function briefingCard(secs) { card(0, { k: 'THE CAPTAIN’S BRIEFING · DECK 3', title: 'GOING ASHORE · ' + nm(), noLeave: true,
      text: 'Captain Ingram: “We are on station over ' + (siteName || site().replace(/^./, c => c.toUpperCase())) + '. Your drop ship is ready on the drop deck. Get down there, survey the site, bring back the readings, and watch the weather.” <br><span style="color:#8fa0b0">The drop ship leaves in <b id="mrtCount">' + secs + '</b> s.</span>',
      buttons: [{ label: '⬇ GO ASHORE · TO THE HANGAR', go: true, fn: goAshore }] }); }
  let briefT = null, callShown = false;
  function tick() { const L = lget(); if (!L) return; const m = (Date.now() - L.t0) / 60000;
    if (!L.warned && L.len > 6 && m >= L.len - 5) { L.warned = true; lset(L); pa('All hands. The captain’s briefing in five minutes, in the briefing room, deck three.'); card(0, { k: '◉ THE SHIP’S PA', title: 'FIVE MINUTES', noLeave: true, text: '“All hands: the captain’s briefing in five minutes, in the briefing room, deck 3.”', buttons: [{ label: 'UNDERSTOOD', go: true, fn: hide }] }); }
    if (!L.called && m >= L.len) { L.called = true; L.callT = Date.now(); lset(L); pa('All hands, all hands. Assemble in the briefing room, deck three, for the captain’s briefing. I say again: all hands to the briefing room.'); }
    if (L.called) { const left = Math.max(0, 60 - Math.round((Date.now() - L.callT) / 1000));
      if (PAGE === 'briefing') { if (briefT == null) { briefT = Date.now(); briefingCard(60); } const b = Math.max(0, 60 - Math.round((Date.now() - briefT) / 1000)); const e = document.getElementById('mrtCount'); if (e) e.textContent = b; if (b <= 0) goAshore(); return; }
      if (!callShown) { callShown = true; card(0, { k: '◉ THE SHIP’S PA · ALL HANDS', title: 'ASSEMBLE FOR BRIEFING', noLeave: true, text: 'The deck officer: “All hands, assemble in the briefing room, deck 3. Captain’s briefing. You are going ashore.” <br><span style="color:#8fa0b0">The lift takes you there in <b id="mrtCount">' + left + '</b> s.</span>', buttons: [{ label: '▸ TO THE BRIEFING ROOM', go: true, fn: () => leaveTo('briefing.html?assemble=1') }] }); }
      const e = document.getElementById('mrtCount'); if (e) e.textContent = left; if (left <= 0 && callShown !== 'gone') { callShown = 'gone'; leaveTo('briefing.html?assemble=1'); } } }
  { const q = new URLSearchParams(location.search); if (q.has('liberty')) liberty(true, +q.get('liberty') || LEAVE_MIN);
    if (PAGE === 'briefing' && q.has('assemble')) { const L = lget() || { t0: Date.now() - 16 * 60000, len: 15, warned: true }; L.called = true; L.callT = L.callT || Date.now(); lset(L); }
    const start = () => { tick(); setInterval(tick, 1000); }; if (document.body) start(); else addEventListener('DOMContentLoaded', start); }

  window.MRTour = { STOPS, DECKS, get, set, go, end, card, fold, hide, map, fade, leaveTo, page, urlStop, liberty, goAshore, get libertyState() { return lget(); }, get stop() { return curStop; } };
})();
