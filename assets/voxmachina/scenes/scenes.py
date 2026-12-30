# The scenes, built from raw/ backdrops, cut/ pieces, the hero sprites and the game's goblins.
#   python3 assets/voxmachina/scenes/scenes.py [1.04 ...]    -> art/<number>.png
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
small = lambda im, k: shrink(im, k)
BROWN, GREY, BLACK, BLOND = (24, .7, .62), (30, .12, .95), (20, .35, .32), (42, .8, 1.35)
BLUE, RUST, OCHRE, PLUM, TAN = (215, 1, 1), (12, 1.05, 1.1), (40, 1.1, 1.25), (285, .8, 1), (28, .8, 1.15)
WARM, RED, DIM = (1.0, .93, .84), (1.0, .82, .82), (.62, .56, .6)
gob = lambda clip, d, f: trim(load(f'art/characters/pixellab/Goblin/Idle/animations/{clip}/{d}/frame_{f:03d}.png'))
SC = {}
def scene(f): SC[f.__name__[1:].replace('_', '.')] = f; return f

@scene
def s1_00():
    s = Scene('gate', light=(.95, .8, .82)); g0, g1 = cut('s-guard0'), cut('s-guard1')
    s.put(g0, 122, 398).put(dress(g1, hair=BLACK), 388, 398, m=True)
    im = hero('Scanlan', 'north'); s.cast(im, 254, 352, .5, .8).put(im, 254, 352, shade=False)
    for n, d, x, y in (('Vax', 'north', 352, 446), ('Keyleth', 'north', 414, 468), ('Vex', 'north', 156, 450), ('Percy', 'north', 326, 486), ('Grog', 'north', 246, 474), ('Trinket', 'north', 96, 476)):
        im = hero(n, d); s.cast(im, x, y, .45, .4).put(im, x, y, shade=False)
    return s.glow(254, 200, 250, (255, 60, 50), .3, 7).edge(.4), 4

@scene
def s1_01():
    s = Scene('city', light=(.95, .74, .74)); r = random.Random(4)
    for x, y in ((128, 346), (160, 352), (300, 345), (322, 350), (118, 208), (205, 200), (300, 206), (60, 330), (350, 330), (250, 500), (290, 498), (340, 470), (92, 332)):
        d = r.choice(['s-stare0', 's-back1', 's-back3', 's-look', 's-back4']); s.put(small(cut(d), .27), x, y, light=(.75, .5, .5))
    k = .62
    for n, d, x, y in (('Vax', 'north-east', 40, 520), ('Vex', 'north-east', 72, 531), ('Trinket', 'north-east', 28, 560), ('Grog', 'north-east', 84, 588), ('Scanlan', 'north-east', 128, 578)): s.put(small(hero(n, d), k), x, y)
    s.put(small(cut('key-bend'), k), 110, 524).put(small(cut('percy-point'), k), 152, 556)
    return s.glow(236, 300, 90, (255, 150, 60), .4).glow(243, 580, 80, (255, 70, 40), .35).edge(.3), 4

@scene
def s1_02():
    s = Scene('street', (0, 12, 480, 306), RED)
    s.put(cut('guard0'), 46, 284).put(cut('B-grog'), 232, 280).put(cut('B-vax-bored'), 430, 284, light=(.85, .72, .74)).put(cut('jepson'), 136, 288)
    v = cut('B-vex-wink'); s.put(v, 338, 286); ex, ey = 338 - v.width // 2 + 57, 286 - v.height + 31
    s.lines([((ex + 4, ey - 8), (ex + 4, ey + 4)), ((ex - 2, ey - 2), (ex + 10, ey - 2))], (255, 250, 210), 1).lines([((ex + 4, ey - 4), (ex + 4, ey)), ((ex + 2, ey - 2), (ex + 6, ey - 2))], (255, 255, 255), 2); s.specks(134, 200, 9, 7, [(255, 240, 150), (255, 255, 230)], size=(1, 2))
    return s.edge(.35), 4

@scene
def s1_03():
    s = Scene('tavclose', (0, 14, 480, 320), WARM)
    s.put(cut('B-key-snatch'), 330, 264, light=DIM).put(x2(hero('Percy', 'south-east')), 146, 262, light=DIM).put(cut('B-vax-bored'), 88, 268, light=DIM, m=True).put(cut('B-vex-smile'), 384, 270, light=DIM)
    s.put(cut('B-grog'), 244, 270); s.lines([((216, 30), (206, 22)), ((272, 30), (282, 22)), ((210, 40), (198, 37)), ((278, 40), (290, 37))], (255, 235, 180), 2)
    s.put(cut('F-catch').crop((40, 0, 114, 88)), 336, 268, light=(.8, .72, .72), m=True)
    s.put(cut('lean'), 30, 302, m=True).put(cut('look'), 92, 314, m=True).put(dress(cut('stare3'), PLUM, GREY), 452, 302)
    for n, x, y in (('back0', 30, 380), ('back1', 124, 390), ('back2', 226, 396), ('back3', 332, 390), ('back4', 430, 380)): s.put(cut(n), x, y, light=(.8, .72, .68))
    return s.mist(lambda u, v: .28 * (1 - v), (150, 120, 96), .4).edge(.4), 4

@scene
def s1_04():
    s = Scene('tavern', (30, 16, 480, 316), WARM); bar = s.im.copy()
    s.put(cut('s-adra'), 126, 148, shade=False); s.over(bar.crop((58, 122, 165, 190)), (58, 122))
    s.put(cut('vax-joy'), 222, 206); s.shadow(226, 228, 176, .35).put(cut('s-table'), 226, 232, shade=False); s.put(shrink(cut('gold'), .52), 232, 216, shade=False).put(cut('vex-hair'), 330, 218)
    s.specks(240, 186, 30, 26, [(255, 214, 80), (240, 180, 40), (255, 245, 170)], size=(2, 3), up=18)
    for n, t, h, x, y in (('s-cheer0', BLUE, BROWN, 58, 214), ('s-cheer3', RUST, GREY, 112, 226), ('s-cheer1', OCHRE, BLACK, 392, 196), ('s-cheer2', PLUM, None, 426, 232)): s.put(dress(cut(n), t, h), x, y)
    for n, x, y in (('s-back0', 36, 290), ('s-back2', 92, 300), ('s-back1', 156, 306), ('s-back4', 302, 306), ('s-back3', 362, 300)): s.put(cut(n), x, y)
    s.put(dress(cut('s-cheer3'), TAN, BLOND), 420, 298)
    return s.glow(236, 196, 46, (255, 200, 90), .22).edge(.35), 4

@scene
def s1_05():
    s = Scene('tavclose', (0, 76, 480, 268), WARM); s.mood((.66, .6, .64)); s.glow(256, 80, 200, (255, 150, 60), .42, 8)
    sh = gob('Strike', 'south', 1); sh = sh.resize((sh.width * 3, sh.height * 3), 0); a = sh.getchannel('A').point(lambda v: 226 if v else 0); d = Image.new('RGBA', sh.size, (14, 6, 12, 0)); d.putalpha(a)
    s.over(d, (256 - sh.width // 2, 168 - sh.height))
    s.put(cut('teller'), 92, 200); s.put(x2(cut('vex-bend')), 362, 200, m=True).put(cut('B-key-snatch'), 420, 218).put(cut('B-scan-wipe'), 452, 200)
    return s.edge(.5), 4

@scene
def s1_06():
    s = Scene('tavclose', (40, 40, 440, 306), WARM); s.put(cut('B-grog'), 324, 262, m=True)
    s.put(cut('table'), 196, 290).put(cut('balgus-bar'), 210, 190, shade=False); s.shadow(98, 186, 50, .35).put(cut('B-scan-flute'), 98, 186, shade=False).shadow(322, 200, 60, .35).put(cut('goblet'), 322, 204, shade=False)
    s.notes([(150, 82), (166, 70), (182, 84)], k=2)
    return s.edge(.4), 5

@scene
def s1_07():
    s = Scene('tavclose', (56, 40, 440, 296), WARM); s.put(cut('B-grog'), 262, 252, light=(.72, .66, .66), m=True)
    s.put(cut('balgus-arms'), 178, 236).put(cut('B-key-snatch'), 62, 254, m=True).put(cut('B-vex-smile'), 330, 248)
    s.put(cut('table'), 192, 330, shade=False)
    s.arc((88, 136, 158, 206), 185, 335, (255, 250, 230), 3).arc((95, 144, 152, 200), 190, 330, (255, 250, 230), 2, 150).lines([((104, 134), (97, 125)), ((117, 129), (115, 118)), ((130, 130), (135, 120))], (255, 235, 160), 2)
    return s.edge(.4), 5

@scene
def s1_08():
    s = Scene('tavclose', (60, 60, 420, 300), WARM); s.put(cut('B-grog'), 62, 252, light=(.72, .66, .66))
    b = cut('balgus-cup'); s.put(b, 178, 206).put(cut('B-vex-smile'), 304, 224); s.put(cut('table'), 180, 292, shade=False)
    c = shrink(cut('cup'), .56); s.put(c, 176, 158, shade=False).shadow(86, 200, 100, .35).put(cut('teeth'), 86, 204, shade=False).shadow(244, 200, 56, .35).put(shrink(cut('eye'), .72), 244, 202, shade=False)
    return s.glow(176, 124, 40, (200, 40, 70), .3).edge(.35), 5

@scene
def s1_09():
    s = Scene('tavclose', (44, 50, 404, 290), WARM); s.put(cut('balgus-laugh'), 52, 200, light=(.8, .73, .72)).put(cut('F-sack'), 184, 232).put(cut('B-vex-shock'), 314, 230)
    s.lines([((148, 28), (138, 18)), ((142, 42), (129, 38)), ((226, 28), (236, 18)), ((232, 42), (245, 38)), ((280, 62), (270, 52)), ((276, 74), (264, 70))], (255, 240, 180), 2)
    return s.edge(.35), 5

@scene
def s1_10():
    s = Scene('tavern', light=WARM)
    for n, t, h, x, y in (('s-cheer1', RUST, BLACK, 300, 206), ('s-stare2', BLUE, None, 356, 206), ('s-cheer0', PLUM, GREY, 246, 210), ('s-stare0', OCHRE, BLOND, 408, 218)): s.put(dress(cut(n), t, h), x, y)
    s.put(hero('Trinket', 'south'), 317, 296)
    s.lines([((284, 238), (276, 230)), ((282, 250), (272, 248)), ((352, 238), (360, 230)), ((354, 250), (364, 248))], (255, 240, 190))
    s.put(cut('s-poke0'), 404, 286).put(cut('s-poke1'), 386, 330).put(recolour(cut('s-poke0'), [(270, 310, .2, 130, 1, .8)]), 230, 292, m=True).put(recolour(cut('s-poke1'), [(270, 310, .2, 20, 1.2, 1)]), 246, 336, m=True).put(cut('s-balgus-chin'), 172, 300).put(cut('s-laugh'), 440, 316).put(cut('s-lean'), 192, 356, m=True)
    for n, x, y in (('s-back0', 268, 380), ('s-back2', 318, 388), ('s-back3', 370, 380), ('s-back4', 424, 376), ('s-back1', 222, 386)): s.put(cut(n), x, y)
    s.put(cut('vex-run'), 508, 214)
    return s.crop((134, 104, 554, 384)).edge(.35), 4

@scene
def s1_11():
    s = Scene(x2(raw('tavern').crop((222, 176, 402, 296))), light=(.96, .96, 1.02)); s.mood((.66, .68, .78))
    for n, x, y in (('cheer1', 60, 120), ('stare0', 190, 104), ('look', 320, 122)): s.put(cut(n), x, y, light=(.16, .17, .26))
    s.mist(lambda u, v: .72 - .34 * np.clip((v - .3) / .4, 0, 1) + .3 * np.clip((v - .75) / .25, 0, 1), k=.62)
    s.glow(26, 146, 60, (90, 255, 120), .7).glow(170, 146, 60, (90, 255, 120), .7); s.put(x2(cut('key-cast')), 98, 232); s.glow(26, 146, 20, (190, 255, 200), .8, 4).glow(170, 146, 20, (190, 255, 200), .8, 4)
    s.put(cut('F-catch'), 292, 228, w=56); s.lines([[(178 + 66 * i / 24, 138 + 34 * i / 24 - 62 * math.sin(i / 24 * 3.14)) for i in (j, j + 1)] for j in range(0, 24, 2)], (200, 255, 210), 2).specks(236, 176, 24, 14, [(190, 255, 200), (255, 255, 255)], size=(1, 2))
    return s.mist(lambda u, v: .8 * np.clip((v - .8) / .2, 0, 1), k=.7, seed=8).edge(.3), 5

@scene
def s1_12():
    s = Scene(x2(raw('tavern').crop((222, 176, 402, 296))), light=(1, .97, .96)); s.mood((.68, .68, .78))
    for n, x, y in (('cheer1', 48, 122), ('stare0', 318, 128), ('look', 176, 108)): s.put(cut(n), x, y, light=(.16, .17, .26))
    s.mist(lambda u, v: .7 - .36 * np.clip((v - .35) / .35, 0, 1) + .3 * np.clip((v - .8) / .2, 0, 1), k=.62, seed=4)
    s.put(cut('B-wrist'), 182, 226, w=1).shadow(116, 226, 80, .3).shadow(246, 226, 110, .3).put(cut('B-wrist'), 182, 226, shade=False)
    s.lines([((160, 72), (152, 60)), ((170, 68), (170, 54)), ((180, 72), (188, 60))], (255, 240, 170), 3)
    return s.mist(lambda u, v: .75 * np.clip((v - .82) / .18, 0, 1), k=.7, seed=9).edge(.3), 5

@scene
def s1_13():
    s = Scene('tavern', (184, 14, 444, 404), WARM)
    for n, t, h, x, y in (('s-cheer0', RUST, BLACK, 34, 190), ('s-cheer3', BLUE, GREY, 86, 182), ('s-cheer1', OCHRE, BROWN, 184, 182), ('s-cheer2', PLUM, BLOND, 234, 192)): s.put(dress(cut(n), t, h), x, y)
    s.put(cut('s-adra'), 135, 176).put(cut('s-laugh'), 18, 246, m=True).put(dress(cut('s-stare3'), BLUE), 246, 246)
    s.shadow(133, 316, 120).put(cut('s-cartwheel'), 133, 308, shade=False)
    for b, a0, a1, w, al in (((34, 134, 232, 332), 205, 250, 3, 220), ((34, 134, 232, 332), 290, 335, 3, 220), ((24, 124, 242, 342), 215, 240, 2, 150), ((24, 124, 242, 342), 300, 325, 2, 150)): s.arc(b, a0, a1, (255, 245, 210), w, al)
    s.put(cut('s-balgus-laugh'), 34, 330, m=True).put(cut('vex-cup'), 218, 366).put(cut('scan-flute'), 92, 368, m=True).notes([(126, 334), (140, 324), (154, 336)])
    for n, x, y in (('s-back0', 28, 414), ('s-back2', 146, 424), ('s-back4', 186, 420)): s.put(cut(n), x, y, light=(.8, .74, .7))
    return s.mist(lambda u, v: .22 * np.clip((v - .6) / .4, 0, 1) + .2 * np.clip((.4 - v) / .4, 0, 1), k=.4).edge(.3), 6

@scene
def s1_14():
    s = Scene('tavclose', (100, 30, 460, 270), WARM); s.mood((.8, .74, .72)); s.put(cut('B-scan-wipe'), 306, 214, light=(.88, .8, .76)); s.put(cut('C-vex-mouse'), 142, 240, shade=False)
    return s.glow(150, 160, 90, (255, 190, 110), .22).edge(.35), 5

@scene
def s1_15():
    s = Scene('edge', (0, 46, 360, 286), (1, .95, .95)); s.put(cut('s-guard0'), 58, 88).put(cut('s-guard1'), 166, 88, m=True)
    s.put(shrink(cut('F-barrel'), .5), 146, 198); k = cut('key-bend').copy(); q = k.load()
    for y in range(k.height):
        for x in range(46, k.width):
            r, gr, b, a = q[x, y]
            if a and gr > r and gr > b and y > 48: v = gr / 170; q[x, y] = (min(255, int(250 * v + 40)), int(110 * v), int(160 * v), 255)
    s.put(k, 84, 206).put(hero('Percy', 'south-west'), 206, 212); s.specks(146, 122, 40, 12, [(255, 180, 210), (255, 255, 255), (255, 214, 90)], size=(2, 2))
    return s.edge(.35), 5

@scene
def s1_16():
    s = Scene('study', light=WARM); s.put(cut('s-nostoc'), 312, 268)
    s.put(cut('percy-hand'), 394, 290); s.put(hero('Vax', 'north-west'), 446, 318).put(hero('Vex', 'north-west'), 412, 356).put(hero('Scanlan', 'north'), 352, 352).put(hero('Keyleth', 'north'), 290, 362).put(shrink(cut('F-barrel'), .5), 200, 336)
    return s.crop((96, 74, 546, 374)).edge(.35), 4

@scene
def s1_17():
    s = Scene('pits', (0, 0, 624, 250), (1, .84, .84)); s.mood((.92, .8, .82))
    for x, y in ((92, 240), (118, 246), (300, 242), (330, 236), (486, 244), (512, 238)): s.put(small(cut('s-miner0'), .3), x, y, light=(.7, .3, .3), shade=False)
    k = .74
    for n, d, x, y in (('Scanlan', 'south-east', 210, 88), ('Percy', 'south-east', 240, 104), ('Grog', 'south-east', 186, 126), ('Keyleth', 'south-east', 146, 112)): s.put(small(hero(n, d), k), x, y)
    s.put(small(cut('vax-lunge'), k), 270, 126); s.put(small(cut('vex-bend'), .95), 372, 142).put(cut('s-carver'), 424, 150)
    s.put(cut('s-bell'), 536, 148); s.arc((490, 50, 560, 140), 110, 200, (255, 230, 150), 2).arc((480, 40, 570, 150), 115, 195, (255, 230, 150), 2, 150).arc((512, 50, 590, 140), 340, 60, (255, 230, 150), 2).arc((502, 40, 602, 150), 345, 55, (255, 230, 150), 2, 150)
    for x in (120, 312, 500): s.glow(x, 250, 120, (255, 50, 30), .35)
    return s.edge(.35), 3

@scene
def s1_18():
    s = Scene('quarry', light=(1, .9, .9)); G = [('Walking', 'south', 1, 272, 150), ('Walking', 'south', 4, 318, 154), ('Strike', 'south', 2, 296, 176), ('Walking', 'south-east', 2, 350, 184), ('Walking', 'south', 3, 246, 188), ('Strike', 'south', 4, 322, 212), ('Walking', 'south-east', 5, 384, 214), ('Walking', 'south', 0, 272, 220), ('Walking', 'south', 2, 216, 224), ('Strike', 'south-east', 3, 420, 240)]
    s.glow(296, 200, 130, (120, 110, 90), .35, 6)
    for c, d, f, x, y in G: im = gob(c, d, f); s.put(im, x, y, light=(.8, .68, .6) if y < 160 else (1.4, 1.35, 1.1))
    s.put(cut('s-run0'), 240, 290, m=True).put(cut('s-run1'), 362, 288).put(cut('s-limp'), 302, 304)
    s.put(hero('Vex', 'north'), 222, 390).put(hero('Percy', 'north-east'), 310, 396).put(hero('Vax', 'north'), 396, 390)
    return s.crop((84, 98, 534, 398)).edge(.3), 4

@scene
def s1_19():
    s = Scene('quarry', (180, 0, 596, 416), (1, .95, 1)); s.mood((.8, .82, .98)); o = shrink(cut('ogre-reel'), .46); s.put(o, 286, 196)
    s.arc((240, 88, 332, 122), 190, 350, (255, 255, 255), 2).arc((248, 94, 324, 116), 200, 340, (255, 255, 255), 2, 130)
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
    s = Scene('quarry', (196, 100, 556, 340), (.9, .9, 1.02)); s.mood((.6, .64, .86)); s.put(cut('ogre-club'), 104, 222, light=(.6, .6, .74))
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
    s = Scene('quarry', (196, 130, 526, 350), (1, .92, .92)); s.put(cut('s-ogre-reel'), 256, 206, m=True)
    s.arc((54, 74, 214, 212), 95, 215, (190, 220, 205), 4, 190).arc((62, 80, 208, 206), 105, 205, (255, 255, 255), 2, 150)
    s.put(cut('vex-draw'), 88, 200, m=True).put(cut('vax-lunge'), 172, 180)
    s.lines([((216, 126), (224, 116)), ((224, 134), (236, 130)), ((222, 146), (233, 150))], (255, 250, 200), 3)
    return s.dust(.62, .6).edge(.35), 5

@scene
def s1_23():
    s = Scene('wall', light=(1, .9, .9)); s.glow(208, 230, 170, (150, 30, 30), .55, 8); s.put(cut('naga'), 208, 474, light=(1.05, .98, .98), w=190)
    s.mist(lambda u, v: .85 * np.clip(1 - abs(v - .76) / .12, 0, 1), (138, 128, 130), .6, seed=3); k = .66
    for m, d, x, y in (('Keyleth', 'north', 92, 552), ('Percy', 'north', 330, 552), ('Vax', 'north', 144, 574), ('Vex', 'north', 284, 572), ('Trinket', 'north', 346, 596), ('Scanlan', 'north', 108, 598), ('Grog', 'north', 214, 560)): s.put(small(hero(m, d), k), x, y)
    return s.edge(.3), 4

@scene
def s1_24():
    b = shrink(raw('quarry'), 480 / 624); s = Scene(b, (0, 0, 480, 320), (.9, .82, .86)); s.mood((.72, .68, .76)); s.put(shrink(cut('naga'), .5), 126, 236, light=(.8, .72, .76)); s.put(small(cut('scan-salute'), .8), 226, 286)
    e = recolour(cut('eagle'), []); q = e.load()
    for y in range(e.height):
        for x in range(e.width):
            r, g, bl, a = q[x, y]
            if a and min(r, g, bl) > 95 and max(r, g, bl) - min(r, g, bl) < 60: v = (r + g + bl) / 765; q[x, y] = (int(176 * v), int(112 * v), int(62 * v), 255)
    s.put(e, 356, 212, shade=False); s.lines([((236, 150), (214, 158)), ((240, 166), (222, 178)), ((250, 182), (236, 196))], (255, 255, 255), 2, 170)
    return s.crop((14, 6, 470, 310)).edge(.35), 4

@scene
def s1_25():
    s = Scene('wall', light=(.86, .95, 1.15)); s.mood((.55, .66, .95)); s.glow(208, 280, 300, (110, 160, 255), .6, 10); n = cut('naga-hit'); s.put(n, 208, 474, light=(.98, 1.1, 1.25), w=190); y0 = 474 - n.height
    P = [(262, 566), (318, 520), (296, 440), (190, 452), (232, 388), (168, 340), (206, 290), (196, y0 + 70)]
    s.bolt(P, seed=11, w=4, jag=8, forks=2)
    for i, q in enumerate(((132, y0 + 40), (270, y0 + 46), (122, y0 + 76), (284, y0 + 84))): s.bolt([P[-1], q], seed=4 + i, w=1, forks=1)
    for x, y in P[1:-1]: s.glow(x, y, 32, (200, 225, 255), .8, 5).specks(x, y, 26, 14, [(255, 255, 255), (170, 210, 255)], seed=x, size=(1, 3))
    sc = cut('scan-sing'); s.glow(262, 566, 70, (150, 195, 255), .6, 6).cast(sc, 238, 604, .5, .4).put(sc, 238, 604, light=(1, 1.05, 1.2), shade=False).glow(264, 568, 26, (220, 235, 255), .85, 5).specks(264, 566, 24, 16, [(255, 255, 255), (170, 210, 255)], size=(1, 3))
    return s.edge(.3), 4

@scene
def s1_26():
    s = Scene('quarry', (110, 56, 530, 336), (1, .92, .9)); n = turn(cut('naga-hit'), 90); s.put(n, 222, 186, light=(.8, .74, .78), w=230); m = cut('scan-sing').getchannel('A')
    b = Image.new('RGBA', m.size, (26, 12, 10, 0)); b.putalpha(m.point(lambda v: 235 if v else 0)); r = Image.new('RGBA', (m.width + 4, m.height + 4)); e = Image.new('RGBA', m.size, (214, 150, 70, 0)); e.putalpha(m.point(lambda v: 210 if v else 0))
    for dx, dy in ((1, 2), (3, 2), (2, 1), (2, 3)): r.alpha_composite(e, (dx, dy))
    r.alpha_composite(b, (2, 2)); s.over(r, (232, 82))
    s.dust(.45, .45)
    for a, d, x, y in (('Vex', 'south-east', 36, 216), ('Grog', 'south-east', 92, 226), ('Percy', 'south-west', 344, 218), ('Keyleth', 'south-west', 386, 226)): s.put(hero(a, d), x, y, light=(.86, .78, .78))
    s.put(cut('F-pat'), 222, 268, w=160)
    return s.edge(.3), 4

if __name__ == '__main__':
    for n in sys.argv[1:] or SC: s, k = SC[n](); s.save(n, k)
