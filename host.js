/* ==========================================================================
   REPO: moon-racer/host.js · THE ROOM HOSTS (18 Dec 2026)
   Ian: "any room that I enter there should be someone to greet me and show me around. There are several rooms. I
   should be able to talk with the staff and ask questions and engage with what they are doing on the ship."

   One file, loaded by every room aboard (<script src="host.js" defer></script>). In each room a member of the crew
   keeps the door: they greet you when you come in (once a visit), and their card sits in the lower left:
     · SHOW ME AROUND   they walk you through the room, stop by stop, aloud
     · 🎙 TALK          a spoken conversation through your microphone (the Amenti interface: what you say goes to
                        the Amenti Worker's /listen, they answer by Ask Amenti, aloud by /speak; the mic opens again
                        when they finish; talk over them and they stop and listen; two silences end it)
     · the box          type a question instead
   What they know of the room is the room's own page: its header (the notes at the top of the file, which say what is
   in it and how it works) is read when the card opens and given to them with their own part in it, so they never
   describe a room that isn't there. HOSTS below: who keeps which room, their voice (a Gemini voice of the Amenti
   voice engine), their greeting, the stops of their tour. A page can move the camera to a stop by defining
   window.__hostGo(stopId); without it the tour is spoken.
   The card hides with ✕ (H in the card's keys reopens it: the ◉ tab). The browser's voice speaks only if the
   engine can't be reached. Console: [moon-racer] host lines.
   ========================================================================== */
(function () {
  'use strict';
  var PROXY = 'https://amenti-proxy.ingram-ian.workers.dev', MODEL = 'claude-haiku-4-5-20251001';
  var STYLE = 'Crew of a great airship showing a visitor round: warm, clear, unhurried, a little proud of the ship. Accent and dialect: neutral English.';
  var HOSTS = {
    'hangar': { name: 'Chief Ibarra', full: 'Chief Petty Officer Rosa Ibarra', role: 'hangar deck chief, a New Zealander', voice: 'Aoede', accent: 'New Zealand English, a clear Kiwi accent (the short i, the raised e, the rising lilt), held from the first word to the last',   /* (18 Dec, Ian) */
      greet: 'Welcome to the hangar, the bottom deck of the drum. I\u2019m Chief Ibarra; I keep the bay and the fleet. Five craft, one for each chess piece. Want me to show you round?',
      stops: [['fleet', 'These are the fleet\u2019s five: King, Queen, Rook, Bishop and Knight, each in White\u2019s pearl or Black\u2019s Manor oak. Drag one to turn it on its stand and look her over.'],
              ['bay', 'Under us is the bay. The drop ships go out through it with your board clamped beneath, and they come home the same way.'],
              ['run', 'The hypersonic run: off the stand, through the barrier, wings back to the delta, and home. R starts it, or the button.'],
              ['ashore', 'When you go ashore you pick your drop ship here, and she carries you down to the site.'],
              ['doors', 'Up the lift is the briefing room, and the engine shop is right beside us. Ask me anything about the craft.']] },
    'drum': { name: 'Ensign Quinn', full: 'Ensign Theo Quinn', role: 'the ship\u2019s guide on the drum', voice: 'Achird',
      greet: 'Hello, and welcome aboard the drum, the four decks hung under the envelope. I\u2019m Ensign Quinn. You can ride the whole ship on your board. Shall I show you the way round?',
      stops: [['decks', 'Four decks: the drop deck at the bottom, the ring deck above it with the rooms in a ring, deck three with the briefing room and the observation deck, and deck four at the top, the flight deck.'],
              ['ring', 'The Ring is the circuit round the ring deck; the Drop-in takes you down to the deck below.'],
              ['spiral', 'The Spiral runs from deck three all the way down to the drop deck: a slow route round the outside, a fast one near the inside with drop slots.'],
              ['lift', 'The lift is on the starboard side and stops at all four decks.'],
              ['doors', 'To go into a room, ride up to its door. When you\u2019re close the middle of the screen says press E. Press it: your board goes in the rack by the door and you walk in.'],
              ['rules', 'B steps you off the board and back on; C calls it to you if you walked away. The question mark brings up the how-to card. Ask me about any of it.']] },
    'quarters': { name: 'Mr Hollis', full: 'Mr Hollis', role: 'the captain\u2019s steward', voice: 'Iapetus',
      greet: 'Good evening. Welcome to the captain\u2019s suite; I\u2019m Hollis, his steward. The captain won\u2019t mind you looking round. May I show you?',
      stops: [['office', 'The office: the airship\u2019s scale model under glass, the chart of the tour, and the case for the fourteen seals.'],
              ['library', 'The bookcase is the Library of Legends. And the findings wall shows what the surveys have turned up.'],
              ['lounge', 'The lounge looks straight out through the glass: the Chesterfield, the bar, the ship\u2019s clock, the brass telescope, and the two orange trees in their whisky barrels.'],
              ['photos', 'The photo wall has a brass light over every picture: the skies of the tour.'],
              ['rest', 'Bedroom, dressing room and bath beyond. Ask me anything about the captain\u2019s things.']] },
    'engine-shop': { name: 'Chief Mensah', full: 'Chief Engineer Kofi Mensah', role: 'chief of the engine shop', voice: 'Algieba',
      greet: 'Welcome to the engine shop. Mensah, chief engineer. We open the drop ships\u2019 engines up on these benches and run them on the rigs. Want the tour?',
      stops: [['benches', 'On the benches, the drop ships\u2019 engines opened up, the bare chassis on trestles, the board decks.'],
              ['rig1', 'Rig one, the thrust stand: your drop ship on four load cells. Set the engine tilt, the thrust over weight, the climb, then run her up and read the cells.'],
              ['rig2', 'Rig two is the core stand: your board in a gimbal cage with a dummy rider. The cores tilt twenty-two degrees from the factory to drive and brake.'],
              ['drive', 'On the port wall, how the drive works: inside a core there is only fast wet air, spun so hard it stands off the chamber wall and never touches it.'],
              ['ask', 'Ask me anything about the engines. I never tire of it.']] },
    'outfitter': { name: 'Rafa', full: 'Rafa Santos', role: 'the outfitter\u2019s clerk, behind the counter', voice: 'Zubenelgenubi',
      greet: 'Hi, welcome to the Outfitter! I\u2019m Rafa, behind the counter. Everything here is free, like the food. Want me to show you what we\u2019ve got?',
      stops: [['jackets', 'Jackets and hoodies on the left wall, a rail of them below.'],
              ['boots', 'The boot wall is on the right, on the lit glass shelves.'],
              ['counter', 'Goggles and glasses in the glass counter in the middle.'],
              ['stage', 'Press E on anything and you\u2019re up on the fitting stage in it, by the three-way mirror. Wear it, and you wear it everywhere: aboard, on the board, ashore.'],
              ['ask', 'One top, one pair of boots, one thing over the eyes. Ask me what suits you.']] },
    'skydeck': { name: 'Henri', full: 'Henri Dubois', role: 'the maitre d\u2019 of the sky deck', voice: 'Rasalgethi',
      greet: 'Bonsoir, and welcome to the sky deck, the officers\u2019 mess on the very top of the envelope. I am Henri. May I show you round before you sit?',
      stops: [['vault', 'A glass vault forty-eight metres long on the spine of the envelope; at the bow end, the glass apse looks all the way down the spine.'],
              ['galley', 'To port, the show galley. To starboard, the glass cellar of the Fruton reserve.'],
              ['table', 'The captain\u2019s table seats sixteen, under three chandeliers. The tables for two are along the glass.'],
              ['bar', 'The grand piano, and the bar in the apse.'],
              ['menu', 'Sit at your table by the glass and the steward brings the menu: the Amenti specials, dishes from the books of Amenti Studios.']] },
    'observation': { name: 'Lt Petrov', full: 'Lieutenant Ana Petrov', role: 'the observation officer', voice: 'Despina',
      greet: 'Welcome to the observation deck. I\u2019m Lieutenant Petrov. Nothing but glass between you and the world down there. Shall I point things out?',
      stops: [['glass', 'A blister of glass out of the starboard side and down under the keel, with a glass floor you can look straight down through.'],
              ['circle', 'She circles the site four kilometres out and fifteen hundred metres up, with the site to starboard.'],
              ['floor', 'F looks down through the floor. I tells you what\u2019s below.'],
              ['ask', 'Ask me what you\u2019re looking at.']] },
    'halodeck': { name: 'Dr Asante', full: 'Doctor Imani Asante', role: 'the Halo-Deck\u2019s programmer', voice: 'Sulafat',
      greet: 'Welcome to the Halo-Deck. I\u2019m Doctor Asante. Your survey of a site gets rebuilt round you here, at true size, age by age. Want to see how?',
      stops: [['room', 'A black room twenty-four metres square under a gold grid. When a program runs, the walls dissolve into the site.'],
              ['ages', 'Stonehenge first: eight thousand BC, the pine posts; three thousand BC, the first enclosure; two thousand five hundred BC, the stones raised; and today, the scan from your mission.'],
              ['lines', 'The lines are reconstruction, from the published plans and the excavations; the scan is what survives.'],
              ['ask', 'Ask me about any of the ages.']] },
    'survey': { name: 'Dr Halvorsen', full: 'Doctor Lars Halvorsen', role: 'the survey officer', voice: 'Schedar',
      greet: 'Welcome to the survey room. Halvorsen. This is how we see the Earth from a distance. May I walk you round the stations?',
      stops: [['globe', 'The great globe in the middle, its layers switched: the Blue Marble, the Earth at night, the height of the land. Every site of the tour is marked.'],
              ['stations', 'Eight stations round the wall, one for each way of looking: satellites, LiDAR, radar from space, ground radar, sonar, muons, composites, balloons and kites.'],
              ['cards', 'Each has a working model of how it sees, and a card of real results, sourced.'],
              ['halo', 'Where there are results, a way through into the Halo-Deck with them laid in. Ask me how any of them works.']] },
    'archaeology-lab': { name: 'Dr Nakamura', full: 'Doctor Yuki Nakamura', role: 'the ship\u2019s conservator', voice: 'Callirrhoe',
      greet: 'Welcome to the archaeology lab. I\u2019m Doctor Nakamura, the conservator. Whatever you raise comes in here. Let me show you.',
      stops: [['bench', 'The receiving bench, under the hatch, where the carrier boards bring the finds in.'],
              ['baths', 'Six wet-treatment stations round the walls. A find goes only into the bath its material needs.'],
              ['time', 'Desalination takes months, so the lab keeps its own clock and goes on working while you\u2019re away.'],
              ['register', 'The register wall at the far end. Nothing here can be spoiled: a find put in the wrong bath is refused, not ruined.']] },
    'drop-ship-lab': { name: 'Mr Carver', full: 'Owen Carver', role: 'the drop ships\u2019 chief designer', voice: 'Sadaltager',
      greet: 'Welcome to the drop ship lab. Carver, chief designer. It\u2019s a nave, really, built to a Gothic rule. Shall I take you down it?',
      stops: [['nave', 'Thirty metres by eighteen, the vault twenty-four metres up: five times any room aboard. Nave is from navis, a ship.'],
              ['exhibits', 'Eight exhibits down the nave: the families of fluidic thrust vectoring, in the order the field found them.'],
              ['curve', 'So the walk is a trade-off curve: the shock vector buys angle and pays in thrust; throat skewing is efficient but gentle; the dual throats at the east end get both.'],
              ['ask', 'Underneath, they all work the same way: an uneven push of pressure on the nozzle walls. Ask me about any of them.']] },
    'cabin': { name: 'Finch', full: 'Petty Officer June Finch', role: 'the crew quarters steward', voice: 'Achernar',
      greet: 'Welcome to crew country. I\u2019m Finch; I look after the cabins. Yours is four-oh-eight, at the end. Want me to show you in?',
      stops: [['corridor', 'Eight cabins with the crew\u2019s names on the doors. Press E on your plate to put your name on it.'],
              ['inside', 'Your bunk, the wardrobe with everything you\u2019ve worn from the Outfitter, your helmet on its stand, your board in its rack.'],
              ['desk', 'The desk and the tablet shelf: a field tablet for every mission flown.'],
              ['trophies', 'The trophy case, a plaque for each key, your records and your sky deck invitations. And a Fruton chiller by the door.']] },
    'hoopdreams': { name: 'Coach Avery', full: 'Coach Marcus Avery', role: 'Hoop Dreams\u2019 coach', voice: 'Fenrir',
      greet: 'Hey, welcome to Hoop Dreams! Coach Avery. Shooting baskets at Mach two, the world going by under the glass. Want the rundown?',
      stops: [['booth', 'A narrow court in a glass chamber. You run sideline to sideline and shoot at a hoop that slides along its rail while the board turns.'],
              ['shoot', 'A and D to run, hold SPACE to rise and set the power, let go to shoot.'],
              ['score', 'A basket is two, a swish one more, off the board one more; three in a row doubles them. Every three baskets the hoop moves faster.'],
              ['round', 'Sixty seconds a round from your first shot. Your best is kept. Ask me for tips.']] },
    'board-lab': { name: 'Sgt Kerr', full: 'Tech Sergeant Dana Kerr', role: 'the board lab\u2019s technician', voice: 'Autonoe',
      greet: 'Welcome to the board lab. Kerr. This is where we look at the drop board on its own and tune it. Want a quick tour?',
      stops: [['board', 'The board by itself, against the sky. Drag to look round; wheel to come nearer.'],
              ['drive', 'W drives, S brakes, A and D turn. One to hover, two for the drop.'],
              ['ask', 'R puts the rider on or off. Ask me anything about the board.']] },
    'craft-lab': { name: 'Celeste', full: 'Celeste Wren', role: 'the mistress of the Queen\u2019s Dressing Room', voice: 'Vindemiatrix',
      greet: 'Welcome to the Queen\u2019s Dressing Room. I\u2019m Celeste. Here the five craft stand by themselves to be looked at and dressed. Shall I show you?',
      stops: [['five', 'Left and right arrows choose the craft; W and B the side, White or Black.'],
              ['views', 'One to six for the views. O for ornament, C for crest and lettering, L for the strobes.'],
              ['ask', 'H puts the wings back. Ask me about any of the five.']] }
  };
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '');
  var H = HOSTS[page]; if (!H) return;
  try { if (window.self !== window.top && /embed=1/.test(location.search)) return; } catch (e) {}

  /* ---- the card */
  var css = '#mrHost{position:fixed;left:16px;bottom:16px;z-index:40;width:min(380px,calc(100vw - 32px));background:rgba(12,11,9,.9);border:1px solid rgba(212,175,80,.55);color:#ece3cf;font:13px/1.45 Georgia,serif;box-shadow:0 8px 30px rgba(0,0,0,.45)}'
    + '#mrHost .hd{display:flex;align-items:center;gap:10px;padding:9px 10px 7px;border-bottom:1px solid rgba(212,175,80,.25)}'
    + '#mrHost .bd{width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#e8c76a,#8a6a22);color:#1b140a;display:flex;align-items:center;justify-content:center;font:600 13px Georgia,serif;flex:none}'
    + '#mrHost .nm{flex:1;min-width:0}#mrHost .nm b{display:block;color:#ffd98a;font-weight:600;letter-spacing:.04em}#mrHost .nm small{color:#b8ab90;font-size:11px}'
    + '#mrHost .x{background:none;border:0;color:#b8ab90;font-size:16px;cursor:pointer;padding:4px 6px}'
    + '#mrHost .log{max-height:150px;overflow-y:auto;padding:8px 10px}#mrHost .log p{margin:0 0 6px}#mrHost .log .y{color:#ffd98a}'
    + '#mrHost .row{display:flex;gap:6px;padding:0 10px 10px;flex-wrap:wrap}#mrHost button.b{font:600 11px ui-monospace,Menlo,monospace;letter-spacing:.08em;background:rgba(212,175,80,.14);border:1px solid rgba(212,175,80,.55);color:#ffd98a;padding:7px 9px;cursor:pointer}'
    + '#mrHost button.b.on{background:#d4af50;color:#1b140a}#mrHost input{flex:1;min-width:120px;background:#14110c;border:1px solid rgba(212,175,80,.35);color:#f3ead7;font:13px Georgia,serif;padding:6px 8px}'
    + '#mrHostTab{position:fixed;left:16px;bottom:16px;z-index:40;background:rgba(12,11,9,.9);border:1px solid rgba(212,175,80,.55);color:#ffd98a;font:600 11px ui-monospace,Menlo,monospace;letter-spacing:.1em;padding:8px 10px;cursor:pointer;display:none}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var el = document.createElement('div'); el.id = 'mrHost';
  var ini = H.name.replace(/^(Chief|Ensign|Mr|Dr|Lt|Sgt|Coach)\s+/, '').slice(0, 1);
  el.innerHTML = '<div class="hd"><div class="bd">' + ini + '</div><div class="nm"><b>' + esc(H.full) + '</b><small>' + esc(H.role) + '</small></div><button class="x" title="hide">\u2715</button></div>'
    + '<div class="log"></div><div class="row"><button class="b" data-a="tour">SHOW ME AROUND</button><button class="b" data-a="talk">\ud83c\udf99 TALK</button></div>'
    + '<div class="row"><input placeholder="Ask ' + esc(H.name) + '\u2026" autocomplete="off"><button class="b" data-a="ask">ASK</button></div>';
  var tab = document.createElement('div'); tab.id = 'mrHostTab'; tab.textContent = '\u25c9 ' + H.name.toUpperCase();
  function mount() { document.body.appendChild(el); document.body.appendChild(tab); }
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
  var log = el.querySelector('.log'), inp = el.querySelector('input'), talkB = el.querySelector('[data-a=talk]'), tourB = el.querySelector('[data-a=tour]');
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function line(who, t, me) { var p = document.createElement('p'); p.innerHTML = '<span class="' + (me ? 'y' : '') + '">' + esc(who) + '</span> ' + esc(t); log.appendChild(p); log.scrollTop = log.scrollHeight; return p; }
  el.querySelector('.x').onclick = function () { stop(); talkEnd(); el.style.display = 'none'; tab.style.display = 'block'; };
  tab.onclick = function () { el.style.display = 'block'; tab.style.display = 'none'; };
  ['keydown', 'keyup', 'keypress'].forEach(function (k) { el.addEventListener(k, function (e) { e.stopPropagation(); if (k === 'keydown' && e.key === 'Enter' && e.target === inp) askTyped(); if (k === 'keydown' && e.key === 'Escape') inp.blur(); }); });
  el.querySelector('[data-a=ask]').onclick = askTyped;
  tourB.onclick = function () { TOUR.on ? tourEnd() : tourStart(); };
  talkB.onclick = function () { TALK.on ? talkEnd() : talkStart(); };

  /* ---- the voice: the Amenti engine, one piece ahead, a refused piece asked again; the browser's only as a fallback */
  var V = { gen: 0, a: null, speaking: false };
  function stop() { V.gen++; if (V.a) { try { V.a.pause(); } catch (e) {} V.a = null; } try { speechSynthesis.cancel(); } catch (e) {} V.speaking = false; }
  function say(text, done, quiet) {
    stop(); var gen = V.gen; if (!quiet) line(H.name, text); var parts = [], ss = String(text).match(/[^.!?]+[.!?]*\s*/g) || [String(text)]; ss = ss.map(function (x) { return x.trim(); }).filter(Boolean);
    for (var i = 0; i < ss.length; i++) { if (parts.length >= 2 && (parts[parts.length - 1] + ' ' + ss[i]).length <= 300) parts[parts.length - 1] += ' ' + ss[i]; else if (parts.length === 1 && parts[0].length < 60 && (parts[0] + ' ' + ss[i]).length <= 140) parts[0] += ' ' + ss[i]; else parts.push(ss[i].slice(0, 300)); }   /* (18 Dec, Ian: answers lagging) the first sentence goes alone, so the voice starts sooner */
    var get = function (p) { return fetch(PROXY + '/speak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: p, style: H.accent ? STYLE.replace('neutral English', H.accent) : STYLE, voice: H.voice }) })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }).then(function (b) { return URL.createObjectURL(b); }); };
    var tryGet = function (p) { var waits = [700, 1600, 3200], k = 0; var go = function () { return get(p).catch(function (e) { if (k >= waits.length || gen !== V.gen) return null; return new Promise(function (r) { setTimeout(r, waits[k++]); }).then(go); }); }; return go(); };   /* refused pieces asked again; never a stand-in voice (18 Dec: "the voice keeps changing") */
    var i = 0, next = tryGet(parts[0]), finish = function () { if (gen !== V.gen) return; V.speaking = false; done && done(); };
    V.speaking = true;
    (function play() {
      next.then(function (src) { if (gen !== V.gen) return; next = i + 1 < parts.length ? tryGet(parts[i + 1]) : null;
        if (!src) { i++; if (i < parts.length && next) play(); else finish(); return; }
        var a = new Audio(src); V.a = a; V.spokeAt = performance.now(); a.onended = a.onerror = function () { if (gen !== V.gen) return; i++; if (i < parts.length && next) play(); else finish(); }; a.play().catch(function () { finish(); }); })
      .catch(function (e) { if (gen !== V.gen) return; console.log('[moon-racer] host voice engine: ' + e.message); finish(); });
    })();
  }

  /* ---- greeting: once a visit to the room */
  var greeted = false; try { greeted = sessionStorage.getItem('mrhost.' + page) === '1'; } catch (e) {}
  function greet() { if (greeted) { line(H.name, 'Welcome back. Ask me anything, or I can show you round again.'); return; } greeted = true; try { sessionStorage.setItem('mrhost.' + page, '1'); } catch (e) {}
    say(H.greet, null, SHOWN); }
  /* browsers let a page speak only after you have touched it: greet on the first click or key, or show the words at once */
  var armed = false; function arm() { if (armed) return; armed = true; removeEventListener('pointerdown', arm, true); removeEventListener('keydown', arm, true); setTimeout(greet, 250); }
  addEventListener('pointerdown', arm, true); addEventListener('keydown', arm, true);
  var SHOWN = false; setTimeout(function () { if (!armed && !greeted) { line(H.name, H.greet); SHOWN = true; } }, 1800);

  /* ---- the tour */
  var TOUR = { on: false, i: 0 };
  function tourStart() { TOUR.on = true; TOUR.i = 0; tourB.textContent = '\u25a0 STOP THE TOUR'; tourB.classList.add('on'); tourStep(); }
  function tourStep() { if (!TOUR.on) return; var s = H.stops[TOUR.i]; if (!s) { tourEnd(); return; }
    try { if (window.__hostGo) window.__hostGo(s[0]); } catch (e) {}
    say(s[1], function () { if (!TOUR.on) return; TOUR.i++; setTimeout(tourStep, 900); }); }
  function tourEnd() { TOUR.on = false; tourB.textContent = 'SHOW ME AROUND'; tourB.classList.remove('on'); }

  /* ---- asking: Ask Amenti, as this crew member, knowing this room from the room's own page */
  var ROOM = null, chat = [];
  function roomNotes() { if (ROOM !== null) return Promise.resolve(ROOM);
    return fetch(location.pathname, { cache: 'force-cache' }).then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/<!--([\s\S]*?)-->/) || t.match(/\/\*([\s\S]*?)\*\//); ROOM = m ? m[1].replace(/=+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 3500) : ''; return ROOM; }).catch(function () { ROOM = ''; return ''; }); }
  /* (18 Dec, Ian: "the deck officer can't tell me anything about how the craft operates") every crew member knows the
     ship's manual: crew/ship-notes.txt, gathered from the pilot's manual and the hangar, drop-ship and ground pages */
  var SHIP = null; function shipNotes() { if (SHIP !== null) return Promise.resolve(SHIP);
    return fetch('crew/ship-notes.txt', { cache: 'force-cache' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { SHIP = t.slice(0, 22000); return SHIP; }).catch(function () { SHIP = ''; return ''; }); }
  function askTyped() { var q = inp.value.trim(); if (!q) return; inp.value = ''; ask(q); }
  function ask(q) { if (/\b(show me (a)?round|give me (a|the) tour|tour)\b/i.test(q) && q.length < 60) { line('YOU', q, true); tourStart(); return; }   /* asked aloud or typed, it starts the tour */
    tourEnd(); line('YOU', q, true); var wait = line(H.name, '\u2026'); chat.push({ role: 'user', content: q });
    return Promise.all([roomNotes(), shipNotes()]).then(function (all) { var notes = all[0], ship = all[1];
      var system = 'You are ' + H.full + ', ' + H.role + ', aboard the Amenti Studios airship in the game Moon Racer: a great airship that tours the world\u2019s ancient sites, with a drum of four decks hung under its envelope. A visitor has come into your room and you are showing them round. Answer in the first person, warm and brisk, as crew who love the ship: one to three short sentences, the first of them short (it is spoken while the rest is still being voiced), spoken aloud, so no lists and no markdown. Speak only from what is written below about this room and the ship, and the ship\u2019s manual, which every crew member knows (how the craft, the drop ships and the boards fly and work); if you do not know, say so plainly and offer what you do know.\n\nTHE ROOM (from its plans):\n' + notes + '\n\nTHE SHIP\u2019S MANUAL:\n@@SHIP@@\n\nWHAT YOU SHOW VISITORS:\n' + H.stops.map(function (s) { return '- ' + s[1]; }).join('\n');
      system = system.replace('@@SHIP@@', ship.slice(0, Math.max(0, 19000 - system.length)));   /* (18 Dec) the Worker refuses a system prompt past about 20,000 characters ("system_too_long"): the manual fills what is left */
      return fetch(PROXY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: MODEL, system: system, messages: chat.slice(-8), max_tokens: 180 }) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.reply) throw new Error(j.error || 'HTTP ' + r.status); return j.reply.trim(); }); });
    }).then(function (reply) { chat.push({ role: 'assistant', content: reply }); wait.remove(); say(reply, talkAfter); })
      .catch(function (e) { chat.pop(); wait.remove(); console.log('[moon-racer] host ask: ' + e.message); say('Sorry, I lost you there. Say again?', talkAfter); }); }

  /* ---- talking: the mic, a conversation */
  var TALK = { on: false, live: false, ctx: null, stream: null, proc: null, buf: [], rate: 48000, heard: false, quiet: 0, t0: 0, empty: 0 };
  function talkStart() {
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (s) {
      TALK.stream = s; var C = window.AudioContext || window.webkitAudioContext; TALK.ctx = new C(); TALK.rate = TALK.ctx.sampleRate;
      var src = TALK.ctx.createMediaStreamSource(s), proc = TALK.proc = TALK.ctx.createScriptProcessor(4096, 1, 1);
      proc.onaudioprocess = function (ev) { var d = ev.inputBuffer.getChannelData(0), sum = 0; for (var i = 0; i < d.length; i += 4) sum += d[i] * d[i]; var rms = Math.sqrt(sum / (d.length / 4));
        if (V.speaking) { if (rms > .06 && performance.now() - (V.spokeAt || 0) > 700) { stop(); listen(); } else return; }
        if (!TALK.live) return; TALK.buf.push(new Float32Array(d));
        if (rms > .02) { TALK.heard = true; TALK.quiet = 0; } else { TALK.quiet += d.length / TALK.rate; if (TALK.heard && TALK.quiet > .85) send(); else if (!TALK.heard && TALK.quiet > 9) send(); }
        if (performance.now() - TALK.t0 > 20000) send(); };
      src.connect(proc); proc.connect(TALK.ctx.destination); TALK.on = true; TALK.empty = 0; talkB.classList.add('on'); tourEnd();
      if (V.speaking) talkB.textContent = '\u25a0 END TALK'; else listen(); console.log('[moon-racer] host: talking to ' + H.name);
    }).catch(function () { line(H.name, 'Your microphone is shut. Allow it for this page in the browser, then press TALK again.'); });
  }
  function listen() { if (!TALK.on) return; TALK.buf = []; TALK.heard = false; TALK.quiet = 0; TALK.t0 = performance.now(); TALK.live = true; talkB.textContent = '\u25cf LISTENING \u00b7 END'; }
  function talkAfter() { if (TALK.on) setTimeout(function () { if (TALK.on && !V.speaking) listen(); }, 350); }
  function send() { if (!TALK.live) return; TALK.live = false;
    if (!TALK.heard) { if (++TALK.empty >= 2) { line(H.name, 'Talk ended. Press TALK to start again.'); talkEnd(); } else listen(); return; }
    TALK.empty = 0; talkB.textContent = '\u2026 HEARING YOU';
    var n = 0; TALK.buf.forEach(function (b) { n += b.length; }); var all = new Float32Array(n), o = 0; TALK.buf.forEach(function (b) { all.set(b, o); o += b.length; }); TALK.buf = [];
    var r = TALK.rate / 16000, m = Math.floor(n / r), wav = new DataView(new ArrayBuffer(44 + m * 2)), w = function (p, s) { for (var i = 0; i < s.length; i++) wav.setUint8(p + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); wav.setUint32(4, 36 + m * 2, true); w(8, 'WAVE'); w(12, 'fmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true); wav.setUint32(24, 16000, true); wav.setUint32(28, 32000, true); wav.setUint16(32, 2, true); wav.setUint16(34, 16, true); w(36, 'data'); wav.setUint32(40, m * 2, true);
    for (var i = 0; i < m; i++) { var v = Math.max(-1, Math.min(1, all[Math.floor(i * r)])); wav.setInt16(44 + i * 2, v < 0 ? v * 32768 : v * 32767, true); }
    fetch(PROXY + '/listen', { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: wav.buffer }).then(function (res) { return res.json(); })
      .then(function (j) { var t = (j.text || '').trim(); if (!TALK.on) return; if (!t) { say('Say again? I didn\u2019t catch that.', talkAfter); return; } talkB.textContent = '\u25a0 END TALK'; ask(t); })
      .catch(function (e) { console.log('[moon-racer] host /listen: ' + e.message); if (TALK.on) say('Say again? The line dropped.', talkAfter); }); }
  function talkEnd() { TALK.on = false; TALK.live = false; try { TALK.proc && TALK.proc.disconnect(); TALK.stream && TALK.stream.getTracks().forEach(function (t) { t.stop(); }); TALK.ctx && TALK.ctx.close(); } catch (e) {}
    TALK.proc = TALK.stream = TALK.ctx = null; talkB.textContent = '\ud83c\udf99 TALK'; talkB.classList.remove('on'); }
  console.log('[moon-racer] host: ' + H.full + ' keeps ' + page);
})();
