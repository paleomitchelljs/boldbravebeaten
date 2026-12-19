# The region plan's terrain type for each W1 cell (docs/world/region_plan.tex section 5) from the bible GIS cells
# (notes/bible/gis/out/cells.csv, local), for tools/worldgen.js `plan:`. Wet cells (lake, swamp) take the type the land
# round them would have: worldgen lays its own water.
#   ~/.venvs/worldsim/bin/python tools/w1plan.py [notes/bible/gis/out/cells.csv] [assets/world/w1-plan.csv]
# Types: EJ jungle canopy, JE jungle edge, KP Karana prairie, KD Karana dry, KG granite highland, FB bone field,
# RO Ro dunes, RC red canyon, DL dread steppe, DS dread snow, NK Nektulos pine, LS lavastorm.
import csv, math, sys
SRC = sys.argv[1] if len(sys.argv) > 1 else 'notes/bible/gis/out/cells.csv'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'assets/world/w1-plan.csv'
EXEOMO = (-76.25, -5.75)
HARD = ('granit', 'gneiss', 'quartz', 'schist', 'amphib', 'granul')

def kind(r):
    lon, lat = float(r['lon']), float(r['lat'])
    e = float(r['fic_elev_km']); rel = float(r['syn_relief_km'] or 0)
    T = float(r['syn_temp_c'] or 25); P = float(r['syn_precip_m_yr'] or 1)
    b = r['syn_biome']; lith = r['syn_surface_lith']
    if lat > 14.5 and lon > -70:                                   # the volcanic isle
        if r['syn_active_volcanic'] == '1': return 'LS'
        return 'EJ' if b == 'Jungle' else 'NK'
    d = math.hypot(lon - EXEOMO[0], lat - EXEOMO[1])
    if d < 2.3: return 'LS'
    if d < 3.1: return 'NK'
    if e >= 1.4 and -87 <= lon <= -75 and -21 <= lat <= -13.5: return 'DS'
    if e >= 1.45: return 'KG'
    if b == 'Desert': return 'RC' if (rel > 0.4 or 'sandstone' in lith) else 'RO'
    if 'sandstone' in lith: return 'RC'
    if e >= 0.95 and P < 1.0: return 'DL'
    if rel >= 0.7 and any(k in lith for k in HARD): return 'KG'
    if b == 'Temperate forest': return 'NK' if (e >= 0.75 or T < 21.5) else 'KP'
    if b == 'Jungle': return 'EJ' if P >= 1.6 else 'JE'
    if -15 <= lat <= 3 and lon <= -82 and P < 0.95 and (lon + 96.5) + (0.9 - P) * 6 > 0: return 'FB'
    if P < 0.42: return 'RO'
    if P < 0.9: return 'KD'
    return 'KP'

T = {}
for r in csv.DictReader(open(SRC)):
    lon, lat = float(r['lon']), float(r['lat'])
    if r['fic_land'] != '1' or not (-118 <= lon <= -54 and -30 <= lat <= 22): continue
    T[(lon, lat)] = kind(r)
# Specks out: a cell takes the commonest type of its eight neighbours when five or more share it (twice), so a view
# meets few types. LS and DS (the caldera, the summits) stay as drawn.
for _ in range(2):
    nxt = dict(T)
    for (lon, lat), t in T.items():
        if t in ('LS', 'DS'): continue
        n = {}
        for dx in (-0.5, 0, 0.5):
            for dy in (-0.5, 0, 0.5):
                u = T.get((lon + dx, lat + dy))
                if (dx or dy) and u: n[u] = n.get(u, 0) + 1
        if n:
            b = max(n, key=n.get)
            if n[b] >= 5 and b != t: nxt[(lon, lat)] = b
    T = nxt
rows = [(lon, lat, t) for (lon, lat), t in T.items()]
with open(OUT, 'w') as f:
    f.write('lon,lat,type\n')
    for lon, lat, t in rows: f.write(f'{lon},{lat},{t}\n')
print(len(rows), 'cells ->', OUT)
