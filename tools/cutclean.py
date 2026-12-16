# A cut sheet's ragged edge after rimstrip.py (the user, 2026-12-15: dark specks and black dashes along a cliff's lip):
# per 64 px tile, the alpha smoothed by a 3x3 majority (--passes times), transparent pockets of at most --hole px (not
# touching the tile's edge, the lower ground running on into the next square, unless --edges) filled
# and opaque specks of at most --speck px cleared. A filled pixel takes the uncut sheet's pixel there (CUT.png without
# -cut, the art as drawn), else the mean of its opaque neighbours. Sheets changed in place; --dry reports only.
#   python3 tools/cutclean.py CUT.png ... [--passes=2] [--hole=200] [--speck=12] [--edges] [--dry]
#   Done: plain/chalk2-cut.png --edges, plain/redcliff-cut.png (2026-12-15).
import sys
from PIL import Image
o = {a.split('=')[0]: a.split('=', 1)[1] for a in sys.argv if a.startswith('--') and '=' in a}
passes, hole, speck = int(o.get('--passes', 2)), int(o.get('--hole', 200)), int(o.get('--speck', 12))
N8 = [(-1, -1), (0, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (0, 1), (1, 1)]


def comps(m, val, T):
    seen, out = set(), []
    for y in range(T):
        for x in range(T):
            if m[y][x] != val or (x, y) in seen: continue
            st, c = [(x, y)], []
            seen.add((x, y))
            while st:
                p = st.pop(); c.append(p)
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q = (p[0] + dx, p[1] + dy)
                    if 0 <= q[0] < T and 0 <= q[1] < T and q not in seen and m[q[1]][q[0]] == val: seen.add(q); st.append(q)
            out.append(c)
    return out


for f in [a for a in sys.argv[1:] if not a.startswith('--')]:
    im = Image.open(f).convert('RGBA'); W, H = im.size; T = 64; px = im.load()
    try: full = Image.open(f.replace('-cut.png', '.png')).convert('RGBA').load() if f.endswith('-cut.png') else None
    except FileNotFoundError: full = None
    filled = cleared = 0
    for ty in range(0, H, T):
        for tx in range(0, W, T):
            m = [[px[tx + x, ty + y][3] > 0 for x in range(T)] for y in range(T)]
            if all(all(r) for r in m) or not any(any(r) for r in m): continue
            for _ in range(passes):
                n = [r[:] for r in m]
                for y in range(T):
                    for x in range(T):
                        k = sum(m[y + dy][x + dx] for dx, dy in N8 if 0 <= x + dx < T and 0 <= y + dy < T)
                        tot = sum(1 for dx, dy in N8 if 0 <= x + dx < T and 0 <= y + dy < T)
                        if m[y][x] and k <= tot // 4: n[y][x] = False
                        elif not m[y][x] and k >= tot - tot // 4: n[y][x] = True
                m = n
            for c in comps(m, False, T):
                if len(c) <= hole and ('--edges' in sys.argv or not any(x in (0, T - 1) or y in (0, T - 1) for x, y in c)):
                    for x, y in c: m[y][x] = True
            for c in comps(m, True, T):
                if len(c) <= speck:
                    for x, y in c: m[y][x] = False
            # Apply: clear what went transparent; fill what went opaque from opaque neighbours (outside in).
            todo = []
            for y in range(T):
                for x in range(T):
                    a = px[tx + x, ty + y][3] > 0
                    if a and not m[y][x]: px[tx + x, ty + y] = (0, 0, 0, 0); cleared += 1
                    elif not a and m[y][x]:
                        if full and full[tx + x, ty + y][3]: px[tx + x, ty + y] = full[tx + x, ty + y]; filled += 1
                        else: todo.append((x, y))
            while todo:
                left = []
                for x, y in todo:
                    nb = [px[tx + x + dx, ty + y + dy] for dx, dy in N8 if 0 <= x + dx < T and 0 <= y + dy < T and px[tx + x + dx, ty + y + dy][3] > 0]
                    if len(nb) >= 2 or (nb and len(left) == len(todo)):
                        px[tx + x, ty + y] = tuple(sum(p[i] for p in nb) // len(nb) for i in range(3)) + (255,); filled += 1
                    else: left.append((x, y))
                if len(left) == len(todo): break
                todo = left
    print(f'{f}: {filled} filled, {cleared} cleared')
    if '--dry' not in sys.argv: im.save(f)
