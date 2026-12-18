# EQ dungeons (docs/world/EQ-DUNGEONS.md): build a place's map from an EQ layout trace.
#   ~/.venvs/worldsim/bin/python tools/eqmap.py assets/wip/eqdungeons/maps/<place>.py [--dry] [--preview=out.png]
# A spec (python) sets: PLACE (id), TRACE (tools/eqtrace.py args), optional EDIT(grid) (carve rooms, paint water),
# (or SIZE (w, h): all wall, for EDIT to cut), LETTERS {letter: (fx, fy)} (fractions of the map; each lands on the nearest plain floor square), START (a letter all
# floor must join). Ground the party can't stand on (deep water, lava) splits nothing: crossings are carved as
# bridges ('=' over water, ')' over lava). Unjoined pockets get a two-wide tunnel to the nearest joined floor.
# Writes the rows over the place's `map:` in data/places.yaml (legend, encounters untouched).
import os, re, subprocess, sys
from collections import deque
from PIL import Image
PY = os.path.expanduser('~/.venvs/worldsim/bin/python')
WALK = set('._;,=)/|∷⊡⊕⊟')

def trace(args):
    out = subprocess.run([PY, 'tools/eqtrace.py'] + args, capture_output=True, text=True, check=True).stdout
    return [list(r) for r in out.strip().split('\n')]

def comps(g, ok):
    H, W = len(g), len(g[0]); seen = {}; cs = []
    for y in range(H):
        for x in range(W):
            if (x, y) in seen or not ok(g[y][x]): continue
            q = deque([(x, y)]); seen[(x, y)] = len(cs); c = [(x, y)]
            while q:
                a, b = q.popleft()
                for u, v in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                    if 0 <= u < W and 0 <= v < H and (u, v) not in seen and ok(g[v][u]):
                        seen[(u, v)] = len(cs); c.append((u, v)); q.append((u, v))
            cs.append(c)
    return cs, seen

def carve(g, a, b):
    """Two-wide L tunnel from a to b; water becomes a bridge, lava a stone bridge, rock floor."""
    (x0, y0), (x1, y1) = a, b
    pts = [(x, y0) for x in range(min(x0, x1), max(x0, x1) + 1)] + [(x1, y) for y in range(min(y0, y1), max(y0, y1) + 1)]
    for x, y in pts:
        for dx, dy in ((0, 0), (1, 0), (0, 1)):
            u, v = x + dx, y + dy
            if 1 < v < len(g) - 2 and 1 < u < len(g[0]) - 2:
                c = g[v][u]
                g[v][u] = "=" if c == "~" else ')' if c == '$' else '.' if c in '# ' else c

def undiag(g):
    """Where two walkable squares meet only at a corner (the other two wall or deep water), fill the one with fewer
    walkable neighbours (tools/diagonals.js); join() mends any cut after."""
    H, W = len(g), len(g[0]); wk = lambda c: c not in '#~$ '
    for _ in range(6):
        n = 0
        for y in range(1, H - 2):
            for x in range(1, W - 2):
                a, b, c, d = g[y][x], g[y][x + 1], g[y + 1][x], g[y + 1][x + 1]
                for (p, q, r, t) in (((x, y), (x + 1, y + 1), (x + 1, y), (x, y + 1)), ((x + 1, y), (x, y + 1), (x, y), (x + 1, y + 1))):
                    if wk(g[p[1]][p[0]]) and wk(g[q[1]][q[0]]) and not wk(g[r[1]][r[0]]) and not wk(g[t[1]][t[0]]):
                        cnt = lambda u: sum(wk(g[u[1] + j][u[0] + i]) for i in (-1, 0, 1) for j in (-1, 0, 1) if 0 <= u[1] + j < H and 0 <= u[0] + i < W)
                        v = min((p, q), key=cnt)
                        if g[v[1]][v[0]] in '._∷,;⊕⊟': g[v[1]][v[0]] = '#'; n += 1
                        elif g[r[1]][r[0]] == '#': g[r[1]][r[0]] = '.'; n += 1
        if not n: return

def join(g, start):
    while True:
        cs, seen = comps(g, lambda c: c in WALK or c.isalpha() or c not in '#~$ ')
        home = seen[start]; rest = [c for i, c in enumerate(cs) if i != home]
        if not rest: return
        c = max(rest, key=len); hs = cs[home]
        best = min(((abs(a[0] - b[0]) + abs(a[1] - b[1]), a, b) for a in c[::3] for b in hs[::3]))
        carve(g, best[1], best[2])

def secret(g, k, tx, ty):
    """A secret door: a wall square beside one floor square, with a small alcove cut behind it."""
    H, W = len(g), len(g[0]); best = None
    for y in range(4, H - 4):
        for x in range(4, W - 4):
            if g[y][x] != '#': continue
            nb = [(dx, dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if g[y + dy][x + dx] in WALK]
            if len(nb) != 1: continue
            dx, dy = nb[0]; bx, by = x - dx, y - dy
            if all(g[by + j][bx + i] == '#' for i in (-1, 0, 1) for j in (-1, 0, 1)):
                d = abs(x - tx) + abs(y - ty)
                if not best or d < best[0]: best = (d, x, y, bx, by)
    _, x, y, bx, by = best
    g[y][x] = k; g[by][bx] = '.'
    return (x, y)

def place(g, letters, wet=(), dais=(), secrets=()):
    H, W = len(g), len(g[0]); used = set(); at = {}
    for k, fx, fy in [(k, *p) for k, v in letters.items() for p in (v if isinstance(v, list) else [v])]:
        tx, ty = (fx, fy) if fx > 1 or fy > 1 else (fx * W, fy * H)   # over 1: a square
        if k in secrets: at[k] = secret(g, k, tx, ty); continue
        cand = [(abs(x - tx) + abs(y - ty), x, y) for y in range(1, H - 1) for x in range(1, W - 1)
                if g[y][x] in ('_' if k in wet else '|' if k in dais else '.∷⊕⊟') and (x, y) not in used
                and sum(g[y + dy][x + dx] in WALK for dx in (-1, 0, 1) for dy in (-1, 0, 1)) >= 4]
        _, x, y = min(cand); g[y][x] = k; used |= {(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)}; at[k] = (x, y)
    return at

PROPKEYS = [chr(c) for c in range(0x24D0, 0x24EA)] + [chr(c) for c in range(0x2460, 0x2474)]   # ⓐ-ⓩ, ①-⑳: generated props

def props(g, spec, at):
    """PROPS: [(sprite, label, n, where, radius, extra)]: n solid props on open floor within radius of where (a letter
    or (fx, fy)); each kind gets a reserved key; returns legend lines."""
    H, W = len(g), len(g[0]); lines = []; import random; rnd = random.Random(7)
    for i, (sprite, label, n, where, rad, extra) in enumerate(spec.get('PROPS', ())):
        k = PROPKEYS[i]
        cx, cy = at[where] if isinstance(where, str) else ((where[0], where[1]) if where[0] > 1 else (where[0] * W, where[1] * H))
        def cands(r, need):
            return [(x, y) for y in range(2, H - 2) for x in range(2, W - 2) if g[y][x] in '.∷⊕⊟,' and (x - cx) ** 2 + (y - cy) ** 2 <= r * r
                    and sum(g[y + dy][x + dx] in WALK for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy) >= need]
        cand = cands(rad, 8) or cands(rad, 6) or cands(rad * 2, 6)
        rnd.shuffle(cand); put = 0
        for x, y in cand:
            if put >= n: break
            if any(g[y + dy][x + dx] in PROPKEYS for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2)): continue
            g[y][x] = k; put += 1
        if not put: continue
        ex = ''.join(f', {a}: {b}' for a, b in (extra or {}).items())
        lines.append(f'    {k}: {{kind: prop, sprite: {sprite}, label: "{label}"{ex}}}\n')
    return lines

def write_legend(pid, lines):
    p = 'data/places.yaml'; s = open(p).read()
    m = re.search(rf'^{pid}:\n(?:.*\n)*?  legend:\n((?:    .*\n)+)', s, re.M)
    keep = ''.join(l for l in m.group(1).splitlines(True) if l[4:5] not in PROPKEYS)
    s = s[:m.start(1)] + keep + ''.join(lines) + s[m.end(1):]; open(p, 'w').write(s)

def write(pid, rows):
    p = 'data/places.yaml'; s = open(p).read()
    m = re.search(rf'^{pid}:\n(?:.*\n)*?  map:\n((?:    - .*\n)+)', s, re.M)
    if not m: sys.exit(f'no map for {pid}')
    body = ''.join(f'    - "{r}"\n' for r in rows)
    s = s[:m.start(1)] + body + s[m.end(1):]; open(p, 'w').write(s)

if __name__ == '__main__':
    spec = {}; exec(open(sys.argv[1]).read(), spec)
    g = trace(spec['TRACE']) if spec.get('TRACE') else [['#'] * spec['SIZE'][0] for _ in range(spec['SIZE'][1])]
    for args, dx, dy in spec.get('TRACES', ()):     # more traces pasted in at (dx, dy) (their floor over this one)
        for y, r in enumerate(trace(args)):
            for x, c in enumerate(r):
                if c != '#' and 0 <= y + dy < len(g) and 0 <= x + dx < len(g[0]): g[y + dy][x + dx] = c
    if 'EDIT' in spec: spec['EDIT'](g)
    at = place(g, spec['LETTERS'], spec.get('WET', ()), spec.get('DAIS', ()), spec.get('SECRETS', ()))
    for _ in range(4): undiag(g); join(g, at[spec['START']])
    plines = props(g, spec, at)
    if spec.get('FORT'):                      # walls round worked floors (⊟) are masonry (@), the rest stay rock
        H, W = len(g), len(g[0])
        near = [(x, y) for y in range(H) for x in range(W) if g[y][x] == '#' and any(
            0 <= y + j < H and 0 <= x + i < W and g[y + j][x + i] == '⊟' for i in (-1, 0, 1) for j in (-1, 0, 1))]
        for x, y in near: g[y][x] = '@'
    rows = [''.join(r) for r in g]
    print(spec['PLACE'], f'{len(rows[0])} x {len(rows)}', at)
    pv = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--preview=')), None)
    if pv:
        col = {'#': (20, 20, 20), '.': (150, 140, 120), '~': (40, 90, 70), '_': (60, 120, 110), '$': (220, 60, 20),
               '=': (120, 90, 50), ')': (90, 80, 80), ';': (120, 110, 90)}
        im = Image.new('RGB', (len(rows[0]), len(rows)))
        for y, r in enumerate(rows):
            for x, k in enumerate(r): im.putpixel((x, y), col.get(k, (255, 230, 0)))
        im.resize((im.width * 6, im.height * 6), Image.NEAREST).save(pv)
    if '--dry' not in sys.argv:
        write(spec['PLACE'], rows); write_legend(spec['PLACE'], plines)
