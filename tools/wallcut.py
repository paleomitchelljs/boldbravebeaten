# City wall pieces from a PixelLab cliff set of a wall (docs/world/ART-REVISION.md W): the set is a wall seen from above,
# a flagged walk with battlements along its edges over a tall face, drawn on grass. A town's wall is one square thick with
# a face two squares high, so each piece is put together row by row from the set's tiles: the north edge, walk, the south
# edge, then the face, its courses repeated to the height (at the two rows most alike).
# tools/buildings.py calls piece(); on its own, a preview:   python3 tools/wallcut.py SHEET.png PREVIEW.png
#   wall_h_m, _s (an arrow slit), _l, _r     a run's middle and its two ends, 64x192: the walk over the face
#   wall_h_lc, _rc    its end where a north-south wall goes on down from it; _lb, _rb: where one comes down into it
#   wall_h_t, _u      the same in the middle of a run: a north-south wall goes on down, or comes from above
#   wall_v_m, _n      a north-south run, 64x64, the walk only; _n its north end
#   wall_gN           an arch over a gate N squares wide: walk and parapet over an open passage
#   wall_tower        a gate tower, two squares wide and a storey taller than the wall
#   pyr_*             a stepped pyramid's tier, a square each: _n _w _e _nw _ne a coping along its edge (the paving shows inside),
#                     _s _sw _se the coping over a face one square high, _stl _str the two halves of a stair up it
# A dark stone may be lit: Set(sheet, gain), a kit's `wallgain` in assets/world/cities.yaml (preview: a third argument).
import sys
from PIL import Image
C = 64
T = {'NW': (3, 2), 'N': (1, 4), 'NE': (2, 4), 'W': (3, 4), 'fill': (0, 6), 'E': (1, 1), 'SW': (2, 0), 'S': (3, 0), 'SE': (1, 2),
     'FW': (2, 1), 'F': (3, 1), 'FE': (1, 3), 'iNE': (0, 4), 'iNW': (3, 6), 'iSE': (1, 6), 'iSW': (0, 0), 'iFE': (1, 7), 'iFW': (2, 7)}
green = lambda p: p[1] > p[0] + 3 and p[1] > p[2] + 32      # the grass a set is drawn on, its shaded edge too; never green stone
class Set:
    def __init__(s, path, gain=1):
        im = Image.open(path).convert('RGBA')
        if gain != 1:                                 # the grass round it stays grass
            q = im.load()
            for y in range(im.height):
                for x in range(im.width):
                    if not green(q[x, y]): q[x, y] = tuple(min(255, int(v * gain + 6 * (gain - 1) * 4)) for v in q[x, y][:3]) + (255,)
        s.t = {k: im.crop((c * C, r * C, c * C + C, r * C + C)).load() for k, (c, r) in T.items()}
        col = lambda k, x, a=0, b=C: sum(green(s.t[k][x, y]) for y in range(a, b)) * 2 > b - a
        row = lambda k, y: sum(green(s.t[k][x, y]) for x in range(C)) * 2 > C
        
        for x in range(57, C):                        # a battlement drawn twice at the north edge's tile end
            for y in range(C): s.t['N'][x, y] = s.t['N'][x - 48, y]
        s.x0 = next(x for x in range(C) if not col('W', x)); s.x1 = next(x for x in range(C - 1, -1, -1) if not col('E', x)) + 1
        s.y0 = next(y for y in range(C) if not row('N', y)); s.y1 = next(y for y in range(C - 1, -1, -1) if not row('F', y)) + 1
        lum = lambda p: p[0] + p[1] + p[2]
        s.face = [[lum(s.t['S'][x, y]) for x in range(C)] for y in range(C)] + [[lum(s.t['F'][x, y]) for x in range(C)] for y in range(s.y1)]
        mean = [sum(r) / C for r in s.face]          # where the walk's light stone ends and the face begins
        # The right-hand tiles may sit a pixel or two off the middle's courses: how far, by the best match along the join.
        def off(k, mid, edge, band=range(8, 56)):
            f = lambda d: sum(abs(lum(s.t[k][edge, y + d]) - lum(s.t[mid][x, y])) for y in band for x in range(0, C, 5)); return min(range(-5, 6), key=lambda d: (f(d), abs(d)))
        s.dy = {'SE': off('SE', 'S', s.x1 - 18), 'FE': off('FE', 'F', s.x1 - 18, range(8, s.y1 - 6)), 'SW': off('SW', 'S', s.x0 + 18), 'FW': off('FW', 'F', s.x0 + 18, range(8, s.y1 - 6))}
        s.green = green
        # (a walk as bright as its face has no such line: the parapet stands at the same height in every set)
        s.lip = next((y for y in range(C) if all(mean[k] < (mean[2] + mean[C + 20]) / 2 for k in range(y, y + 8))), 22)
        if s.lip > 26: s.lip = 22
    def rows(s, top, face):
        """Row sources, top to bottom: `top` rows of walk and battlements, `face` of wall under them."""
        n = C - s.y0; walk = top - n - s.lip
        out = [('N', s.y0 + i) for i in range(n)]
        if walk < 0: out = out[:walk]
        out += [('mid', i % C) for i in range(max(0, walk))] + [('S', y) for y in range(s.lip)]
        F = list(range(s.lip, C + s.y1)); add = face - len(F)
        diff = lambda a, b: sum(abs(p - q) for p, q in zip(s.face[a], s.face[b]))
        while add > 0:                    # repeat rows [y, y+L) once: seam between y+L-1 and y
            best = min(((diff(y, y + L) + diff(y + 1, y + L + 1), y, L) for L in range(min(add, 14) if add < 28 else 28, min(add, 48) + 1) for y in range(s.lip + 14, C + s.y1 - 18 - L)), default=None)
            if not best: break
            _, y, L = best; i = F.index(y); F = F[:i + L] + F[i:i + L] + F[i + L:]; add -= L
        out += [('S', y) if y < C else ('F', y - C) for y in F]
        return out[:top + face]
    KIND = {'m': dict(N='N', mid='fill', S='S', F='F'), 'l': dict(N='NW', mid='W', S='SW', F='FW'), 'r': dict(N='NE', mid='E', S='SE', F='FE'),
            'W': dict(N='NW', mid='W', S='W', F='W'), 'E': dict(N='NE', mid='E', S='E', F='E'),          # the wall runs on down
            'lb': dict(N='W', mid='W', S='SW', F='FW'), 'rb': dict(N='E', mid='E', S='SE', F='FE')}      # and comes from above
    def cols(s, kind, w=C):
        """Column sources for a piece: (tile table, tile column)."""
        K = s.KIND; M = [(K['m'], x % C) for x in range(w)]; e = 16
        L = lambda k, n: [(K[k], s.x0 + i) for i in range(n)]; R = lambda k, n: [(K[k], s.x1 - n + i) for i in range(n)]
        if kind == 'm': return M
        if kind == 'l': return L('l', e) + M[e:]
        if kind == 'r': return M[:-e] + R('r', e)
        if kind == 'lr': return L('l', e) + M[e:-e] + R('r', e)
        h = w // 2
        if kind == 'v': return L('W', h) + R('E', h)
        if kind == 't': return [(dict(N='N', mid='fill', S='iSW', F='iFW'), s.x0 + i) for i in range(h)] + [(dict(N='N', mid='fill', S='iSE', F='iFE'), s.x1 - h + i) for i in range(h)]
        if kind == 'u': return [(dict(N='iNW', mid='fill', S='S', F='F'), s.x0 + i) for i in range(h)] + [(dict(N='iNE', mid='fill', S='S', F='F'), s.x1 - h + i) for i in range(h)]
        side = {'lc': (L('W', h), dict(N='N', mid='fill', S='iSE', F='iFE'), 1), 'rc': (R('E', h), dict(N='N', mid='fill', S='iSW', F='iFW'), 0),
                'lb': (L('lb', h), dict(N='iNE', mid='fill', S='S', F='F'), 1), 'rb': (R('rb', h), dict(N='iNW', mid='fill', S='S', F='F'), 0)}[kind]
        own, tab, left = side
        if kind in ('lc', 'lb'):
            inner = [(tab, s.x1 - h + i) for i in range(h)]; return own + inner
        return [(tab, s.x0 + i) for i in range(h)] + own
    def draw(s, cols, rows):
        im = Image.new('RGBA', (len(cols), len(rows))); p = im.load()
        for y, (band, ty) in enumerate(rows):
            for x, (tab, tx) in enumerate(cols):
                k = tab[band]; run = k in ('W', 'E', 'iFE', 'iFW')       # an edge that runs down: in step with the piece below
                q = s.t[k][tx, y % C if run else max(0, min(C - 1, ty + s.dy.get(k, 0)))]
                p[x, y] = (0, 0, 0, 0) if band == 'N' and s.green(q) else q[:3] + (255,)
        return im
    def piece(s, which):
        """(picture, squares it stands above its bottom row's top: rows covered)"""
        if which.startswith('pyr_'): return s.tier(which[4:])
        if which.startswith('wall_v'):
            rows = [('mid', y) for y in range(C)] if which != 'wall_v_n' else [('N', s.y0 + i) for i in range(C - s.y0)] + [('mid', y) for y in range(C - s.y0, C)]
            return s.draw(s.cols('v'), rows)
        if which == 'wall_tower': im = s.draw(s.cols('lr', 128), s.rows(112, 208)); slit(im, 64, 150); slit(im, 64, 220); return im
        if which.startswith('wall_g'):
            w = int(which[6:]) * C; im = s.draw(s.cols('m', w), s.rows(C, 128)); return arch(im, 100)
        k = which[7:]; im = s.draw(s.cols('m' if k in 'ms' else k), s.rows(C, 128))
        if k == 's': slit(im, 32, 106)
        return im
    def tier(s, k, B=18):
        im = Image.new('RGBA', (C, C)); p = im.load(); dark = (26, 30, 28, 255)
        fill = lambda x, y, g=1: tuple(max(0, min(255, int(v * g))) for v in s.t['fill'][x % C, y % C][:3]) + (255,)
        if k in ('stl', 'str'):                          # five steps between two low side walls
            for y in range(C):
                n = y * 5 / C; f = n - int(n)
                for x in range(C):
                    side = x if k == 'stl' else C - 1 - x
                    p[x, y] = (dark if side in (0, 1, 11) else fill(x, y, 1.02 if side < 11 else 1.0 - .03 * int(n) if f < .58 else .52 if f < .9 else .3))
            return im
        for y in range(C):
            for x in range(C):
                left, right = x if 'w' in k else 99, C - 1 - x if 'e' in k else 99; top = y if k[0] in 'ns' else 99; d = min(left, right, top)
                if k[0] == 's' and y >= B:                # the face, its courses under the coping's shadow
                    e = min(left, right); q = s.t['F'][x, 6 + (y - B) % (s.y1 - 10)][:3]; g = .55 if y < B + 4 else .8 if y < B + 8 else 1
                    p[x, y] = dark if e < 2 or y == B or y == C - 1 else tuple(int(v * g) for v in q) + (255,)
                elif d < B:                               # the coping: long stones, a joint every half square
                    along = x if d == top else y
                    p[x, y] = dark if min(left, right, top if k[0] == 'n' else 99) < 2 else fill(x, y, .62) if d == (0 if k[0] == 's' and d == top else B - 1) or along % 32 == 0 else fill(x, y, 1.12 if d < 5 else 1.0)
        return im
    def keep(s, w, face, door):
        """A keep of the wall's stone, w squares wide: its battlements over a face of three storeys, two turrets, `door` in the middle."""
        im = Image.new('RGBA', (w * C, 196 + face)); im.alpha_composite(s.draw(s.cols('lr', w * C), s.rows(164, face)), (0, 32))
        t = s.draw(s.cols('lr', 2 * C), s.rows(96, face + 100))
        for x in (0, (w - 2) * C): im.alpha_composite(t, (x, 0)); [slit(im, x + C, 96 + k) for k in (50, 130, 210)]
        cx = w * C // 2
        for x in (cx - 72, cx + 72) if w > 6 else (): slit(im, x, 196 + 40)
        im.alpha_composite(door, (cx - door.width // 2, im.height - door.height)); return im
def slit(im, cx, y):
    p = im.load()
    for dy in range(26):
        for dx in range(-4, 5):
            a = abs(dx)
            if a <= 1: p[cx + dx, y + dy] = (14, 13, 16, 255)
            elif a <= 3: c = p[cx + dx, y + dy]; k = 1.3 if dx > 0 else .62; p[cx + dx, y + dy] = tuple(min(255, int(v * k)) for v in c[:3]) + (255,)
def arch(im, h):
    """Opens a passage h px high through the face, its head a flat arch, cut stones round it."""
    p = im.load(); W, H = im.size; r = 44; jamb = 0
    inside = lambda x, y, g=0: (lambda yy, xx: yy >= -g and (yy >= r or ((max(0, r - min(xx, W - 1 - xx))) ** 2 + (r - yy) ** 2) <= (r + g) ** 2))(y - (H - h), x)
    for y in range(H - h - 12, H):
        for x in range(W):
            if inside(x, y): p[x, y] = (0, 0, 0, 0)
            elif inside(x, y, 11):                       # the ring of cut stones
                c = p[x, y]; e = not inside(x, y, 9) or inside(x, y, 2); k = .55 if e else 1.35
                if (x // 13) % 2 and x % 13 == 0: k = .55
                p[x, y] = tuple(min(255, int(v * k)) for v in c[:3]) + (255,)
    return im
if __name__ == '__main__':
    s = Set(sys.argv[1], float(sys.argv[3]) if len(sys.argv) > 3 else 1); print('edges', s.x0, s.x1, s.y0, s.y1, 'lip', s.lip, s.dy)
    o = Image.new('RGBA', (14 * C, 10 * C), (112, 128, 70, 255)); put = lambda k, x, y: o.alpha_composite(s.piece(k), (x * C, y * C))
    for x in range(14): put('wall_h_' + ('lc' if x == 0 else 'rc' if x == 13 else 's' if x % 4 == 2 else 'm'), x, 0)
    for y in range(3, 7): put('wall_v_m', 0, y); put('wall_v_m', 13, y)
    for x in range(14):
        if 5 <= x <= 8: continue
        put('wall_h_' + ('lb' if x == 0 else 'rb' if x == 13 else 'r' if x == 4 else 'l' if x == 9 else 's' if x % 4 == 2 else 'm'), x, 7)
    put('wall_g4', 5, 7); t = s.piece('wall_tower'); o.alpha_composite(t, (3 * C, 10 * C - t.height)); o.alpha_composite(t, (9 * C, 10 * C - t.height))
    o.resize((o.width * 2, o.height * 2), 0).save(sys.argv[2])
