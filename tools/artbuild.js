// Art build (docs/world/ART-PLAN.md B1): makes the derived art listed in assets/world/artbuild.yaml from its sources.
//   node tools/artbuild.js                 rebuild every derived file in place
//   node tools/artbuild.js --check         rebuild into a scratch dir; list files that differ from the committed ones
//   node tools/artbuild.js --only lavarock rebuild the entries whose out or from contains the text
// Python steps run in ~/.venvs/worldsim (Pillow, numpy, scipy).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
require('../src/data/yaml.js');
const Y = globalThis.BBB.Yaml;

const root = path.join(__dirname, '..');
const PY = path.join(os.homedir(), '.venvs/worldsim/bin/python');
const args = process.argv.slice(2);
const check = args.includes('--check');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const recipe = Y.parse(fs.readFileSync(path.join(root, 'assets/world/artbuild.yaml'), 'utf8'));
const scratch = check ? fs.mkdtempSync(path.join(os.tmpdir(), 'artbuild-')) : null;

const steps = {
  purecut: (from, out, e) => [path.join(root, 'tools/purecut.py'), from, out, ...(e.corners ? ['--corners=' + e.corners] : []), ...(e.cols ? ['--cols=' + e.cols] : [])],
};

let built = 0, differ = [];
for (const [set, r] of Object.entries(recipe)) {
  for (const e of r.derive || []) {
    if (only && !(e.out.includes(only) || e.from.includes(only))) continue;
    const step = steps[e.step];
    if (!step) throw new Error(`${set}: ${e.out}: no step "${e.step}"`);
    const from = path.join(root, r.dir, e.from), dest = path.join(root, r.dir, e.out);
    const out = check ? path.join(scratch, set, e.out) : dest;
    fs.mkdirSync(path.dirname(out), { recursive: true });
    execFileSync(PY, ['-I', ...step(from, out, e)], { stdio: ['ignore', 'ignore', 'inherit'] });
    built++;
    if (check && (!fs.existsSync(dest) || !samePixels(out, dest))) differ.push(path.join(r.dir, e.out));
  }
}
console.log(`${built} built${check ? `; ${differ.length} differ from the committed files` : ''}`);
for (const d of differ) console.log('  ' + d);

// Pixel comparison (PNG bytes differ with the encoder even when the pixels match).
function samePixels(a, b) {
  const code = 'import sys\nfrom PIL import Image\na,b=[Image.open(p).convert("RGBA") for p in sys.argv[1:3]]\nprint(int(a.size==b.size and a.tobytes()==b.tobytes()))';
  return execFileSync(PY, ['-I', '-c', code, a, b]).toString().trim() === '1';
}
