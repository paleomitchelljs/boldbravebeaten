# The scenes, built from raw/ backdrops, cut/ pieces, the hero sprites, the extras (extras.py: x-NAME) and the game's goblins.
# Heroes and the live naga carry the most detail; nobody else is finer than they are. In a close-up the extras double (X).
#   python3 assets/voxmachina/scenes/scenes.py [1.04 ...]    -> art/<number>.png
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
small = lambda im, k: shrink(im, k)
ex = lambda n: cut('x-' + n); X = lambda n: x2(ex(n))
WARM, RED, DIM = (1.0, .93, .84), (1.0, .82, .82), (.62, .56, .6)
gob = lambda clip, d, f: trim(load(f'art/characters/pixellab/Goblin/Idle/animations/{clip}/{d}/frame_{f:03d}.png'))
SC = {}
def scene(f): SC[f.__name__[1:].replace('_', '.')] = f; return f

@scene
def s1_00():
    s = Scene('gate', light=(.95, .8, .82))
    s.put(ex('guard0'), 122, 398).put(ex('guard1'), 388, 398, m=True)
    im = hero('Scanlan', 'north'); s.cast(im, 254, 352, .5, .8).put(im, 254, 352, shade=False)
    for n, d, x, y in (('Vax', 'north', 352, 446), ('Keyleth', 'north', 414, 468), ('Vex', 'north', 156, 450), ('Percy', 'north', 326, 486), ('Grog', 'north', 246, 474), ('Trinket', 'north', 96, 476)):
        im = hero(n, d); s.cast(im, x, y, .45, .4).put(im, x, y, shade=False)
    return s.glow(254, 200, 250, (255, 60, 50), .3, 7).edge(.4), 4

@scene
def s1_01():
    s = Scene('city', light=(.95, .74, .74)); r = random.Random(4)
    for i, y in ((128, 346), (160, 352), (300, 345), (322, 350), (118, 208), (205, 200), (300, 206), (60, 330), (350, 330), (250, 500), (290, 498), (340, 470), (92, 332)):
        d = r.choice(['mug0', 'back1', 'back3', 'reach0', 'back4']); s.put(small(cut('x-' + d), .3), i, y, light=(.75, .5, .5))
    k = .62
    for n, d, x, y in (('Vax', 'north-east', 40, 520), ('Vex', 'north-east', 72, 531), ('Trinket', 'north-east', 28, 560), ('Grog', 'north-east', 84, 588), ('Scanlan', 'north-east', 128, 578)): s.put(small(hero(n, d), k), x, y)
    s.put(small(cut('key-bend'), k), 110, 524).put(small(cut('percy-point'), k), 152, 556)
    return s.glow(236, 300, 90, (255, 150, 60), .4).glow(243, 580, 80, (255, 70, 40), .35).edge(.3), 4

@scene
def s1_02():
    s = Scene('street', (0, 12, 480, 306), RED, close=True)
    s.put(X('guard0'), 50, 284).put(cut('B-grog'), 232, 280).put(cut('B-vax-bored'), 430, 284, light=(.85, .72, .74)).put(X('jepson'), 146, 290)
    v = cut('B-vex-wink'); s.put(v, 338, 286); ex, ey = 338 - v.width // 2 + 57, 286 - v.height + 31
    s.lines([((ex + 4, ey - 8), (ex + 4, ey + 4)), ((ex - 2, ey - 2), (ex + 10, ey - 2))], (255, 250, 210), 1).lines([((ex + 4, ey - 4), (ex + 4, ey)), ((ex + 2, ey - 2), (ex + 6, ey - 2))], (255, 255, 255), 2); s.specks(182, 194, 9, 7, [(255, 240, 150), (255, 255, 230)], size=(1, 2))
    return s.edge(.35), 4

@scene
def s1_03():
    s = Scene('tavclose', (0, 14, 480, 320), WARM, close=True)
    s.put(cut('B-key-snatch'), 330, 264, light=DIM).put(x2(hero('Percy', 'south-east')), 146, 262, light=DIM).put(cut('B-vax-bored'), 88, 268, light=DIM, m=True).put(cut('B-vex-smile'), 384, 270, light=DIM)
    s.put(cut('B-grog'), 244, 270); s.lines([((216, 30), (206, 22)), ((272, 30), (282, 22)), ((210, 40), (198, 37)), ((278, 40), (290, 37))], (255, 235, 180), 2)
    s.put(x2(hero('Scanlan', 'south')), 336, 276, light=(.86, .78, .78))
    s.put(X('cheer1'), 30, 306, light=WARM).put(X('mug3'), 454, 302, m=True)
    for n, i, y in (('back0', 96, 346), ('back1', 176, 358), ('back3', 300, 360), ('back4', 388, 348)): s.put(X(n), i, y, light=(.8, .72, .68))
    return s.mist(lambda u, v: .28 * (1 - v), (150, 120, 96), .4).edge(.4), 4

@scene
def s1_04():
    s = Scene('tavern', (30, 16, 480, 316), WARM); bar = s.im.copy()
    s.put(ex('adra'), 126, 139, shade=False); s.over(bar.crop((58, 122, 165, 190)), (58, 122))
    s.put(cut('vax-joy'), 222, 206); s.shadow(226, 228, 176, .35).put(cut('s-table'), 226, 232, shade=False); s.put(shrink(cut('gold'), .52), 232, 216, shade=False).put(cut('vex-hair'), 330, 218)
    s.specks(240, 186, 30, 26, [(255, 214, 80), (240, 180, 40), (255, 245, 170)], size=(2, 3), up=18)
    for n, i, y in (('cheer0', 58, 214), ('cheer3', 112, 226), ('cheer1', 392, 196), ('cheer2', 426, 232)): s.put(ex(n), i, y, m=i > 400)
    for n, i, y in (('back0', 34, 284), ('back4', 86, 304), ('back1', 142, 292), ('back3', 306, 308), ('back2', 364, 290)): s.put(ex(n), i, y)
    s.put(ex('cheer0'), 420, 298, m=True)
    return s.glow(236, 196, 46, (255, 200, 90), .22).edge(.35), 4

@scene
def s1_05():
    s = Scene('tavclose', (0, 76, 480, 268), WARM, close=True); s.mood((.66, .6, .64)); s.glow(256, 80, 200, (255, 150, 60), .42, 8)
    sh = gob('Strike', 'south', 1); sh = sh.resize((sh.width * 3, sh.height * 3), 0); a = sh.getchannel('A').point(lambda v: 226 if v else 0); d = Image.new('RGBA', sh.size, (14, 6, 12, 0)); d.putalpha(a)
    s.over(d, (256 - sh.width // 2, 168 - sh.height))
    s.put(X('teller'), 92, 196); s.put(cut('B-key-snatch'), 412, 214).put(x2(cut('vex-bend')), 336, 202, m=True).put(x2(hero('Scanlan', 'south-west')), 450, 204)
    return s.edge(.5), 4

@scene
def s1_06():
    s = Scene('tavclose', (40, 40, 440, 306), WARM, close=True); s.put(cut('B-grog'), 324, 262, m=True)
    b = X('balgus-sleep'); s.put(b, 216, 206).put(coarse(cut('table')), 196, 290).over(b.crop((0, 0, 66, 62)), (216 - b.width // 2, 206 - b.height)); s.shadow(126, 192, 50, .35).put(X('scan-flute'), 126, 192, shade=False, m=True).shadow(322, 200, 60, .35).put(coarse(cut('goblet')), 322, 204, shade=False)
    s.notes([(172, 92), (188, 78), (206, 90)], k=2)
    return s.edge(.4), 5

@scene
def s1_07():
    s = Scene('tavclose', (56, 40, 440, 296), WARM, close=True); s.put(cut('B-grog'), 262, 252, light=(.72, .66, .66), m=True)
    s.put(X('balgus-swat'), 178, 240).put(cut('B-key-snatch'), 62, 254, m=True).put(cut('B-vex-smile'), 330, 248)
    s.put(coarse(cut('table')), 192, 330, shade=False)
    s.arc((88, 136, 158, 206), 185, 335, (255, 250, 230), 3).arc((95, 144, 152, 200), 190, 330, (255, 250, 230), 2, 150).lines([((104, 134), (97, 125)), ((117, 129), (115, 118)), ((130, 130), (135, 120))], (255, 235, 160), 2)
    return s.edge(.4), 5

@scene
def s1_08():
    s = Scene('tavclose', (60, 60, 420, 300), WARM, close=True); s.put(cut('B-grog'), 62, 252, light=(.72, .66, .66))
    s.put(X('balgus-cup'), 178, 204); s.specks(166, 124, 4, 9, [(190, 24, 48), (230, 60, 80)], size=(2, 2)).put(cut('B-vex-smile'), 304, 224); s.put(coarse(cut('table')), 180, 292, shade=False)
    s.shadow(86, 200, 100, .35).put(coarse(cut('teeth')), 86, 204, shade=False).shadow(244, 200, 56, .35).put(coarse(shrink(cut('eye'), .72)), 244, 202, shade=False)
    return s.glow(176, 124, 40, (200, 40, 70), .3).edge(.35), 5

@scene
def s1_09():
    s = Scene('tavclose', (44, 50, 404, 290), WARM, close=True); s.put(X('balgus-chin'), 56, 214, light=(.86, .79, .77)).put(cut('F-sack'), 184, 232).put(cut('B-vex-shock'), 314, 230)
    s.lines([((148, 28), (138, 18)), ((142, 42), (129, 38)), ((226, 28), (236, 18)), ((232, 42), (245, 38)), ((280, 62), (270, 52)), ((276, 74), (264, 70))], (255, 240, 180), 2)
    return s.edge(.35), 5

@scene
def s1_10():
    s = Scene('tavern', light=WARM)
    for n, i, y in (('cheer1', 300, 206), ('mug2', 356, 206), ('cheer0', 246, 210), ('mug0', 408, 218)): s.put(ex(n), i, y)
    s.put(hero('Trinket', 'south'), 317, 296)
    s.lines([((284, 238), (276, 230)), ((282, 250), (272, 248)), ((352, 238), (360, 230)), ((354, 250), (364, 248))], (255, 240, 190))
    s.put(ex('reach1'), 376, 288, m=True).put(ex('reach2'), 390, 330, m=True).put(ex('reach0'), 258, 290).put(ex('reach3'), 242, 334).put(ex('balgus-chin'), 180, 300).put(ex('cheer3'), 440, 316, m=True).put(ex('mug1'), 192, 354)
    for n, i, y in (('back1', 226, 392), ('back0', 276, 376), ('back3', 326, 394), ('back4', 378, 380), ('back2', 436, 390)): s.put(ex(n), i, y)
    s.put(cut('vex-run'), 508, 214)
    return s.crop((134, 104, 554, 384)).edge(.35), 4

@scene
def s1_11():
    s = Scene(x2(raw('tavern').crop((222, 176, 402, 296))), light=(.96, .96, 1.02)); s.mood((.66, .68, .78))
    for n, i, y in (('cheer1', 60, 120), ('mug0', 190, 104), ('mug3', 320, 122)): s.put(X(n), i, y, light=(.16, .17, .26))
    s.mist(lambda u, v: .72 - .34 * np.clip((v - .3) / .4, 0, 1) + .3 * np.clip((v - .75) / .25, 0, 1), k=.62)
    s.glow(26, 146, 60, (90, 255, 120), .7).glow(170, 146, 60, (90, 255, 120), .7); s.put(x2(cut('key-cast')), 98, 232); s.glow(26, 146, 20, (190, 255, 200), .8, 4).glow(170, 146, 20, (190, 255, 200), .8, 4)
    s.put(X('scan-run'), 300, 228, m=True, w=56).put(shrink(cut('mouse'), 40 / cut('mouse').height), 258, 188, shade=False); s.lines([[(178 + 66 * i / 24, 138 + 34 * i / 24 - 62 * math.sin(i / 24 * 3.14)) for i in (j, j + 1)] for j in range(0, 24, 2)], (200, 255, 210), 2).specks(236, 176, 24, 14, [(190, 255, 200), (255, 255, 255)], size=(1, 2))
    return s.mist(lambda u, v: .8 * np.clip((v - .8) / .2, 0, 1), k=.7, seed=8).edge(.3), 5

@scene
def s1_12():
    s = Scene(x2(raw('tavern').crop((222, 176, 402, 296))), light=(1, .97, .96)); s.mood((.68, .68, .78))
    for n, i, y in (('cheer1', 48, 122), ('mug0', 318, 128), ('mug3', 176, 108)): s.put(X(n), i, y, light=(.16, .17, .26))
    s.mist(lambda u, v: .7 - .36 * np.clip((v - .35) / .35, 0, 1) + .3 * np.clip((v - .8) / .2, 0, 1), k=.62, seed=4)
    v = x2(cut('vax-reach')); d = ImageDraw.Draw(v); d.rectangle((158 - 116 + v.width // 2, 0, v.width, v.height // 2), fill=(0, 0, 0, 0)); s.put(v, 116, 236).put(X('balgus-grip'), 194, 210)
    s.lines([((160, 72), (152, 60)), ((170, 68), (170, 54)), ((180, 72), (188, 60))], (255, 240, 170), 3)
    return s.mist(lambda u, v: .75 * np.clip((v - .82) / .18, 0, 1), k=.7, seed=9).edge(.3), 5

@scene
def s1_13():
    s = Scene('tavern', (184, 14, 444, 404), WARM)
    for n, i, y in (('cheer1', 34, 190), ('cheer0', 86, 182), ('cheer3', 184, 182), ('cheer2', 234, 192)): s.put(ex(n), i, y)
    s.put(ex('adra'), 135, 176).put(ex('mug1'), 22, 246).put(ex('mug3'), 242, 246)
    s.shadow(133, 312, 84).put(ex('bear'), 133, 308, shade=False)
    for b, a0, a1, w, al in (((54, 172, 212, 330), 200, 245, 3, 220), ((54, 172, 212, 330), 295, 340, 3, 220), ((44, 162, 222, 340), 210, 235, 2, 150), ((44, 162, 222, 340), 305, 330, 2, 150)): s.arc(b, a0, a1, (255, 245, 210), w, al)
    s.put(ex('balgus-laugh'), 34, 330).put(cut('vex-cup'), 218, 366).put(ex('scan-flute'), 92, 368).notes([(52, 334), (40, 326), (62, 322)])
    for n, i, y in (('back0', 28, 414), ('back2', 146, 424), ('back4', 186, 420)): s.put(ex(n), i, y, light=(.8, .74, .7))
    return s.mist(lambda u, v: .22 * np.clip((v - .6) / .4, 0, 1) + .2 * np.clip((.4 - v) / .4, 0, 1), k=.4).edge(.3), 6

@scene
def s1_14():
    s = Scene('tavclose', (100, 30, 460, 270), WARM); s.mood((.8, .74, .72)); s.put(X('scan-wipe'), 306, 214, light=(.88, .8, .76)); s.put(cut('C-vex-mouse'), 142, 240, shade=False)
    return s.glow(150, 160, 90, (255, 190, 110), .22).edge(.35), 5

@scene
def s1_15():
    s = Scene('edge', (0, 46, 360, 286), (1, .95, .95)); s.put(ex('guard0'), 58, 88).put(ex('guard1'), 166, 88, m=True)
    s.put(shrink(cut('F-barrel'), .5), 146, 198); k = cut('key-bend').copy(); q = k.load()
    for y in range(k.height):
        for i in range(46, k.width):
            r, gr, b, a = q[i, y]
            if a and gr > r and gr > b and y > 48: v = gr / 170; q[i, y] = (min(255, int(250 * v + 40)), int(110 * v), int(160 * v), 255)
    s.put(k, 84, 206).put(hero('Percy', 'south-west'), 206, 212); s.specks(146, 122, 40, 12, [(255, 180, 210), (255, 255, 255), (255, 214, 90)], size=(2, 2))
    return s.edge(.35), 5

@scene
def s1_16():
    s = Scene('study', light=WARM); s.put(ex('nostoc'), 312, 256).put(shrink(cut('s-table'), .62), 312, 272).put(shrink(cut('goblet'), .13), 330, 252, shade=False)
    s.put(cut('percy-hand'), 394, 290); s.put(hero('Vax', 'north-west'), 446, 318).put(hero('Vex', 'north-west'), 412, 356).put(hero('Scanlan', 'north'), 352, 352).put(hero('Keyleth', 'north'), 290, 362).put(shrink(cut('F-barrel'), .5), 200, 336)
    return s.crop((96, 74, 546, 374)).edge(.35), 4

@scene
def s1_17():
    s = Scene('pits', (0, 0, 624, 250), (1, .84, .84)); s.mood((.92, .8, .82))
    for i, y in ((92, 240), (118, 246), (300, 242), (330, 236), (486, 244), (512, 238)): s.put(small(ex('minerback'), .34), i, y, light=(.7, .3, .3), shade=False)
    k = .74
    for n, d, i, y in (('Scanlan', 'south-east', 210, 88), ('Percy', 'south-east', 240, 104), ('Grog', 'south-east', 186, 126), ('Keyleth', 'south-east', 146, 112)): s.put(small(hero(n, d), k), i, y)
    s.put(small(cut('vax-lunge'), k), 270, 126); s.put(small(cut('vex-bend'), .95), 372, 142).put(ex('carver'), 424, 150)
    s.put(cut('s-bell'), 536, 148); s.arc((490, 50, 560, 140), 110, 200, (255, 230, 150), 2).arc((480, 40, 570, 150), 115, 195, (255, 230, 150), 2, 150).arc((512, 50, 590, 140), 340, 60, (255, 230, 150), 2).arc((502, 40, 602, 150), 345, 55, (255, 230, 150), 2, 150)
    for i in (120, 312, 500): s.glow(i, 250, 120, (255, 50, 30), .35)
    return s.edge(.35), 3

@scene
def s1_18():
    s = Scene('quarry', light=(1, .9, .9)); G = [('Walking', 'south', 1, 272, 150), ('Walking', 'south', 4, 318, 154), ('Strike', 'south', 2, 296, 176), ('Walking', 'south-east', 2, 350, 184), ('Walking', 'south', 3, 246, 188), ('Strike', 'south', 4, 322, 212), ('Walking', 'south-east', 5, 384, 214), ('Walking', 'south', 0, 272, 220), ('Walking', 'south', 2, 216, 224), ('Strike', 'south-east', 3, 420, 240)]
    s.glow(296, 200, 130, (120, 110, 90), .35, 6)
    for c, d, f, i, y in G: im = gob(c, d, f); s.put(im, i, y, light=(.8, .68, .6) if y < 160 else (1.4, 1.35, 1.1))
    s.put(ex('run0'), 240, 290, m=True).put(ex('run1'), 362, 288).put(ex('limp'), 302, 304)
    s.put(hero('Vex', 'north'), 222, 390).put(hero('Percy', 'north-east'), 310, 396).put(hero('Vax', 'north'), 396, 390)
    return s.crop((84, 98, 534, 398)).edge(.3), 4

@scene
def s1_19():
    s = Scene('quarry', (180, 0, 596, 416), (1, .95, 1)); s.mood((.8, .82, .98)); s.put(ex('ogre-reel'), 286, 196)
    s.arc((222, 84, 350, 122), 190, 350, (255, 255, 255), 2).arc((232, 91, 340, 115), 200, 340, (255, 255, 255), 2, 130)
    p = turn(cut('B-percy-fire'), 8); s.shadow(122, 386, 120, .4); mx, my = 138 + p.width // 2 - 6, 344 - p.height + 26
    s.glow(40, 246, 210, (70, 150, 255), .75, 9).put(p, 138, 344, shade=False).glow(44, 246, 84, (120, 190, 255), .55, 6)
    s.bolt([(66, 246), (12, 222)], seed=2, w=3).bolt([(66, 250), (6, 272)], seed=5, w=3).bolt([(68, 242), (30, 178)], seed=8, w=2).bolt([(66, 254), (40, 316)], seed=9, w=2)
    s.specks(36, 246, 66, 70, [(150, 210, 255), (255, 255, 255), (80, 150, 255)], size=(1, 4))
    s.lines([((mx + 8, my - 2), (282, 150))], (255, 245, 200), 2).glow(mx + 4, my, 34, (255, 210, 120), .9, 5).specks(mx + 6, my, 20, 26, [(255, 240, 170), (255, 180, 70), (255, 255, 255)], size=(2, 4))
    s.glow(284, 148, 26, (255, 220, 140), .8, 4).specks(284, 148, 16, 12, [(255, 240, 170), (255, 255, 255)], size=(1, 3))
    for y in (366, 378): s.lines([((70, y), (100, y)), ((130, y + 4), (164, y + 4))], (200, 210, 230), 2, 120)
    return s.edge(.3), 4

@scene
def s1_20():
    s = Scene('quarry', (196, 100, 556, 340), (.9, .9, 1.02)); s.mood((.6, .64, .86)); s.put(ex('ogre-club'), 104, 222, light=(.6, .6, .74))
    s.glow(292, 128, 170, (80, 150, 255), .6, 9).put(cut('F-arrow'), 238, 230); s.glow(300, 126, 40, (190, 225, 255), .5, 5)
    s.bolt([(300, 124), (352, 96)], seed=7, w=1).bolt([(300, 126), (350, 160)], seed=3, w=1).bolt([(304, 125), (358, 126)], seed=5, w=2, jag=4)
    return s.specks(310, 126, 46, 30, [(190, 225, 255), (255, 255, 255)], size=(1, 2)).edge(.35), 5

@scene
def s1_21():
    s = Scene('quarry', (150, 110, 510, 350), (1, .92, .92)); g = cut('grog-swing'); L = (1.35, 1.25, 1.05); gx, gy = 178, 226; l, t = gx - g.width // 2, gy - g.height
    s.put(gob('Walking', 'south-east', 4), 330, 206, light=L).put(gob('Death', 'south', 2), 46, 222, light=L).put(gob('Walking', 'east', 2), 300, 150, light=L)
    s.arc((30, 34, 326, 214), 176, 306, (255, 255, 255), 4, 180).arc((40, 42, 316, 204), 182, 298, (255, 255, 255), 2, 130)
    h = cut('F-hang'); ImageDraw.Draw(s.im).polygon([(l + 8, t + 34), (l + 14, t + 44), (l + 30, t + 38), (l + 24, t + 29)], fill=(166, 98, 50, 255), outline=(28, 18, 12, 255)); s.over(h, (l - 11, t + 19)); s.put(g, gx, gy)
    s.lines([((l - 18, t + 48), (l - 28, t + 44)), ((l - 18, t + 60), (l - 29, t + 62))], (255, 255, 255), 2)
    q = turn(gob('Strike', 'south', 5), 140); s.put(q, 300, 74, light=L, shade=False); s.arc((262, 12, 336, 86), 300, 40, (255, 255, 255), 2).arc((262, 12, 336, 86), 130, 200, (255, 255, 255), 2)
    return s.dust(.7).edge(.3), 5

@scene
def s1_22():
    s = Scene('quarry', (196, 130, 526, 350), (1, .92, .92)); s.put(ex('ogre-hurt'), 244, 206)
    s.arc((54, 74, 214, 212), 95, 215, (190, 220, 205), 4, 190).arc((62, 80, 208, 206), 105, 205, (255, 255, 255), 2, 150)
    s.put(cut('vex-draw'), 88, 200, m=True).put(cut('vax-lunge'), 172, 180)
    s.lines([((217, 139), (211, 129)), ((222, 137), (222, 126))], (255, 250, 200), 2)
    return s.dust(.62, .6).edge(.35), 5

@scene
def s1_23():
    s = Scene('wall', light=(1, .9, .9)); s.glow(208, 230, 170, (150, 30, 30), .55, 8); s.put(cut('naga'), 208, 474, light=(1.05, .98, .98), w=190)
    s.mist(lambda u, v: .85 * np.clip(1 - abs(v - .76) / .12, 0, 1), (138, 128, 130), .6, seed=3); k = .66
    for m, d, x, y in (('Keyleth', 'north', 92, 552), ('Percy', 'north', 330, 552), ('Vax', 'north', 144, 574), ('Vex', 'north', 284, 572), ('Trinket', 'north', 346, 596), ('Scanlan', 'north', 108, 598), ('Grog', 'north', 214, 560)): s.put(small(hero(m, d), k), x, y)
    return s.edge(.3), 4

@scene
def s1_24():
    b = shrink(raw('quarry'), 480 / 624); s = Scene(b, (0, 0, 480, 320), (.9, .82, .86)); s.mood((.72, .68, .76)); s.put(shrink(cut('naga'), .5), 126, 236, light=(.8, .72, .76)); s.put(small(ex('scan-salute'), .8), 226, 286)
    s.put(ex('eagle'), 352, 200, shade=False); s.lines([((236, 150), (214, 158)), ((240, 166), (222, 178)), ((250, 182), (236, 196))], (255, 255, 255), 2, 170)
    return s.crop((14, 6, 470, 310)).edge(.35), 4

@scene
def s1_25():
    s = Scene('wall', light=(.86, .95, 1.15)); s.mood((.55, .66, .95)); s.glow(208, 280, 300, (110, 160, 255), .6, 10); n = cut('naga-hit'); s.put(n, 208, 474, light=(.98, 1.1, 1.25), w=190); y0 = 474 - n.height
    P = [(262, 566), (318, 520), (296, 440), (190, 452), (232, 388), (168, 340), (206, 290), (196, y0 + 70)]
    s.bolt(P, seed=11, w=4, jag=8, forks=2)
    for i, q in enumerate(((132, y0 + 40), (270, y0 + 46), (122, y0 + 76), (284, y0 + 84))): s.bolt([P[-1], q], seed=4 + i, w=1, forks=1)
    for i, y in P[1:-1]: s.glow(i, y, 32, (200, 225, 255), .8, 5).specks(i, y, 26, 14, [(255, 255, 255), (170, 210, 255)], seed=i, size=(1, 3))
    sc = ex('scan-hold'); s.glow(262, 566, 70, (150, 195, 255), .6, 6).cast(sc, 238, 604, .5, .4).put(sc, 238, 604, light=(1, 1.05, 1.2), shade=False).glow(264, 568, 26, (220, 235, 255), .85, 5).specks(264, 566, 24, 16, [(255, 255, 255), (170, 210, 255)], size=(1, 3))
    return s.edge(.3), 4

@scene
def s1_26():
    s = Scene('quarry', (112, 50, 512, 317), (1, .92, .9)); n = cut('naga-dead'); n = shrink(n.resize((n.width, round(n.height * .74)), Image.LANCZOS), .92); s.shadow(150, 156, 290, .55).put(n, 150, 172, light=(.9, .84, .88), shade=False)
    m = ex('scan-hold').getchannel('A'); b = Image.new('RGBA', m.size, (26, 12, 10, 0)); b.putalpha(m.point(lambda v: 235 if v else 0)); r = Image.new('RGBA', (m.width + 4, m.height + 4)); e = Image.new('RGBA', m.size, (214, 150, 70, 0)); e.putalpha(m.point(lambda v: 210 if v else 0))
    for dx, dy in ((1, 2), (3, 2), (2, 1), (2, 3)): r.alpha_composite(e, (dx, dy))
    r.alpha_composite(b, (2, 2)); s.over(r, (138, 52))
    s.dust(.62, .3)
    for a, d, i, y in (('Percy', 'south-west', 296, 178), ('Keyleth', 'south-west', 376, 190), ('Grog', 'south-west', 336, 214), ('Vex', 'south-west', 284, 220)): s.put(hero(a, d), i, y, light=(.9, .83, .83))
    s.put(hero('Scanlan', 'south-east'), 150, 246).put(ex('friend'), 179, 247)
    return s.edge(.3), 4

if __name__ == '__main__':
    for n in sys.argv[1:] or SC: s, k = SC[n](); s.save(n, k)
