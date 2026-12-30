# Every scene on one page, numbered: contact.jpg
import os, json; from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); W, G = 1920, 14; F = ImageFont.load_default(26); ns = sorted(f[:-4] for f in os.listdir(H + '/art')); ims = {n: Image.open(f'{H}/art/{n}.png') for n in ns}
tall = [n for n in ns if ims[n].height > ims[n].width]; sq = [n for n in ns if ims[n].height == ims[n].width]; strip = [n for n in ns if ims[n].width > 2 * ims[n].height]; wide = [n for n in ns if n not in tall + sq + strip]
rows = [sq, tall] + [wide[i:i + 3] for i in range(0, len(wide), 3)] + [strip]; out = []; y = G
for r in rows:
    a = sum(ims[n].width / ims[n].height for n in r); h = int((W - G * (len(r) + 1)) / a); h = min(h, 700); x = int((W - a * h - G * (len(r) - 1)) / 2)
    for n in r: w = int(h * ims[n].width / ims[n].height); out.append((n, x, y, w, h)); x += w + G
    y += h + G
s = Image.new('RGB', (W, y), (24, 22, 26)); d = ImageDraw.Draw(s)
for n, x, y, w, h in out: s.paste(ims[n].resize((w, h), Image.LANCZOS), (x, y)); d.rectangle((x, y, x + 62, y + 34), fill=(24, 22, 26)); d.text((x + 6, y + 2), n, fill=(240, 220, 170), font=F)
s.save(H + '/contact.jpg', quality=88); print(s.size)
