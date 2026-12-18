# EQ dungeons: writes the zone tilesets into data/tilesets.yaml between the "# EQ dungeons: generated" markers.
#   ~/.venvs/worldsim/bin/python assets/wip/eqdungeons/tilesets.py   (after build.py)
# Per zone: floor = its upper ground ('.'), the lower ground (water, earth, moss), shallows, the plank deck reused from
# the temple sewer, the wall with the generated cliff list; decor and wall faces from the zone's props; props by name.
import os, re
D = os.path.dirname(os.path.abspath(__file__))

def props(z):
    f = f'{D}/{z}-props.txt'
    if not os.path.exists(f): return {}
    out = {}
    for l in open(f):
        m = re.match(r'\s+(\w+): \[([\w.-]+), (\d+), (\d+), (\d+), (\d+)\]', l)
        if m: out[m[1]] = (m[2], *map(int, m.groups()[2:]))
    return out

def piece(p, n, extra=''):
    s, x, y, w, h = p[n]; return f'[{s}, {x}, {y}, {w}, {h}{extra}]'

def decor(p, names, density, clump=4):
    names = [n for n in names if n in p]
    if not names: return ''
    return f', decor: {{density: {density}, clump: {clump}, flip: true, pieces: [{", ".join(piece(p, n) for n in names)}]}}'

def faces(p, names, density=0.3):
    names = [n for n in names if n in p]
    if not names: return ''
    ps = ', '.join(piece(p, n, f', -{min(p[n][4], 64) - 8}') for n in names)
    return f'      faces: {{density: {density}, drop: 3, band: [-32, 56], pieces: [{ps}]}}\n'

Z = {
    'guk': dict(id='eq_guk', note='Drowned Ingouma 3-4 after Lower Guk: mossy flagstones, jade water channels, cobble walls.',
                floor='stone', lower='water', lcol='#1d4023', ucol='#434527', wcol='#2d1f08', shal='#2e4a2a',
                ldecor=['guk_lilypads'], udecor=['guk_bones', 'guk_slime', 'guk_mushrooms', 'guk_planks'],
                faces=['guk_f_glyph', 'guk_f_moss']),
    'vek': dict(id='eq_vek', note='Omomi lower town after Veksar: slimed grey-green slabs, black water, niche walls.',
                floor='stone', lower='water', lcol='#0c0f1f', ucol='#4c5645', wcol='#263128', shal='#1f3130',
                ldecor=[], udecor=['vek_slime'], faces=['vek_f_weed', 'vek_f_niche']),
    'kae': dict(id='eq_kae', note='Ngoumigami after Kaesora: earth cavern (∷), green marble rooms (.), layered rock walls.',
                floor='marble', lower='floor', lcol='#433c2b', ucol='#84866b', wcol='#343738', shal='#3a3b37',
                ldecor=['kae_rocks', 'kae_pages'], udecor=['kae_pages', 'kae_bookpile'], faces=['kae_f_banner', 'kae_f_niche']),
    'mist': dict(id='eq_mist', note='Shegambea after City of Mist: slate halls (.), moss courts (,), pale limestone walls.',
                 floor='slate', lower='grass', lcol='#274924', ucol='#676b4e', wcol='#a59c8a', shal='#3e5f33',
                 ldecor=['mist_mist'], udecor=[], faces=['mist_f_banner', 'mist_f_lamp']),
    'caz': dict(id='eq_caz', note='Lost temple sewers, maze, deep after Cazic-Thule: tan sandstone, teal cisterns, sandstone walls.',
                floor='stone', lower='water', lcol='#214640', ucol='#a0946a', wcol='#5f593a', shal='#30524f',
                ldecor=[], udecor=[], faces=['caz_f_mask1', 'caz_f_mask2', 'caz_f_rope'],
                extra={'shaft': '[../temple/sewer-props.png, 0, 0, 64, 64]', 'drain': '[../temple/sewer-props.png, 68, 0, 64, 64]',
                       'door': '[../temple/court-props.png, 0, 0, 64, 61]', 'well': '[../temple/court-props.png, 128, 0, 64, 61]', 'stair_up': '[../temple/ritual-props.png, 180, 0, 74, 117]'}),
    'ice': dict(id='eq_ice', note='Ice fortress after Permafrost: ice caves (.), giants\' stone floors (⊟), ice walls (#), stone walls (@).',
                floor='ice', lower='ice', lcol='#a5cfdb', ucol='#808e96', wcol='#cee9f0', shal='#96b9ca',
                ldecor=[], udecor=[], faces=['ice_f_banner', 'ice_f_icicles'], ice=True),
}

def iceblock(z, c):
    p = props(z); cliff = open(f'{D}/ice-cliff.txt').read(); fcliff = open(f'{D}/icefort-cliff.txt').read()
    s = f'# {c["note"]} Built by assets/wip/eqdungeons/ (README).\n{c["id"]}:\n  cell: 64\n  dir: art/worldtiles/eq/\n  floor: ice\n  terrains:\n'
    s += f'    ice: {{color: "{c["lcol"]}", tile: ice-low.png}}\n'
    s += f'    shallows: {{color: "{c["shal"]}", tile: ice-shallows.png}}\n'
    s += f'    pave-granite: {{color: "{c["ucol"]}", wang: ice-floor.png, over: ice}}\n'
    s += f'    dais: {{color: "{c["ucol"]}", tile: ice-up.png}}\n'
    s += f'    wall:\n      color: "{c["wcol"]}"\n      wang: ice-wall.png\n      over: ice\n      cliff:\n{cliff}' + faces(p, ['ice_f_icicles'])
    s += f'    fort:\n      color: "#6b7e8a"\n      wang: icefort-wall.png\n      over: pave-granite\n      cliff:\n{fcliff}' + faces(p, ['ice_f_banner', 'ice_f_icicles'])
    s += '  props:\n' + ''.join(f'    {n}: {piece(p, n)}\n' for n in p if '_f_' not in n)
    # the Giants' Hold: the same, its walls the giants' masonry
    h = s.replace(f'{c["id"]}:\n', f'{c["id"]}_hold:\n', 1).replace('wang: ice-wall.png', 'wang: icefort-wall.png').replace(faces(p, ['ice_f_icicles']), faces(p, ['ice_f_banner', 'ice_f_icicles']), 1)
    h = h[:h.index('    fort:')] + h[h.index('  props:'):]
    return s + '\n# The Giants\' Hold: eq_ice with masonry walls.\n' + h[h.index(f'{c["id"]}_hold:'):]

def block(z, c):
    if c.get('ice'): return iceblock(z, c)
    p = props(z); cliff = open(f'{D}/{z}-cliff.txt').read() if os.path.exists(f'{D}/{z}-cliff.txt') else ''
    low_tile = f', tile: {z}-low.png' if c['lower'] != 'water' else ''
    s = f'# {c["note"]} Built by assets/wip/eqdungeons/ (README).\n{c["id"]}:\n  cell: 64\n  dir: art/worldtiles/eq/\n  floor: {c["floor"]}\n  terrains:\n'
    s += f'    {c["lower"]}: {{color: "{c["lcol"]}"{low_tile}{decor(p, c["ldecor"], 0.12, 5)}}}\n'
    s += f'    shallows: {{color: "{c["shal"]}", tile: {z}-shallows.png}}\n'
    s += f'    {c["floor"]}: {{color: "{c["ucol"]}", wang: {z}-floor.png, over: {c["lower"]}{decor(p, c["udecor"], 0.14)}}}\n'
    s += f'    dais: {{color: "{c["ucol"]}", tile: {z}-up.png}}\n'
    if c['lower'] == 'water':
        s += '    bridge: {color: "#5c4a32", wang: ../temple/sewer-deck.png, over: water, apart: true}\n'
    s += f'    wall:\n      color: "{c["wcol"]}"\n      wang: {z}-wall.png\n      over: {c["floor"]}\n      cliff:\n{cliff}'
    s += faces(p, c['faces'])
    if p or c.get('extra'):
        s += '  props:\n' + ''.join(f'    {n}: {piece(p, n)}\n' for n in p if '_f_' not in n) + ''.join(f'    {k}: {v}\n' for k, v in c.get('extra', {}).items())
    return s

body = '\n'.join(block(z, c) for z, c in Z.items() if os.path.exists(f'art/worldtiles/eq/{z}-wall.png'))
y = 'data/tilesets.yaml'; t = open(y).read()
A, B = '# EQ dungeons: generated (assets/wip/eqdungeons/tilesets.py). Do not edit by hand.\n', '# EQ dungeons: end\n'
if A in t: t = t[:t.index(A)] + A + body + B + t[t.index(B) + len(B):]
else: t = t.rstrip('\n') + '\n\n' + A + body + B
open(y, 'w').write(t); print('ok', len(body))
