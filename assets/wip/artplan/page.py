# ART-PLAN review page: every pilot view with its rounds as buttons over one frame (flip to compare at the same spot),
# the QA numbers, and the notes in notes.html. Images are cropped to the map and embedded as JPEG.
#   ~/.venvs/worldsim/bin/python -I assets/wip/artplan/page.py OUT.html r0 r1 r3 ...
import sys, os, base64, io, json, html
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
out, rounds = sys.argv[1], sys.argv[2:]
LABEL = {'r0': 'Before', 'r1': 'R1 clean edges', 'r3': 'R1 + R3 variation', 'r5': 'R3 + palette', 'r2': 'R2 blending',
         'r6': 'R3 + shape fixes', 'r7': 'R2 + shape fixes'}
NOTE = {'r0': 'Committed art of 2026-12-22, no variation layer.',
        'r1': 'Cut sheets rebuilt ground-pure (tools/purecut.py): no grass lip where a ground meets anything but its own sheet’s lower ground.',
        'r3': 'R1 plus a large-scale light and dark field over the ground (±7% value, slightly warmer where lighter).',
        'r5': 'R3 with every w1 sheet mapped to a 64-colour master palette (pilot copy; not applied).',
        'r2': 'R1 + R3, flat ground drawn by the blending renderer: borders from noise, any pair, no corner sheets (pilot flag).',
        'r6': 'R3 on the regenerated world: knolls under 4 blocks flattened, plan patches smoothed (applied).',
        'r7': 'R2 on the regenerated world.'}
VIEWS = {'seams': 'bz_8_9 29,18: many grounds close together', 'mixed': 'bz_7_8 30,20: the wide view of the audit',
         'ash': 'bz_5_8 9,20: lava rock on ash', 'isdi': 'bz_8_8 33,25: Isdi', 'mesa': 'bz_4_5 43,32: mesa country',
         'saltfort': 'bz_2_7 31,56: salt, fort, coast', 'dread': 'bz_6_6 32,32: Dreadlands steppe', 'savanna': 'bz_7_3 54,50: savanna'}


def crop(im):
    im = im.convert('RGB'); w, h = im.size; px = im.load(); bg = px[5, h - 5]
    busy = lambda p: sum(abs(p[i] - bg[i]) for i in range(3)) > 40
    xs = [x for x in range(w) if busy(px[x, 300])]
    ys = [y for y in range(h) if busy(px[w // 2, y])]
    return im.crop((min(xs) + 4, 62, max(xs) - 4, max(ys) - 60)) if xs and ys else im


def data(im):
    b = io.BytesIO(); im.save(b, 'JPEG', quality=int(os.environ.get('Q', 72))); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()


views = []
for v in VIEWS:
    imgs = {}
    for r in rounds:
        p = os.path.join(here, 'shots', r, v + '.png')
        if os.path.exists(p): imgs[r] = data(crop(Image.open(p)))
    if imgs: views.append((v, imgs))
notes = open(os.path.join(here, 'notes.html')).read() if os.path.exists(os.path.join(here, 'notes.html')) else ''
qa = {}
for k in ('before', 'after'):
    p = os.path.join(here, f'qa-{k}.json')
    if os.path.exists(p): qa[k] = json.load(open(p))

def qa_rows():
    if len(qa) < 2: return ''
    b, a = qa['before'], qa['after']
    rows = [('Transition corners drawn from a cut sheet', f"{b['corners']['cut']:,} of {b['corners']['total']:,}", f"{a['corners']['cut']:,} of {a['corners']['total']:,}"),
            ('Grounds a 16 x 11 view: median, p90, max', f"{b['perView']['median']}, {b['perView']['p90']}, {b['perView']['max']}", f"{a['perView']['median']}, {a['perView']['p90']}, {a['perView']['max']}"),
            ('Ground patches under 8 squares', f"{b['patches']['under']:,} of {b['patches']['total']:,}", f"{a['patches']['under']:,} of {a['patches']['total']:,}"),
            ('One-square necks', f"{b['patches']['necks']:,}", f"{a['patches']['necks']:,}"),
            ('Cliff pieces under 16 squares (stumps)', f"{b['raised']['under']:,}", f"{a['raised']['under']:,}")]
    return '<table class="qa"><thead><tr><th>Measure (tools/artqa.js)</th><th>Before</th><th>After</th></tr></thead><tbody>' + ''.join(
        f'<tr><td>{html.escape(m)}</td><td>{x}</td><td>{y}</td></tr>' for m, x, y in rows) + '</tbody></table>'

buttons = lambda v, imgs: ''.join(f'<button type="button" data-v="{v}" data-r="{r}" aria-pressed="{str(i == 0).lower()}">{html.escape(LABEL.get(r, r))}</button>' for i, r in enumerate(imgs))
sections = ''.join(f'''
<section class="view" id="{v}">
  <header><h3>{v}</h3><p>{html.escape(VIEWS[v])}</p></header>
  <div class="bar" role="group" aria-label="Rounds for {v}">{buttons(v, imgs)}</div>
  <p class="note" data-note="{v}">{html.escape(NOTE.get(next(iter(imgs)), ''))}</p>
  <div class="frame"><img id="img-{v}" alt="{v}, {html.escape(LABEL.get(next(iter(imgs)), ''))}" src="{next(iter(imgs.values()))}"></div>
</section>''' for v, imgs in views)
srcs = json.dumps({v: imgs for v, imgs in views})
page = f'''<title>Art Pilot Review</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@500;700&family=Inter:wght@400;500;600&display=swap">
<style>
/* Layout: one column; each view a framed map shot with its rounds as a button strip above it. */
:root {{ --bg: #eef0ea; --panel: #f8f9f5; --fg: #1d2420; --muted: #5a6660; --line: #cfd5cc; --accent: #6a4fa0; --on: #ffffff;
  --display: "Pixelify Sans", "Courier New", monospace; --body: Inter, system-ui, sans-serif; }}
@media (prefers-color-scheme: dark) {{ :root:not([data-theme="light"]) {{ --bg: #141816; --panel: #1c211e; --fg: #e4e8e2; --muted: #9aa69e; --line: #2e3631; --accent: #b39ddb; --on: #141816; color-scheme: dark; }} }}
:root[data-theme="dark"] {{ --bg: #141816; --panel: #1c211e; --fg: #e4e8e2; --muted: #9aa69e; --line: #2e3631; --accent: #b39ddb; --on: #141816; color-scheme: dark; }}
body {{ background: var(--bg); color: var(--fg); font: 15px/1.55 var(--body); padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); padding-block: 24px 64px; }}
main {{ max-width: 1180px; margin: 0 auto; display: grid; gap: 36px; }}
h1, h2, h3 {{ font-family: var(--display); font-weight: 700; text-wrap: balance; margin: 0; letter-spacing: 0.01em; }}
h1 {{ font-size: 2rem; }} h2 {{ font-size: 1.35rem; margin-bottom: 10px; }} h3 {{ font-size: 1.1rem; }}
.lede {{ max-width: 68ch; color: var(--muted); margin: 8px 0 0; }}
.notes {{ max-width: 78ch; display: grid; gap: 10px; }}
.notes ul {{ margin: 0; padding-left: 20px; display: grid; gap: 6px; }}
.notes code, .note code {{ font-size: 0.9em; }}
.view {{ display: grid; gap: 10px; min-width: 0; }}
.view header {{ display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; }}
.view header p {{ margin: 0; color: var(--muted); font-size: 0.92rem; }}
.bar {{ display: flex; flex-wrap: wrap; gap: 6px; }}
.bar button {{ font: 500 0.85rem var(--body); padding: 6px 12px; border-radius: 6px; border: 1px solid var(--line); background: var(--panel); color: var(--fg); cursor: pointer; }}
.bar button[aria-pressed="true"] {{ background: var(--accent); border-color: var(--accent); color: var(--on); }}
.bar button:focus-visible {{ outline: 2px solid var(--accent); outline-offset: 2px; }}
.note {{ margin: 0; color: var(--muted); font-size: 0.9rem; min-height: 1.5em; }}
.frame {{ overflow-x: auto; border: 1px solid var(--line); border-radius: 4px; background: #0b0d0c; }}
.frame img {{ display: block; max-width: 100%; height: auto; image-rendering: pixelated; }}
.qa {{ border-collapse: collapse; font-variant-numeric: tabular-nums; width: 100%; max-width: 760px; }}
.qa th, .qa td {{ text-align: left; padding: 6px 10px; border-bottom: 1px solid var(--line); }}
.qa th {{ font-weight: 600; color: var(--muted); font-size: 0.85rem; letter-spacing: 0.03em; }}
.tablewrap {{ overflow-x: auto; }}
.hint {{ color: var(--muted); font-size: 0.85rem; margin: 0; }}
</style>
<main>
  <header>
    <h1>Art Pilot Review</h1>
    <p class="lede">Overnight free work on <code>docs/world/ART-PLAN.md</code>, 2026-12-23. Each view shows one spot in every round; flip between rounds with the buttons (or the left and right keys after clicking a view).</p>
  </header>
  <section class="notes">{notes}</section>
  <section><h2>Measures</h2><div class="tablewrap">{qa_rows()}</div></section>
  <section style="display:grid;gap:28px"><h2>Views</h2><p class="hint">Same square, same hour (08:00), fog off.</p>{sections}</section>
</main>
<script>
const SRC = {srcs};
const LABEL = {json.dumps(LABEL)}, NOTE = {json.dumps(NOTE)};
function pick(v, r) {{
  const img = document.getElementById('img-' + v);
  img.src = SRC[v][r]; img.alt = v + ', ' + (LABEL[r] || r);
  document.querySelectorAll('button[data-v="' + v + '"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.r === r)));
  document.querySelector('[data-note="' + v + '"]').textContent = NOTE[r] || '';
}}
document.addEventListener('click', (e) => {{ const b = e.target.closest('button[data-v]'); if (b) pick(b.dataset.v, b.dataset.r); }});
let current = null;
document.querySelectorAll('.view').forEach((s) => s.addEventListener('pointerenter', () => {{ current = s.id; }}));
document.addEventListener('keydown', (e) => {{
  if (!current || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  const rs = Object.keys(SRC[current]), on = document.querySelector('button[data-v="' + current + '"][aria-pressed="true"]');
  const i = rs.indexOf(on ? on.dataset.r : rs[0]), j = (i + (e.key === 'ArrowRight' ? 1 : rs.length - 1)) % rs.length;
  pick(current, rs[j]); e.preventDefault();
}});
</script>
'''
open(out, 'w').write(page)
print(out, f'{len(page) / 1e6:.1f} MB', len(views), 'views')
