# Zone props (docs/world/ZONES.md): raw create_map_object pngs here -> muted (saturation, value), cropped, packed in a
# row into art/worldtiles/w1/zone-props.png; prints the tileset sprite lines.
#   ~/.venvs/worldsim/bin/python assets/wip/zones/objects/pack.py
import colorsys, os
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__))
SAT = {'ember_mound': 0.9, 'steam_vent': 0.9, 'lava_spire': 0.85, 'bloom_tree': 0.6, 'hill_tree': 0.6, 'feer_tree': 0.65,
       'shipwreck': 0.5, 'haystack': 0.6, 'mushrooms': 0.7, 'ej_giant': 0.7, 'fay_giant': 0.7}
names = [l.split()[0] for l in open(f'{D}/ids.txt') if l.strip()]
ims = []
for n in names:
    f = f'{D}/{n}.png'
    if not os.path.exists(f): continue
    im = Image.open(f).convert('RGBA'); im = im.crop(im.getbbox()); px = im.load(); s = SAT.get(n, 0.72)
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            h, sa, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            r, g, b = colorsys.hsv_to_rgb(h, sa * s, v * 0.96)
            px[x, y] = (round(r * 255), round(g * 255), round(b * 255), a)
    im.save(f'{D}/{n}-muted.png'); ims.append((n, im))
W = sum(im.width + 4 for _, im in ims); H = max(im.height for _, im in ims)
sheet = Image.new('RGBA', (W, H)); x = 0
for n, im in ims:
    sheet.paste(im, (x, 0)); print(f'    {n}: [zone-props.png, {x}, 0, {im.width}, {im.height}]'); x += im.width + 4
sheet.save('art/worldtiles/w1/zone-props.png')
