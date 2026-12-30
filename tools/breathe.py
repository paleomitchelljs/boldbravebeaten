# A breathing idle made from a PixelLab figure's standing views, free: everything above the belt rises one pixel.
#   ~/.venvs/worldsim/bin/python tools/breathe.py FOLDER:ROW...    e.g. Kalazar:41   (ROW: the belt, on the figure's own canvas)
# Writes art/characters/pixellab/FOLDER/Idle/animations/Breathe/<direction>/frame_000-004.png. Run it again after a re-pull.
# art.yaml: idle: {anim: Breathe, frames: 5, pingpong: true}
import os, sys
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'characters', 'pixellab')
D = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east']
for arg in sys.argv[1:]:
    name, row = arg.split(':'); row = int(row); base = f'{A}/{name}/Idle'
    for d in D:
        r = Image.open(f'{base}/rotations/{d}.png').convert('RGBA'); w, h = r.size; g = 1 if r.getbbox()[1] == 0 else 0
        c = Image.new('RGBA', (w + 2 * g, h + 2 * g)); c.paste(r, (g, g)); y = row + g; u = c.copy()       # a pixel of room if the head touches the top
        u.paste((0, 0, 0, 0), (0, 0, c.width, y)); u.paste(c.crop((0, 1, c.width, y)), (0, 0)); u.paste(c.crop((0, y - 1, c.width, y)), (0, y - 1))
        os.makedirs(f'{base}/animations/Breathe/{d}', exist_ok=True)
        for i, k in enumerate((c, c, u, u, u)): k.save(f'{base}/animations/Breathe/{d}/frame_{i:03d}.png')
    print(name, 'Breathe', len(D), 'directions x 5')
