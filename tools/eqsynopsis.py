# EQ zone synopses -> per-biome reference (palettes, distinctive textures, objects). docs/world/ART-IMPROVEMENT.md "E".
#   ~/.venvs/worldsim/bin/python tools/eqsynopsis.py            all biomes in BIOMES
#   ~/.venvs/worldsim/bin/python tools/eqsynopsis.py jungle     one
# Out: assets/wip/eqbiome/<biome>.json, <biome>-board.png. Source stays local (not in git): SRC.
import json, os, re, sys
from PIL import Image, ImageDraw
SRC = os.path.expanduser('~/Dropbox/Personal/eq/zones/synopses')
OUT = 'assets/wip/eqbiome/'
BIOMES = {
    'grassland': ['classic/northkarana', 'classic/southkarana', 'classic/eastkarana', 'classic/qey2hh1'],
    'jungle': ['kunark/trakanon', 'kunark/emeraldjungle'],
    'swamp': ['kunark/swampofnohope', 'classic/innothule'],
    'desert': ['classic/nro', 'classic/sro', 'classic/oasis', 'kunark/dreadlands'],
    'mountain': ['classic/rathemtn', 'classic/highpass'],
    'volcanic': ['classic/lavastorm'],
    # Zone redesign (the user, 2026-12-16): docs/world/ZONES.md
    'commons': ['classic/commons', 'classic/ecommons'],
    'gorge': ['classic/beholder'],
    'feerrott': ['classic/feerrott'],
    'burning': ['kunark/burningwood', 'classic/lavastorm'],
    'cold': ['classic/everfrost', 'velious/wakening', 'velious/cobaltscar'],
    'faydark': ['classic/gfaydark'],
    'steppe': ['kunark/dreadlands', 'kunark/fieldofbone'],
    'woods': ['kunark/warslikswood', 'kunark/firiona'],
    'jungle2': ['kunark/emeraldjungle', 'kunark/swampofnohope', 'classic/innothule'],
    # EQ dungeons (the user, 2026-12-17): docs/world/EQ-DUNGEONS.md
    'sol': ['classic/soldunga', 'classic/soldungb'],
    'guk': ['classic/guktop', 'classic/gukbottom'],
    'kaesora': ['kunark/kaesora'],
    'veksar': ['kunark/veksar'],
    'cazic': ['classic/cazicthule'],
    'mist': ['kunark/citymist'],
    'ice': ['classic/permafrost'],
}
SW = re.compile(r'\\swatch\{([0-9A-F]{6})\}')

def zone(path):
    n = os.path.basename(path); tex = open(f'{SRC}/{path}/{n}.tex').read()
    title = re.search(r'\\title\{\\textbf\{(.+?)\}', tex).group(1)
    whole = re.search(r'subsection\*\{Whole zone\}(.+?)\\end\{center\}', tex, re.S).group(1)
    shares = [int(s) for s in re.findall(r'(\d+)\\%', whole)]
    regions = []
    for m in re.finditer(r'main textures: ([^;]+); characteristic here: ([^}]+)\}[^\n]*?&(.+?)\\\\\[4pt\]', tex):
        regions.append({'main': [t.strip() for t in m.group(1).split(',')], 'own': m.group(2).strip(),
                        'palette': SW.findall(m.group(3))})
    tiles = lambda kind: [{'file': f'{SRC}/{path}/img/{f}', 'label': l.replace('\\%', '%').replace('\\_', '_')}
                          for f, l in re.findall(r'\\tile\{[^}]*\}\{[^}]*\}\{(' + kind + r'_\d+\.png)\}\{([^}]*)\}', tex)]
    return {'zone': n, 'title': title.replace("\\'", "'"), 'palette': SW.findall(whole), 'shares': shares,
            'regions': regions, 'textures': tiles('tex'), 'objects': tiles('obj')}

def board(biome, zones):
    rows = []
    for z in zones:
        r = [('pal', z['palette'])] + [('pal', g['palette']) for g in z['regions']]
        r += [('img', t['file']) for t in z['textures'][:10]] + [('img', o['file']) for o in z['objects'][:8]]
        rows.append((z['title'], r))
    W, H = 18 * 132 + 8, sum(150 for _ in rows) + 8
    im = Image.new('RGB', (W, H), (40, 40, 40)); d = ImageDraw.Draw(im); y = 4
    for title, r in rows:
        d.text((6, y), title, fill=(230, 230, 230)); x = 4; y0 = y + 14
        for kind, v in r[:18]:
            if kind == 'pal':
                for i, c in enumerate(v): d.rectangle((x, y0 + i * 21, x + 127, y0 + i * 21 + 19), fill='#' + c)
            elif os.path.getsize(v):
                t = Image.open(v).convert('RGBA'); t.thumbnail((128, 128))
                bg = Image.new('RGBA', t.size, (40, 40, 40, 255)); bg.alpha_composite(t); im.paste(bg.convert('RGB'), (x, y0))
            x += 132
        y += 150
    im.save(f'{OUT}{biome}-board.png')

for b in (sys.argv[1:] or BIOMES):
    zs = [zone(p) for p in BIOMES[b]]
    json.dump(zs, open(f'{OUT}{b}.json', 'w'), indent=1); board(b, zs)
    print(b, ', '.join(f"{z['title']}: {' '.join(z['palette'][:6])}" for z in zs))
