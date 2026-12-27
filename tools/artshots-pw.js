#!/usr/bin/env node
// tools/artshots.sh by Playwright, all views in one browser, several pages at once (the cloud).
//   node tools/artshots-pw.js ROUND [view...]     views from assets/wip/artpass/spots.txt, or place:x,y given outright,
//                                                 or town:Name, a site's whole plan with two squares round it (its map alone)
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
const views = want.length ? want.map((v) => { if (/^town:/.test(v)) return [v.replace(':', '-').toLowerCase(), v.slice(5)]; const m = /^(\w+):(\d+),(\d+)$/.exec(v); const s = spots.find((q) => q[0] === v); if (!m && !s) throw new Error('no view ' + v); return m ? [`${m[1]}-${m[2]}-${m[3]}`, m[1], m[2], m[3]] : s; }) : spots;
const out = path.join(root, 'assets/wip/artpass/shots', round); fs.mkdirSync(out, { recursive: true });
const up = () => new Promise((res) => http.get('http://localhost:8765/index.html', (r) => { r.resume(); res(r.statusCode === 200); }).on('error', () => res(false)));
(async () => {
  let server = null;
  if (!(await up())) { server = spawn('python3', ['-m', 'http.server', '8765'], { cwd: root, stdio: 'ignore' }); for (let i = 0; i < 30 && !(await up()); i++) await new Promise((r) => setTimeout(r, 200)); }
  const browser = await chromium.launch(); const todo = views.slice();
  const hour = process.env.HOUR ? process.env.HOUR.split(':').map(Number) : null;
  // A town may lie over several places, and a view stops a few squares past its own: a wide view of each part, joined.
  // (an odd number of squares across and down, so the camera's corner falls on a square's)
  const ready = async (page) => { await page.goto('http://localhost:8765/index.html'); await page.waitForFunction(() => window.BBB && BBB.UI && BBB.UI.Game && BBB.Content.world && Object.keys(BBB.Content.world.places || {}).length, null, { timeout: 30000 }); };
  const town = async (page, name, site, loaded, fresh) => {
    await ready(page);
    const parts = await page.evaluate((site) => Object.entries(BBB.Content.world.places).flatMap(([id, p]) => (p.sites || []).filter((s) => s.name === site).map(({ box: [x, y, w, h] }) => { const x0 = Math.max(0, x - 2), y0 = Math.max(0, y - 2), x1 = Math.min(64, x + w + 2), y1 = Math.min(64, y + h + 2); return { id, x0, y0, w: x1 - x0, h: y1 - y0, dx: x0 - x + 2, dy: y0 - y + 2, W: w + 4, H: h + 4 }; })), site);
    if (!parts.length) throw new Error('no site named ' + site);
    for (const q of parts) {
      await ready(page); fresh();
      await page.evaluate((q) => { const Game = BBB.UI.Game; BBB.UI.noFog = true; BBB.UI.wideView = { cols: q.w | 1, rows: q.h | 1, scale: 4 }; Game.newGame(BBB.World.presetParty()); BBB.Explore.enter(Game.world, q.id, { x: q.x0 + (q.w >> 1), y: q.y0 + (q.h >> 1) }); Game.world.peaceful = true; Game.go('explore'); Game.render(); }, q);
      await page.waitForTimeout(1500); await loaded(); await page.waitForTimeout(1500); await loaded();
      q.png = await page.evaluate(() => document.querySelector('canvas.mapcanvas').toDataURL('image/png'));
    }
    const url = await page.evaluate(async (parts) => {
      const S = 64, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = parts[0].W * S; cv.height = parts[0].H * S;
      for (const q of parts) {
        const im = new Image(); im.src = q.png; await im.decode();
        g.drawImage(im, 0, 0, q.w * S, q.h * S, q.dx * S, q.dy * S, q.w * S, q.h * S);
      }
      return cv.toDataURL('image/png');
    }, parts);
    fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  };
  const work = async () => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +(process.env.SCALE || 1) });
    page.on('pageerror', (e) => console.log('page error: ' + e.message));
    // Every request answered, and none new for a while: Playwright's `networkidle` fires with most pictures still coming.
    let open = 0, last = Date.now(); const now = (d) => () => { open += d; last = Date.now(); };
    page.on('request', now(1)); page.on('requestfinished', now(-1)); page.on('requestfailed', now(-1));
    const loaded = async () => { for (const t0 = Date.now(); Date.now() - t0 < 40000 && !(open <= 0 && Date.now() - last > 700);) await page.waitForTimeout(100); };
    for (let v; (v = todo.shift());) {
      const [name, place, x, y] = v; open = 0;
      if (x == null) { await town(page, name, place, loaded, () => { open = 0; }); continue; }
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
