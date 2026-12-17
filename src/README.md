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

## The ground and the structures under each site (cockpit.html)

- `site-ground.py` — the pictures (`sites/<id>/wide|near|close.jpg`, Sentinel-2 cloudless 2016 by EOX, CC BY 4.0). The close layer is made for sites with a full briefing **or** with structures in `models.json`.
- `site-height.py` — the ground's shape (`sites/<id>/near-h.png`, `close-h.png`, AWS Terrain Tiles). The cockpit builds the scanned ground from these.
- `sketchfab.mjs` — **the structures.** Run by `.github/workflows/sketchfab.yml` (it needs the `SKETCHFAB_TOKEN` repo secret): for each entry in `models.json` still to fetch, checks the licence (CC0, CC BY, CC BY-SA only — never NC or ND), downloads it, slims it (60,000 triangles, 1024 px pictures, meshopt), writes `models/<site>/<id>.glb`, fills in the entry's credit and size, and rewrites `models/CREDITS.md`. It runs by itself after every inbox delivery and when `models.json` changes; or Actions → sketchfab → Run workflow.
- To add a structure: a new entry in `models.json` (uid from its Sketchfab address, site, name, lat, lon, heading, span or scale, seat), delivered through the inbox. Placement (heading, span, lift) can be tuned afterwards without fetching again.

## Verona (17 Dec 2026)

- `verona-city.py` — Verona's buildings (`grounds/verona/city.json`) from OpenStreetMap, fetched by `.github/workflows/osm-fetch.yml` (Overpass, which the sandbox cannot reach; it tries three servers). Heights from OSM's height, else storeys, else three or four storeys. The Arena, the bridges and canopies are left out, to be built as themselves.
- `grounds/verona/fac/` — six painted skins of Verona's walls (Nano Banana, made seamless in the sandbox): ochre, rose, fresco, brick, stripes (the Romanesque tufo and brick), stone. A city in grounds/<id>.json may now set `shops: false` (no Midtown shopfronts), `roof` (a colour) and `ground.street` (the paving's colour).
