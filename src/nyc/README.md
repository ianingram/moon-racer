# Times Square's city (15 Dec 2026)

`grounds/nyc/city.json` is built in the sandbox from New York City's 3-D Building Model
(NYC Office of Technology and Innovation, LoD2 CityGML, 2014 aerial survey:
https://data.cityofnewyork.us/d/tnru-abg2 — the CityGML zip, read by range requests, delivery areas 10, 12, 13 and 19).

1. `city-parse.py 12 10 13 19` keeps every building between 40.683 N and 40.787 N, 74.032 W and 73.935 W (and Liberty
   and Ellis Islands, from 74.052 W): its roofs (each a polygon at its height) and its ground, in metres east and north of
   the court (40.758902 N, 73.985101 W).
2. `city-columns.py` cuts them into columns: a tower within 2.5 km of the race keeps up to ten of its roofs, each a column
   from the ground to that roof; everything else is one block at the height most of its roof stands. Buildings under
   10 m are left to the satellite picture; the lower buildings are kept only within 900 m of the race or 350 m of the
   drop ship's run up the Hudson. Output: `{ skins, origin, p: [[skin, height, e0, n0, e1, n1, …], …] }`.

The facade skins (`grounds/nyc/fac/`) and the billboard art (`grounds/nyc/ads/`) are Hoop Dreams' (hoopdreams1 repo,
public/booth/tsq/): Gemini photographs of Midtown walls, and invented products and shows.
