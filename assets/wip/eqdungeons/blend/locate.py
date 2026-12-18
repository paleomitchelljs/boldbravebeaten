# Door square from the marker shot: the marker (door_cistern, feet at the square's bottom, centred) differs from the
# clean shot; its bbox bottom is the square's bottom, its centre the square's centre. Crops the clean ground:
# 192 x 192, the square's centre at x 96, its bottom at y 160 (half a square below in the crop).
#   ~/.venvs/worldsim/bin/python assets/wip/eqdungeons/blend/locate.py name...
import sys, os
from PIL import Image, ImageChops
B = os.path.dirname(os.path.abspath(__file__))
for n in sys.argv[1:]:
    a = Image.open(f'{B}/raw/{n}-none.png').convert('RGB'); b = Image.open(f'{B}/raw/{n}-door_cistern.png').convert('RGB')
    d = ImageChops.difference(a, b).convert('L').point(lambda v: 255 if v > 40 else 0)
    # only the band above the party (the party stands two squares south, at the canvas's middle)
    band = Image.new('L', d.size, 0); band.paste(255, (96 + 4 * 64, 60, 96 + 13 * 64, 60 + 3 * 64))
    d = ImageChops.multiply(d, band)
    bb = d.getbbox()
    cx = (bb[0] + bb[2]) // 2; bottom = bb[3]
    # snap to the 64 grid of the map canvas (its left edge at x 96, top at y 60 in a 1280 x 900 shot)
    col = round((cx - 32 - 96) / 64); sq_left = 96 + col * 64
    row = round((bottom - 64 - 60) / 64); sq_top = 60 + row * 64
    crop = a.crop((sq_left - 64, sq_top - 96, sq_left + 128, sq_top + 96))
    crop.save(f'{B}/{n}-ground.png')
    # the scene round it for the inpainter (at most 3x the crop): 576 wide, the canvas's full height
    cx0 = min(max(96, sq_left - 64 - 192), 96 + 1088 - 576)
    a.crop((cx0, 60, cx0 + 576, 636)).save(f'{B}/{n}-context.png')
    open(f'{B}/{n}-box.txt', 'w').write(f'{sq_left - 64 - cx0} {sq_top - 96 - 60}\n')
    print(n, 'marker bbox', bb, 'square', sq_left, sq_top)
