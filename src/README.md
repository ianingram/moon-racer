# moon-racer/src — the sources the pages are built from

**cape.html is built, not hand-edited.** Change the modules here, then rebuild:

    python3 src/assemble.py        # writes cape.html at the repo root

- `hells-template.html` — the Hells Canyon page as it stood when the Cape Ring was made from it (the build's base; kept apart so changes to the live hells-canyon.html never leak into the Cape).
- `assemble.py` — cuts the template and splices in the modules below, in order, then applies the race's hooks (craft drive, flames, vapour, sound, the bay).
- `js/` — the modules:
  - `craft5.js` — the fleet's five craft (king, queen, rook, bishop, knight): bodies, fins, doors, belly, control surfaces, swing wings, the engine flame (`thrust(g, k, t)`), and `stageCraft` for the race.
  - `vapour.js` — tip trails, the Mach cone, sonic booms, wing sweep by Mach.
  - `sound.js` — all the sound, made in the browser (engine, air, booms, thrusters, launch); N mutes.
  - `bay-snippet.html` — every stage starts from the hangar bay (redirect to `hangar.html?mission=<page>`, fade in on `?bay=1`).
  - the rest — the Cape course, gates, ground, sky, landmarks, rivals, theatre, presets.
- `joinsky.py` — joins storyboard takes into one panoramic sky band.

**hangar.html is standalone:** it carries its own copy of `craft5.js` (everything before `function stageCraft`, without the import line) and of `sound.js`. After changing either module, paste the new copy into hangar.html between its section banners ('/* ==== the Moon Racer fleet' … '/* ==== the sound' … '/* ==== the hangar */').

globe.html and hells-canyon.html carry `bay-snippet.html` inline, just after `<meta charset>`.
