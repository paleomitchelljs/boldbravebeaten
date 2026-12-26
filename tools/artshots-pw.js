#!/usr/bin/env node
// tools/artshots.sh by Playwright, all views in one browser, several pages at once (the cloud).
//   node tools/artshots-pw.js ROUND [view...]     views from assets/wip/artpass/spots.txt, or place:x,y given outright
// SIZE=w,h (1280,900), SCALE (1), JOBS (4), HOUR=HH:MM (fog on). Writes assets/wip/artpass/shots/ROUND/NAME.png.
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const { spawn } = require('child_process');
const root = path.join(__dirname, '..');
const [round, ...want] = process.argv.slice(2);
if (!round) { console.error('usage: node tools/artshots-pw.js ROUND [view | place:x,y ...]'); process.exit(2); }
const [w, h] = (process.env.SIZE || '1280,900').split(',').map(Number), jobs = +(process.env.JOBS || 4);
const spots = fs.readFileSync(path.join(root, 'assets/wip/artpass/spots.txt'), 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.trim().split(/\s+/));
const views = want.length ? want.map((v) => { const m = /^(\w+):(\d+),(\d+)$/.exec(v); const s = spots.find((q) => q[0] === v); if (!m && !s) throw new Error('no view ' + v); return m ? [`${m[1]}-${m[2]}-${m[3]}`, m[1], m[2], m[3]] : s; }) : spots;
const out = path.join(root, 'assets/wip/artpass/shots', round); fs.mkdirSync(out, { recursive: true });
const up = () => new Promise((res) => http.get('http://localhost:8765/index.html', (r) => { r.resume(); res(r.statusCode === 200); }).on('error', () => res(false)));
(async () => {
  let server = null;
  if (!(await up())) { server = spawn('python3', ['-m', 'http.server', '8765'], { cwd: root, stdio: 'ignore' }); for (let i = 0; i < 30 && !(await up()); i++) await new Promise((r) => setTimeout(r, 200)); }
  const browser = await chromium.launch(); const todo = views.slice();
  const hour = process.env.HOUR ? process.env.HOUR.split(':').map(Number) : null;
  const work = async () => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +(process.env.SCALE || 1) });
    page.on('pageerror', (e) => console.log('page error: ' + e.message));
    // Every request answered, and none new for a while: Playwright's `networkidle` fires with most pictures still coming.
    let open = 0, last = Date.now(); const now = (d) => () => { open += d; last = Date.now(); };
    page.on('request', now(1)); page.on('requestfinished', now(-1)); page.on('requestfailed', now(-1));
    const loaded = async () => { for (const t0 = Date.now(); Date.now() - t0 < 40000 && !(open <= 0 && Date.now() - last > 700);) await page.waitForTimeout(100); };
    for (let v; (v = todo.shift());) {
      const [name, place, x, y] = v; open = 0;
      await page.goto('http://localhost:8765/index.html');   // a fresh page each view: a second new game in one page draws nothing
      await page.waitForFunction(() => window.BBB && BBB.UI && BBB.UI.Game && BBB.Content.world && Object.keys(BBB.Content.world.places || {}).length, null, { timeout: 30000 });
      await page.evaluate(({ place, x, y, hour }) => { const Game = BBB.UI.Game; BBB.UI.noFog = !hour; Game.newGame(BBB.World.presetParty()); BBB.Explore.enter(Game.world, place, { x, y }); Game.world.peaceful = true; if (hour) Game.world.minutes = Math.floor(Game.world.minutes / 1440) * 1440 + hour[0] * 60 + hour[1]; Game.go('explore'); Game.render(); }, { place, x: +x, y: +y, hour });
      await page.waitForTimeout(500); await loaded(); await page.waitForTimeout(400);
      const file = path.join(out, name + '.png');
      for (let t = 0; t < 4; t++) { await page.screenshot({ path: file }); if (fs.statSync(file).size > w * h / 6) break; await page.waitForTimeout(1500); }   // not drawn yet: again
    }
    await page.close();
  };
  await Promise.all(Array.from({ length: Math.min(jobs, views.length) }, work));
  await browser.close(); if (server) server.kill();
  console.log(`${views.length} views in ${path.relative(root, out)}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
