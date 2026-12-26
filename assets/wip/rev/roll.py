# Writes the roll-out's sets (docs/world/ART-REVISION.md) into sets.json: a wall set a town material, a picture a building type, by culture.
#   python3 assets/wip/rev/roll.py      then node tools/pxsets.js launch assets/wip/rev
import json, os
D = os.path.dirname(os.path.abspath(__file__)); S = json.load(open(D + '/sets.json')); sets = S['sets']
def wall(name, walk, face):
    sets['wall-' + name] = dict(args=dict(lower_description='olive green meadow grass', upper_description='broad flat walkway on top of a city wall, ' + walk + ', plain',
        transition_description=face + ', straight clean edges', mode='pro', tile_size=64, transition_size=1.0, view='high top-down'), est=25, lower='grass')
wall('saurian', 'worn pale grey-green flagstones', 'tall city wall of pale grey-green dressed stone, large smooth fitted blocks in level courses, a carved band of jade scales near the top, a sloped plinth of bigger stones at the foot, a row of square stepped battlements standing along the edge of the walkway')
wall('iitanii', 'worn pale honey limestone slabs', 'tall city wall, dark red brick in level courses below, two courses of pale honey limestone blocks above it, a sloped limestone plinth at the foot, a row of square limestone battlements standing along the edge of the walkway')
wall('edhavab', 'worn dark basalt slabs dusted with sand', 'tall ancient fortress wall of huge dark basalt blocks in level courses, patches of old pale plaster flaking off, a thin worn carved band near the top, a sloped plinth at the foot, a row of square blunt battlements standing along the edge of the walkway')
wall('froglok', 'worn dark blue-grey basalt slabs', 'tall castle wall of dark blue-black basalt blocks in level courses, a green verdigris copper band near the top, a sloped plinth at the foot, a row of square battlements with green copper caps standing along the edge of the walkway')
wall('emagrip', 'pale sandy terracotta pavers', 'tall clean city wall of whitewashed smooth stone, faint level courses, a thin terracotta string course near the top, a grey stone plinth at the foot, a row of square white battlements standing along the edge of the walkway')
wall('sarnak', 'worn ochre sandstone slabs', 'tall city wall of ochre sandstone blocks in level courses, a band of white lime plaster with carved glyphs near the top, a sloped plinth at the foot, a row of square stepped sandstone battlements standing along the edge of the walkway')
PRE = 'Pixel art building for a top-down RPG, straight front view seen slightly from above, front wall flat and square to the viewer, never at an angle, no side wall visible, building fills the whole picture edge to edge, transparent background, no ground, no path, no fence, no plants, no people, no lettering. Chunky oversized proportions: '
END = ' Light from the upper left. Muted natural colours, thin dark outline.'
HOUSE = ' In the middle of the ground floor ONE VERY WIDE low %s, the door as wide as a third of the house, standing on the bottom edge, closed, no steps, only bare wall each side of it.'
GRAND = ' In the middle of the ground floor ONE WIDE %s, a quarter as wide as the front, standing on the bottom edge, closed, no steps.'
SIZE = dict(s=(232, 280), m=(300, 288), l=(376, 340), x=(400, 380), t=(232, 380))
def b(name, size, what, door, town, grand=False, seed=7):
    w, h = SIZE[size]
    sets[name] = dict(tool='create_map_object', args=dict(description=PRE + what + '.' + (((GRAND if grand else HOUSE) % door) if door else '') + ' ' + town + END, width=w, height=h, view='high top-down', seed=seed,
        outline='selective outline', shading='detailed shading', detail='high detail'), est=4)
zh = 'Jungle river capital of a lizardfolk empire.'; tk = 'plank double door in a thick stone frame'
b('zh-house_a', 's', 'a one-storey house of fitted grey-green stone blocks with a thin jade-green band under the eaves, steep golden reed thatch gable roof facing the viewer with crossed ridge poles', tk, zh)
b('zh-house_b', 's', 'a one-storey house of pale lime-washed stone with a red-ochre painted base, a thick rounded reed thatch roof with its long side to the viewer', tk, zh)
b('zh-house_c', 'm', 'a wide one-storey house of grey-green stone with corner posts of dark timber, broad hipped reed thatch roof with a bound ridge, one small square lattice window near each end', tk, zh)
b('zh-house_d', 'm', 'a two-storey house, grey-green stone below, an upper storey of dark timber posts and woven reed panels with three small lattice windows, golden reed thatch roof with its long side to the viewer', tk, zh)
b('zh-house_e', 'm', 'a two-storey merchant house of dressed pale grey-green stone, a carved serpent band between the storeys, small square upper windows, dark green glazed tile roof with turned-up corners', tk, zh)
b('zh-shed', 'l', 'a long low storehouse, a base of grey-green stone, walls of woven reed matting between dark timber posts, broad reed thatch roof with its long side to the viewer', 'plank barn double door', zh)
b('zh-workshop', 'l', 'a great forge of soot-stained grey-green stone, dark green tile roof with two square stone smokestacks, a small barred window with orange light each side', 'plain vertical-plank double door in a stone frame', zh)
b('zh-inn', 'l', 'a grand two-storey inn, grey-green stone below, dark timber and cream plaster above with a long wooden balcony and warm lit lattice windows, golden reed thatch roof with small dormers', 'carved wooden double door with a hanging lantern each side', zh, True)
b('zh-hall', 'l', 'a broad two-storey civic hall of dressed grey-green stone, a carved serpent frieze, tall narrow windows, square corner pillars, long dark green glazed tile roof', 'bronze-bound double door in a carved stone frame', zh, True)
b('zh-palace', 'x', 'a huge stepped palace of dressed grey-green stone, two tiers, the upper one set back, carved jade serpent friezes, a gilded serpent head over the door, dark green glazed tile roofs with turned-up corners, thick square pillars', 'bronze-bound double door in a carved stone frame', zh, True)
b('zh-office', 'm', 'a tall two-storey office of dressed grey-green stone, a thin jade band between the storeys, a row of three narrow windows above, flat green tile roof with a carved stone parapet', 'panelled green double door in a stone frame', zh, True)
b('zh-temple', 'm', 'a square stone temple of grey-green blocks with sloping walls, a stepped stone roof comb with a carved open-mouthed serpent and flames, red and gold painted bands, a small brazier burning on each roof corner', 'bronze double door in a red-painted stone frame', zh, True)
el = 'An elven quarter in a jungle river city.'; ek = 'round-topped wooden double door in a carved timber frame'
b('el-house_a', 's', 'a slender one-storey elven house of cream lime plaster between curved pale timber posts, steep mossy green shingle gable roof facing the viewer with a small round window', ek, el)
b('el-house_b', 's', 'a small one-storey elven house of grey fieldstone and cream plaster, sweeping mossy shingle roof with its long side to the viewer, a leaf-carved ridge', ek, el)
b('el-house_c', 'm', 'a two-storey elven house of cream lime plaster and curved pale timber framing, an upper row of small arched windows with green shutters, steep mossy green shingle roof', ek, el)
b('el-hall', 'l', 'a long elven meeting house of cream lime plaster and carved curved pale timbers, tall arched windows, a high steep mossy green shingle roof with a central gable and a carved tree over the door', ek, el, True)
sz = 'Rich lagoon trading city of arcades and canals.'; sk = 'teal-painted wooden double door under a round stucco arch'
b('sz-house_a', 's', 'a two-storey narrow town house of ochre yellow stucco, two small arched shuttered windows upstairs, a pale stone band between the storeys, terracotta tile roof with its long side to the viewer', sk, sz)
b('sz-house_b', 's', 'a two-storey narrow town house of faded rose pink stucco, one arched window with a small iron balcony upstairs, a pale stone base, low terracotta tile roof', sk, sz)
b('sz-house_c', 'm', 'a two-storey town house of sea-green stucco with cream arches moulded round three upper windows with wooden shutters, cream corner strips, terracotta tile roof with its long side to the viewer', sk, sz)
b('sz-house_d', 'm', 'a two-storey town house of cream lime stucco, a covered loggia of small round arches along the upper floor, an ochre band, terracotta tile roof', sk, sz)
b('sz-house_e', 'l', 'a wide two-storey merchant house of ochre stucco with teal tile bands, five arched upper windows, a flat roof edge with a pale balustrade and a small terracotta-tiled lookout in the middle', sk, sz, True)
b('sz-shed', 'l', 'a long brick and stucco warehouse on a quay, faded ochre stucco flaking off brick, small high round windows, a hoist beam in a central gable, long terracotta tile roof', 'plank barn double door', sz)
b('sz-arcade', 'm', 'an open market arcade of cream stucco, four wide round arches on thick columns along the whole front with deep shade inside, an ochre and teal tile band above them, low terracotta tile roof with its long side to the viewer', '', sz)
b('sz-inn', 'l', 'a two-storey inn of rose stucco with a loggia of arches along the upper floor, warm lit arched windows, striped awnings, terracotta tile roof with a small bell turret', 'carved wooden double door under a round arch with a lantern each side', sz, True)
b('sz-hall', 'l', 'a broad two-storey market hall of cream and ochre stucco, tall arched windows, teal mosaic bands, a green copper dome in the middle of a terracotta roof', 'bronze double door under a big round arch', sz, True)
b('sz-office', 'm', 'a two-storey counting-house of cream stucco with ochre pilasters, a carved brass balance in a round frame over the door, arched upper windows, a small green copper dome on a flat roof with a balustrade', sk, sz, True)
b('sz-shrine', 'm', 'a small domed chapel of cream stucco, a green copper dome on a round drum, a niche with a masked stone bust each side of the door, teal and gold mosaic round the arch', 'wooden double door under a round arch', sz, True)
b('sz-palace', 'x', 'a huge old palace of weathered black basalt below and cream arcaded stucco above, a loggia of round arches, one great green copper dome between two smaller ones, carved lizard faces in the old stone', 'bronze double door in a carved basalt frame', sz, True)
ii = 'Ancient human city of brick and limestone.'; ik = 'plank double door in a thick timber frame'
b('ii-house_a', 's', 'a one-storey house of dark red brick with a pale limestone base, red clay tile gable roof facing the viewer, one small window in the gable', ik, ii)
b('ii-house_b', 's', 'a two-storey narrow house, dark red brick below, pale honey limestone above with two small square windows, low red clay tile roof with its long side to the viewer', ik, ii)
b('ii-house_c', 'm', 'a two-storey house, dark red brick below, cream plaster above with three small shuttered windows, a limestone band between, red clay tile roof with a brick chimney', ik, ii)
b('ii-house_d', 'm', 'a wide one-storey house of pale honey limestone blocks with red brick corners, broad red-brown clay tile hipped roof, one small window near each end', ik, ii)
b('ii-house_e', 'm', 'a two-storey merchant house of dressed pale limestone over a red brick ground floor, brick arches over three upper windows, red clay tile roof with a chimney at each end', ik, ii)
b('ii-shed', 'l', 'a long low storehouse of rough dark red brick with timber posts, small high barred windows, long faded red clay tile roof', 'plank barn double door', ii)
b('ii-dyeworks', 'l', 'a dye-works of stained red brick, long cloths of red, blue and saffron hung drying from poles under the eaves, a wide open loft, red clay tile roof with a steaming brick chimney', 'plank double door stained with dye', ii)
b('ii-smithy', 'm', 'a blacksmith workshop of soot-stained dark red brick, a small barred window with orange light each side, red clay tile roof, one broad square brick chimney with soot', 'plain vertical-plank double door', ii)
b('ii-inn', 'l', 'a two-storey inn, dark red brick below, timber-framed cream plaster above with a balcony and warm lit windows, red clay tile roof with two dormers and brick chimneys', 'plank double door with a lantern each side', ii, True)
b('ii-hall', 'l', 'a broad two-storey civic hall, red brick ground floor, pale honey limestone upper floor with five tall narrow windows, limestone corner blocks, a carved dragon shield over the door, long red clay tile roof', 'iron-bound double door under a round limestone arch', ii, True)
b('ii-chapel', 'm', 'a small brick chapel with a limestone front, a round window over the door, stepped gable, a small open bell-cote on top, red clay tile roof', 'wooden double door under a round limestone arch', ii, True)
b('ii-office', 'm', 'a tall two-storey office of pale honey limestone with red brick bands, three arched upper windows, a limestone cornice, low hipped red clay tile roof', 'panelled dark red double door in a limestone frame', ii, True)
ed = 'Steppe town of horse riders.'; dk = 'plank double door in a heavy timber frame hung with felt'
b('ed-house_a', 's', 'a round house, a low drum wall of rammed tan earth with faint level layers, a broad conical roof of grey felt weighted with ropes and patches of green turf, a smoke hole on top', dk, ed)
b('ed-house_b', 's', 'a round house, a low drum wall of rammed ochre earth painted with one dark red zigzag band, a domed green turf roof with a wooden smoke ring', dk, ed)
b('ed-house_c', 'm', 'a big round house of rammed tan earth, a wide conical roof of brown felt with coloured trim and rope lashings, a small round bottle-glass window each side', dk, ed)
b('ed-house_d', 'm', 'two joined round houses of rammed earth, one large and one small, domed turf roofs with grass on them, a wind-harp of coloured glass hung by the door', dk, ed)
b('ed-shed', 'l', 'a glass-maker kiln house, a long low wall of rammed earth, two round clay kilns glowing orange built into it, a broad roof of felt and timber with a clay smokestack', 'plank double door', ed)
b('ed-inn', 'l', 'a very large round inn of rammed tan earth, small windows of green and amber bottle glass lit warm, a huge conical roof of felt and turf with a smoking hole, a horsehair banner on top', dk, ed, True)
b('ed-hall', 'l', 'a long gathering hall of rammed earth with thick carved timber posts along the front, a long rounded turf roof, painted horses in a band under the eaves', dk, ed, True)
b('ed-office', 'm', 'a square two-storey house of old dark basalt blocks, pale plaster flaking off worn carved lizard faces, small deep windows, flat roof with a felt awning on poles', 'heavy plank double door in a basalt frame', ed, True)
b('ed-chapel', 'm', 'a small missionary chapel of rammed earth and basalt corner stones, a plain round window over the door, a turf gable roof with a little wooden bell frame', 'plank double door under a round arch', ed, True)
fr = 'Frog-folk city in a reed lake.'; fk = 'woven reed and plank double door in a thick bundled-reed frame'
b('fr-house_a', 's', 'a reed house standing on very short thick timber piles, walls of vertical golden reed bundles bound with rope, tall rounded golden reed thatch roof', fk, fr)
b('fr-house_b', 's', 'a reed house with a front of woven reed lattice under a great pointed arch of bundled golden reeds, rounded thatch, bound ribs', fk, fr)
b('fr-house_c', 'm', 'a wide reed house, walls of woven reed mats between green-stained timber posts, a broad low golden reed thatch roof with a rolled ridge, one small round window near each end', fk, fr)
b('fr-house_d', 'm', 'a two-storey reed house, thick bundled-reed ribs, a small railed balcony above, green copper bands, tall golden thatch roof', fk, fr)
b('fr-hut', 's', 'a poor little hut of grey old reeds and patched mats, crooked timber poles, a sagging thatch roof with a net thrown over it', 'reed-mat door curtain in a pole frame', fr)
b('fr-inn', 'l', 'a long two-storey reed inn, thick bundled-reed ribs, a balcony hung with nets and green glass lanterns, warm lit round windows, great golden thatch roof', fk + ' with a lantern each side', fr, True)
b('fr-hall', 'l', 'a great reed hall, a front of tall bundled-reed columns and fine reed lattice, green copper bands and frog masks, a high rounded golden thatch roof with a small green copper dome', fk, fr, True)
b('fr-throne', 'x', 'a royal reed palace, a towering vaulted front of giant bundled golden reed columns, tall lattice windows, carved copper frogs, green copper roofs with a great verdigris dome in the middle', 'copper-plated double door in a thick bundled-reed frame', fr, True)
b('fr-office', 'm', 'a tall square reed and timber office with green copper bands, rows of small round windows, a curved green copper roof', 'copper-bound plank double door', fr, True)
b('fr-shrine', 'm', 'a quiet shrine of dark timber and pale reeds, white water-lily carvings, blue glass lamps, a round green copper dome roof', 'dark wooden double door in a round copper frame', fr, True)
fb = 'Frog-folk castle city on a black island.'; bk = 'copper-plated green double door in a carved basalt frame'
b('fb-hall', 'x', 'a great castle hall of dark blue-black basalt blocks, a row of fourteen carved stone signs across the front, tall narrow windows, verdigris copper bands, a broad green copper roof with a high ribbed dome in the middle', bk, fb, True)
b('fb-office', 'm', 'a two-storey house of dark blue-black basalt blocks, copper window frames, a carved frog sign over the door, a low ribbed green copper roof', bk, fb, True)
b('fb-shrine', 'm', 'a hall of ancestors of dark blue-black basalt, two carved stone frog kings set in the wall, small blue lamps, a rounded green copper dome roof', bk, fb, True)
sa = 'Old desert gate-city of sandstone.'; ak = 'studded wooden double door in a carved sandstone frame'
b('sa-house_a', 's', 'a thick-walled one-storey house of ochre sandstone and white lime plaster, a low white dome on a flat roof with a plain parapet, one tiny window', ak, sa)
b('sa-house_b', 's', 'a thick-walled narrow two-storey house of white lime plaster over ochre sandstone, wooden beam ends sticking out under a flat parapet, two tiny upper windows', ak, sa)
b('sa-house_c', 'm', 'a thick-walled one-storey house of ochre sandstone, a carved glyph band in white plaster, two low white domes on a flat roof, a wooden wind-catcher', ak, sa)
b('sa-inn', 'l', 'a long two-storey guest hall of ochre sandstone, thick sloping walls, small deep warm-lit windows, a square wind-catcher tower, flat roof with stepped parapet and white domes', ak, sa, True)
b('sa-baths', 'l', 'a bath house of white lime plaster and ochre sandstone, five low white domes pierced with small star holes and wisps of steam, blue tile bands', ak, sa, True)
b('sa-hall', 'x', 'a massive public hall of ochre sandstone with sloping walls, tall panels of white lime plaster covered in carved glyphs, thick square pillars, a broad flat roof with stepped battlements and one great low white dome', ak, sa, True)
b('sa-office', 'm', 'a two-storey office of ochre sandstone, a white plaster panel of carved glyphs over the door, narrow windows, stepped parapet', ak, sa, True)
mo = 'Strict tidy colonial port on a dry coast.'; mk = 'dark green panelled double door in a pale stone frame'
b('mo-house_a', 's', 'a neat one-storey house of whitewashed stone, a flat roof with a plain white parapet and a terracotta coping, a small shuttered window high on each side', mk, mo)
b('mo-house_b', 's', 'a neat two-storey narrow house of whitewashed stone, two small green-shuttered windows above, low terracotta tile roof with its long side to the viewer', mk, mo)
b('mo-house_c', 'm', 'a two-storey whitewashed house, a colonnade of thin white columns along the upper balcony, green shutters, low terracotta tile roof', mk, mo)
b('mo-shanty_a', 's', 'a crooked shanty of grey driftwood planks and patched sailcloth, a leaning tin and plank roof held down with stones', 'crooked plank door in a driftwood frame', mo)
b('mo-shanty_b', 's', 'a poor shack built of ship timbers and an upturned rowing boat for a roof, tarred boards, a patched blanket on the wall', 'crooked plank door in a driftwood frame', mo)
b('mo-inn', 'm', 'a two-storey whitewashed inn with a colonnaded balcony, warm lit windows with green shutters, low terracotta tile roof with a white chimney at each end', mk + ' with a lantern each side', mo, True)
b('mo-hall', 'l', 'a long two-storey government hall of whitewashed stone, a regular row of tall windows, white pilasters, a plain triangular pediment in the middle, terracotta tile roof', mk, mo, True)
b('mo-barracks', 'l', 'a severe two-storey barracks of whitewashed stone with grey stone corners, small regular windows with bars, a flat roof with a plain white parapet and a flagpole', 'iron-bound plank double door in a grey stone frame', mo, True)
b('mo-palace', 'l', 'a governor palace of whitewashed stone, a tall front colonnade of white columns, a balcony over the door, green shutters, terracotta tile roof with a balustrade', mk, mo, True)
b('mo-chapel', 'l', 'a whitewashed chapel with a tall plain curved gable front, a round window, a small white bell arch on top, terracotta tile roof', 'heavy bronze double door under a round arch', mo, True)
b('mo-office', 'm', 'a two-storey office of whitewashed stone with grey corner stones, three regular windows above, terracotta tile roof', mk, mo, True)
b('mo-belltower', 't', 'a tall square bell tower of whitewashed stone, three storeys, a round clock face, an open belfry with a bronze bell under a small terracotta pyramid roof', mk, mo)
# Second tries (2026-12-26): the first drew a garden, a path, pots or steps at the foot.
CUT = ' A lone building sprite cut out on a fully transparent background: the foot of its front wall is the very bottom edge of the picture, the door sill level with it. Nothing in front of the building or beside it: no grass, no earth, no path, no stones, no plants, no pots, no steps, no shadow on the ground.'
def again(new, old, what=None):
    for s, seed in (('a', 21), ('b', 63)):
        d = json.loads(json.dumps(sets[old])); t = d['args']['description']
        if what: t = t.replace(what[0], what[1]); assert what[1] in t, new
        d['args']['description'] = t.replace(' Light from the upper left.', CUT + ' Light from the upper left.'); d['args']['seed'] = seed; sets[new + '-' + s] = d
for n in 'zh-house_a zh-house_b el-house_a el-house_b ii-house_b ed-house_a ed-house_b ed-house_c fr-house_a fr-house_b fr-house_d fr-hut mo-shanty_a mo-shanty_b fr-hall fr-shrine zh-palace sz-palace sa-baths'.split(): again(n + '2', n)
again('sa-hall2', 'sa-hall', ('a massive public hall of ochre sandstone with sloping walls', 'one massive block of a public hall, a single front wall with a single door, of ochre sandstone with sloping walls'))
json.dump(S, open(D + '/sets.json', 'w'), indent=1); print(len(sets), 'sets')
