/* Overlays: the character sheet with its paper doll, the pack, journal, standing, menu, map and notices. */
(function (G) {
  'use strict';
  const UI = G.UI;
  const { h, bar, toast } = UI;
  const C = G.Character;
  const World = G.World;
  const Items = G.Items;
  const Equip = G.Equip;

  UI.Overlays = UI.Overlays || {};

  const shell = (title, body, close, wide) => h('div', { class: `modal game-modal ${wide === true ? 'wide' : wide || ''}`, role: 'dialog', 'aria-modal': 'true', onclick: (e) => e.stopPropagation() },
    h('div', { class: 'row spread' }, h('h2', null, title), UI.ibtn('close', 'Close', close, { size: 14 })), body);

  // ---- Pack ------------------------------------------------------------------------------------------------------------
  UI.Overlays.pack = function (game, o) {
    const w = game.world;
    const members = World.living(w);
    const target = o.target && w.chars[o.target] ? o.target : (members[0] && members[0].id);
    const tc = w.chars[target];
    const close = () => game.closeOverlay();
    const S = w.supplies;
    const goodRows = Object.entries(w.pack.goods).map(([id, n]) => {
      const g = World.goodDef(id);
      const usable = g.kind === 'potion' || g.kind === 'book' || g.kind === 'oil' || (g.kind === 'supply' && g.use);
      const wpn = g.kind === 'oil' && C.wieldedWeapon(tc);
      const verb = g.kind === 'book' && g.text ? 'Read' : g.kind === 'oil' ? (wpn ? `Oil ${tc.name}'s ${G.Items.itemName(wpn)}` : `${tc.name}: no weapon`) : 'Use on ' + tc.name;
      return h('div', { class: 'ledger-row' }, UI.Bits.goodLine(`${g.name}${n > 1 ? ' ×' + n : ''}`, g),
        g.kind === 'trinket' ? h('span', { class: 'small muted', title: 'Put it on from a worn slot on the character sheet' }, 'worn') : usable ? h('button', { class: 'small', disabled: g.kind === 'oil' && !wpn, onclick: () => { const r = G.Town.useGood(w, id, tc); if (r.ok && g.kind === 'book' && g.text) { game.openOverlay('text', { title: g.name, text: r.lines[0] }); game.render(); return; } toast(r.ok ? r.lines[0] || 'Done' : r.reason); game.openOverlay('pack', o); game.render(); } }, verb) : null);
    });
    const useSupply = ['repair_kit'].filter((id) => World.goodCount(w, id) > 0).map((id) => {
      const g = World.goodDef(id);
      return h('div', { class: 'ledger-row' }, UI.Bits.goodLine(`${g.name} ×${World.goodCount(w, id)}`, g), h('button', { class: 'small', onclick: () => { const r = G.Town.useGood(w, id, tc); toast(r.ok ? r.lines[0] : r.reason); game.openOverlay('pack', o); game.render(); } }, 'Use on ' + tc.name));
    });
    const equipTo = (it) => {
      // An armor piece takes every slot it covers at once: one button.
      const slots = it.kind === 'armor' ? Equip.fits(it).slice(0, 1) : Equip.fits(it);
      return h('div', { class: 'row' }, slots.map((s) => h('button', { class: 'small', disabled: !Equip.canEquip(tc, it, s).ok, onclick: () => { const r = Equip.equip(w, tc, it, s); if (!r.ok) toast(r.reason); game.openOverlay('pack', o); game.render(); } }, `${Equip.slotList().find((x) => x[0] === s)[1]}`)));
    };
    const gear = w.pack.gear.map((it) => h('div', { class: 'ledger-row' }, UI.Bits.itemLine(it), equipTo(it)));
    const comps = Object.entries(S.components).filter(([, n]) => n > 0).map(([id, n]) => `${World.goodDef(id).name} ×${n}`);
    return shell('Pack', h('div', { class: 'stack' },
      h('div', { class: 'row spread' }, h('span', { class: 'gold num big' }, `◈ ${w.gold}`),
        h('label', { class: 'inline' }, h('span', { class: 'label' }, 'For'), h('select', { 'aria-label': 'Character', onchange: (e) => { o.target = e.target.value; game.openOverlay('pack', o); } }, members.map((m) => h('option', { value: m.id, selected: m.id === target }, m.name))))),
      h('section', { class: 'stack tight' }, h('div', { class: 'row' }, h('h3', null, 'Supplies'), UI.tip('Shared, and dealt out when a fight starts. Archers get the arrows.')),
        h('p', { class: 'row supplies' }, [['bandage', S.bandages, 'bandages'], ['arrows', S.arrows, 'arrows'], ['bodkin_arrows', S.bodkins, 'bodkin heads']].map(([g, n, what]) => h('span', { class: 'row tight', title: `${n} ${what}` }, UI.itemIcon(g), h('b', { class: 'num' }, String(n))))), comps.length ? h('p', { class: 'small muted' }, comps.join(', ')) : null),
      gear.length ? h('section', { class: 'stack tight' }, h('h3', null, 'Spare gear'), gear) : null,
      goodRows.length || useSupply.length ? h('section', { class: 'stack tight' }, h('h3', null, 'Goods'), useSupply, goodRows) : null,
      !gear.length && !goodRows.length ? h('p', { class: 'muted' }, 'Nothing else in the pack.') : null), close, true);
  };

  // ---- Journal -----------------------------------------------------------------------------------------------------------
  function learned(w) {
    const out = [];
    for (const [nid, n] of Object.entries(G.Content.world.npcs)) {
      for (const t of n.topics || []) {
        if (t.kind !== 'info' && !(t.sets && t.sets.length)) continue;
        const ps = w.npcs[nid];
        const known = (t.sets || []).length ? t.sets.every((f) => w.flags[f]) : false;
        if (known) out.push({ who: n.name, label: t.label, text: t.text });
      }
    }
    return out;
  }

  UI.Overlays.journal = function (game, o) {
    const w = game.world;
    const tab = o.tab || 'quests';
    const Q = G.Content.world.quests;
    const close = () => game.closeOverlay();
    const quests = Object.entries(w.quests);
    const q = (filter) => quests.filter(([, st]) => filter(st));
    const questView = ([id, st]) => {
      const d = Q[id];
      return h('div', { class: 'quest' }, h('b', null, d.name), h('p', { class: 'small muted' }, d.summary),
        st.done ? h('p', { class: 'small' }, '✓ Complete') : st.failed ? h('p', { class: 'small', style: { color: 'var(--warn)' } }, 'Closed: you took the other side.') : h('p', { class: 'small' }, '→ ' + d.stages[st.stage].text),
        !st.done && !st.failed && d.reward ? h('p', { class: 'small muted' }, 'Reward: ' + [d.reward.gold ? d.reward.gold + ' gold' : null, d.reward.xp ? d.reward.xp + ' XP' : null].filter(Boolean).join(', ')) : null);
    };
    const tabBtn = (id, label) => h('button', { class: `tab ${tab === id ? 'active' : ''}`, onclick: () => { o.tab = id; game.openOverlay('journal', o); } }, label);
    let body;
    if (tab === 'quests') {
      const active = q((s) => !s.done && !s.failed), done = q((s) => s.done), failed = q((s) => s.failed);
      body = h('div', { class: 'stack' }, active.length ? active.map(questView) : h('p', { class: 'muted' }, 'No open quests. People in town have work, if they like you enough.'),
        done.length ? h('details', null, h('summary', null, `Completed (${done.length})`), done.map(questView)) : null,
        failed.length ? h('details', null, h('summary', null, `Closed (${failed.length})`), failed.map(questView)) : null);
    } else if (tab === 'known') {
      const k = learned(w);
      body = k.length ? h('div', { class: 'stack' }, k.map((x) => h('div', { class: 'quest' }, h('b', null, x.who), h('p', { class: 'small muted' }, x.label), h('p', { class: 'small' }, x.text)))) : h('p', { class: 'muted' }, 'Nothing learned yet. Knowledge is power here: ask around.');
    } else {
      body = h('div', { class: 'gamelog tall' }, w.log.slice(-80).reverse().map((l) => h('p', { class: 'l ' + l.cls }, `Day ${l.day}: ${l.text}`)));
    }
    return shell('Journal', h('div', { class: 'stack' }, h('p', { class: 'small muted' }, G.Calendar.describe(w)), h('div', { class: 'tabs' }, tabBtn('quests', 'Quests'), tabBtn('known', 'What you know'), tabBtn('log', 'Log')), body), close);
  };

  // ---- Standing --------------------------------------------------------------------------------------------------------------
  // Only the factions the party knows of (Factions.known): one it has only heard of is a name and a standing.
  UI.Overlays.factions = function (game) {
    const w = game.world;
    const defs = G.Factions.defs();
    const close = () => game.closeOverlay();
    const track = (v) => h('div', { class: 'track wide' }, h('span', { class: 'mark', style: { left: ((v + 100) / 2) + '%' } }), h('span', { class: 'zero' }));
    const rep = (label, v, hint) => h('div', { class: 'stack tight' }, h('div', { class: 'row spread' }, h('b', { title: hint }, label), h('span', { class: 'num' }, v)), bar(v, 100));
    const known = Object.entries(defs).filter(([id]) => id !== 'wilds' && G.Factions.known(w, id));
    const names = (ids) => (ids || []).filter((x) => defs[x] && G.Factions.known(w, x)).map((x) => defs[x].name).join(', ');
    return shell('Standing', h('div', { class: 'stack' },
      h('div', { class: 'grid-2' },
        rep('Renown', w.rep.renown, 'Your good name. Moral and starstruck people respond to it.'),
        rep('Notoriety', w.rep.notoriety, 'Your name for violence. The fearful yield to it; the moral shun it.')),
      known.length ? null : h('p', { class: 'muted' }, 'Nobody knows you yet.'),
      known.map(([id, f]) => {
        const v = G.Factions.standing(w, id), met = G.Factions.known(w, id) === 'met';
        const friends = names(f.allies), foes = names(f.enemies);
        return h('div', { class: 'faction panel stack tight' },
          h('div', { class: 'row spread' }, h('b', { title: met ? [f.blurb, friends && 'Friends: ' + friends, foes && 'Foes: ' + foes].filter(Boolean).join('\n') : null }, f.name), h('span', { class: 'chip' }, `${G.Factions.tier(w, id)} · ${v > 0 ? '+' : ''}${v}`)),
          track(v),
          met && G.Factions.rank(w, id) ? h('p', { class: 'small' }, 'Rank: ' + G.Factions.rank(w, id)) : null,
          met && (f.perks || []).length ? h('div', { class: 'small stack tight' }, f.perks.map(([min, text]) => h('span', { style: { opacity: v >= min ? 1 : 0.5 } }, `${v >= min ? '✓' : '○'} ${text} (${min}+)`))) : null);
      })), close, true);
  };

  // ---- Menu ------------------------------------------------------------------------------------------------------------------------
  // Where the share sheet takes files (an iPhone; there "Save to Files" keeps it), use it: in a home-screen app a
  // download link opens a preview with no way back to the game.
  async function download(name, text) {
    const file = globalThis.File && new File([text], name, { type: 'application/json' });
    const touch = globalThis.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (touch && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 1000);
  }

  UI.Overlays.menu = function (game, o) {
    const w = game.world;
    const close = () => game.closeOverlay();
    const slots = G.Save.list().filter((s) => ['1', '2', '3'].includes(s.slot));
    // Who the player runs in a fight (Battle.manual), changed at any time, mid-fight too.
    const modeBtn = (mode, label, title) => {
      const on = (mode === 'turn') === G.Battle.turnMode(w);
      return h('button', { class: 'mode-btn' + (on ? ' selected' : ''), 'aria-pressed': on ? 'true' : 'false', title, onclick: () => { G.Battle.setMode(w, mode); game.save(); game.render(); } }, label);
    };
    return shell('Menu', h('div', { class: 'stack' },
      h('section', { class: 'stack tight' }, h('h3', null, 'Save'),
        slots.map((s) => h('div', { class: 'row spread' }, h('span', null, `Slot ${s.slot}: ${s.info ? s.info.place + ', day ' + s.info.day : 'empty'}`),
          h('button', { class: 'small', onclick: () => { toast(G.Save.write(s.slot, w) ? 'Saved' : 'Could not save'); game.openOverlay('menu'); } }, 'Save here'))),
        h('p', { class: 'small muted' }, 'The game also saves itself (the autosave slot) when you rest, go to another place, or put the app away.')),
      h('section', { class: 'stack tight' }, h('h3', null, 'Keep a copy'),
        h('div', { class: 'row' }, h('button', { onclick: () => download(`bbb-day${w.day}.json`, G.Save.serialize(w)) }, 'Export save file'))),
      h('section', { class: 'stack tight' }, h('h3', null, 'Play'),
        h('label', { class: 'inline', for: 'hero-mode', title: 'The party hits harder, takes less from each blow and gets its breath back faster. No one in it can die: a blow that would kill knocks them out instead.' },
          h('input', { id: 'hero-mode', type: 'checkbox', checked: !!w.hero, onchange: (e) => { w.hero = e.target.checked; World.syncHero(w); game.save(); toast(w.hero ? 'Hero mode on' : 'Hero mode off'); } }), 'Hero mode (easier: no one in the party can die)'),
        h('div', { class: 'row', role: 'group', 'aria-label': 'Fights' }, h('span', { class: 'label' }, 'Fights'),
          modeBtn('single', 'Single character', 'You play one hero; everyone else acts in real time between your turns.'),
          modeBtn('turn', 'Turn mode', 'You play every hero, turn by turn.')),
        h('button', { onclick: () => game.openOverlay('orders') }, 'Reaction orders')),
      h('section', { class: 'stack tight' }, h('h3', null, 'Other'),
        h('div', { class: 'row' },
          h('button', { onclick: () => { game.save(); game.closeOverlay(); game.go('title'); } }, 'Save and go to title'),
          h('a', { class: 'button', href: 'bench.html' }, 'Test bench'),
          h('button', { class: game.debug ? 'selected' : '', onclick: () => { game.debug = !game.debug; try { localStorage.setItem('bbb-debug', game.debug ? '1' : ''); } catch (e) { /* none */ } game.openOverlay('menu'); toast(game.debug ? 'Debug tools on' : 'Debug tools off'); } }, game.debug ? 'Debug tools: on' : 'Debug tools: off')),
        game.debug ? debugTools(game) : null)), close);
  };

  function debugTools(game) {
    const w = game.world;
    const places = G.Content.world.places;
    const items = Object.keys(G.Content.world.items.goods);
    const refresh = () => { game.save(); game.render(); game.openOverlay('menu'); };
    return h('div', { class: 'panel stack tight debug' },
      h('b', null, 'Debug'),
      h('div', { class: 'row' },
        h('button', { class: 'small', onclick: () => { w.gold += 500; refresh(); } }, '+500 gold'),
        h('button', { class: 'small', onclick: () => { World.grantXP(w, 200); refresh(); } }, '+200 XP'),
        h('button', { class: 'small', onclick: () => { for (const c of World.living(w)) { c.stamina = C.maxStamina(c); C.healAll(c); c.status = C.freshStatus(); } refresh(); } }, 'Heal all'),
        h('button', { class: w.peaceful ? 'small selected' : 'small', title: 'Foes ignore the party and can be walked through; traps do not spring; no one comes while you camp', onclick: () => { w.peaceful = !w.peaceful; toast(w.peaceful ? 'No fights: foes and traps leave you alone' : 'Fights back on'); refresh(); } }, w.peaceful ? 'No fights: on' : 'No fights: off'),
        h('button', { class: 'small', onclick: () => { if (w.explore) { const ms = World.mapState(w, w.place); const g = G.Explore.here(w); for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) ms.seen[x + ',' + y] = 1; } refresh(); } }, 'Reveal map')),
      h('div', { class: 'row' },
        h('select', { id: 'dbg-place', 'aria-label': 'Go to' }, Object.entries(places).map(([id, p]) => h('option', { value: id }, p.name))),
        h('button', { class: 'small', onclick: () => { const id = document.getElementById('dbg-place').value; if (places[id].kind === 'town') { G.Explore.leave(w, id); game.closeOverlay(); game.go(w.explore ? 'explore' : 'town'); } else { G.Explore.enter(w, id, '<'); game.closeOverlay(); game.go('explore'); } } }, 'Teleport')),
      h('div', { class: 'row' },
        h('select', { id: 'dbg-item', 'aria-label': 'Item' }, items.map((id) => h('option', { value: id }, G.World.goodDef(id).name))),
        h('button', { class: 'small', onclick: () => { World.addGood(w, document.getElementById('dbg-item').value, 1); refresh(); } }, 'Give')),
      h('div', { class: 'row' },
        h('select', { id: 'dbg-fac', 'aria-label': 'Faction' }, Object.entries(G.Factions.defs()).map(([id, f]) => h('option', { value: id }, f.name))),
        h('button', { class: 'small', onclick: () => { G.Factions.change(w, document.getElementById('dbg-fac').value, 20); refresh(); } }, '+20'),
        h('button', { class: 'small', onclick: () => { G.Factions.change(w, document.getElementById('dbg-fac').value, -20); refresh(); } }, '−20')),
      h('div', { class: 'row' },
        h('select', { id: 'dbg-mon', 'aria-label': 'Monster' }, Object.entries(G.Enemies.MONSTERS).map(([id, m]) => h('option', { value: id }, m.name))),
        h('button', { class: 'small', onclick: () => { const id = document.getElementById('dbg-mon').value; game.closeOverlay(); game.startBattle({ name: 'Test fight', foes: [{ monster: id }] }); } }, 'Fight it'),
        h('button', { class: 'small', onclick: async () => { const id = document.getElementById('dbg-mon').value; G.Battle.start(w, { name: 'Test fight', foes: [{ monster: id }] }); await G.Auto.battle(w); const r = G.Battle.finish(w); toast(r.result); refresh(); } }, 'Auto-resolve')));
  }

  // ---- Map, text, loot ---------------------------------------------------------------------------------------------------------------------
  // The map: here (the place, as seen) and the world (every overworld region visited, one pixel a square).
  UI.Overlays.map = function (game, o) {
    o = o || {};
    const close = () => game.closeOverlay();
    const w = game.world;
    const tab = o.tab || (w.explore ? 'here' : 'world');
    const tabBtn = (id, label) => h('button', { class: `tab ${tab === id ? 'active' : ''}`, onclick: () => { o.tab = id; game.openOverlay('map', o); } }, label);
    const tabs = h('div', { class: 'tabs' }, w.explore ? tabBtn('here', 'Here') : null, tabBtn('world', 'World'));
    if (tab === 'world') return shell('The world', h('div', { class: 'stack' }, tabs, worldMap(w)), close, true);
    const g = G.Explore.here(w), ms = World.mapState(w, w.place), ex = w.explore;
    const mv = UI.MapView.create({ cols: g.w, rows: g.h, scale: 2, label: 'Map of what you have seen', scene: () => ({
      w: g.w, h: g.h, origin: { x: 0, y: 0 }, cell: (x, y) => G.Explore.peek(w, x, y), seen: (x, y) => !!ms.seen[x + ',' + y],
      actors: [Object.assign({ id: 'me', x: ex.x, y: ex.y, size: 1 }, UI.Sprites.look(World.active(w)[0]), { size: 1, ring: 'rgba(255,255,255,0.85)' })], marks: [], hoverable: false }) });
    mv.start();
    return shell(G.Explore.place(w).name, h('div', { class: 'stack' }, tabs, h('div', { class: 'mapfull' }, mv.el)), close, true);
  };

  // The overworld's regions and the frame they fill: the first row and column, how many of each, a region's squares.
  function worldFrame() {
    const regions = Object.entries(G.Content.world.places).filter(([, p]) => p.world && p.open && p.map);
    if (!regions.length) return null;
    const R = regions.map(([, p]) => p.world[0]), C = regions.map(([, p]) => p.world[1]);
    const r0 = Math.min(...R), c0 = Math.min(...C), g0 = G.Explore.grid(regions[0][0]);
    return { regions, r0, c0, rows: Math.max(...R) - r0 + 1, cols: Math.max(...C) - c0 + 1, RW: g0.w, RH: g0.h };
  }
  UI.worldFrame = worldFrame;

  // A region drawn square by square in its grounds' colours (tileset terrain colours; buildings a roof red, rock grey).
  const regionArt = {};
  function regionCanvas(id) {
    const p = G.Content.world.places[id], g = G.Explore.grid(id);
    const key = id + '|' + g.key.length;
    if (regionArt[id] && regionArt[id].key === key) return regionArt[id].cv;
    const ts = p.look && p.look.tileset ? UI.Tilemap.tileset(p.look.tileset) : null;
    const colorOf = (gr) => (gr && ts && ts.terrains[gr.tile] && ts.terrains[gr.tile].color) || (gr && gr.color) || '#4a6a34';
    const cv = document.createElement('canvas'); cv.width = g.w; cv.height = g.h;
    const ctx = cv.getContext('2d');
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      const ch = g.rows[y][x], gr = G.Explore.groundOf(ch), def = g.legend[ch];
      let c;
      if (ch === '#' || ch === ' ') c = '#55554f';
      else if (gr) c = colorOf(gr);
      else if (def && def.kind === 'prop' && def.solid !== false && (def.sprite === 'none' || String(((ts && ts.props[def.sprite]) || [])[0] || '').includes('towns/'))) c = '#8a4e36';
      else c = colorOf((def && def.on && G.Explore.groundOf(def.on)) || g.under);
      ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1);
    }
    regionArt[id] = { key, cv };
    return cv;
  }

  function worldMap(w) {
    const places = G.Content.world.places;
    const F = worldFrame();
    if (!F) return h('p', { class: 'muted' }, 'No map of the world.');
    const { regions, r0, c0, rows, cols, RW, RH } = F, K = 2;
    const cv = h('canvas', { class: 'worldcanvas', width: cols * RW * K, height: rows * RH * K, 'aria-label': 'Map of the regions you have been to' });
    const caption = h('p', { class: 'small muted' }, ' ');
    if (!cv.getContext) return h('div', { class: 'mapfull' }, cv);
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0b0f12'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingEnabled = false;
    const at = {};
    for (const [id, p] of regions) {
      const x = (p.world[1] - c0) * RW * K, y = (p.world[0] - r0) * RH * K;
      at[(p.world[0] - r0) + ',' + (p.world[1] - c0)] = id;
      if (!w.maps[id]) { ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.strokeRect(x + 0.5, y + 0.5, RW * K - 1, RH * K - 1); continue; }
      ctx.drawImage(regionCanvas(id), x, y, RW * K, RH * K);
    }
    // The party: where it stands outdoors, or the region it went down from.
    const here = places[w.place];
    if (w.explore && here && here.world && here.open) {
      const x = ((here.world[1] - c0) * RW + w.explore.x) * K, y = ((here.world[0] - r0) * RH + w.explore.y) * K;
      ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd34a'; ctx.fillRect(x - 4, y - 4, 8, 8);
    }
    const where = here && here.world && here.open ? here.name : here ? `${here.name} (below ground)` : '';
    caption.textContent = where;
    cv.onmousemove = (e) => {
      const b = cv.getBoundingClientRect(), px = (e.clientX - b.left) * cv.width / b.width, py = (e.clientY - b.top) * cv.height / b.height;
      const id = at[Math.floor(py / (RH * K)) + ',' + Math.floor(px / (RW * K))];
      caption.textContent = id && w.maps[id] ? places[id].name : id ? 'Not yet visited' : where;
    };
    cv.onmouseleave = () => { caption.textContent = where; };
    return h('div', { class: 'stack' }, h('div', { class: 'mapfull' }, cv), caption);
  }

  // o.actions: extra buttons [{label, onclick}] beside Close (the camp's Train).
  UI.Overlays.text = function (game, o) {
    const close = () => game.closeOverlay();
    return shell(o.title || '', h('div', { class: 'stack' }, String(o.text).split('\n').map((p) => h('p', null, p)),
      h('div', { class: 'row' }, (o.actions || []).map((a) => h('button', { onclick: a.onclick }, a.label)), h('button', { class: 'primary', onclick: close }, 'Close'))), close);
  };

  // Standing orders for reactions (src/game/orders.js): one card a hero, set before a fight or in the middle of one.
  UI.Overlays.orders = function (game, o) {
    const w = game.world;
    const O = G.Orders;
    const close = () => game.closeOverlay();
    const heroes = World.party(w).filter((c) => !c.status.dead);
    // Single mode: which hero the player plays (Battle.lead).
    const t = (game.ui.bs && game.ui.bs.app && game.ui.bs.app.state) || w;
    const playBtn = (c) => {
      if (c.control === 'auto' || G.Battle.turnMode(t)) return null;
      const on = G.Battle.lead(t) === c.id;
      return h('button', { class: 'small' + (on ? ' selected' : ''), 'aria-pressed': on ? 'true' : 'false', title: `Play ${c.name} in a fight`,
        onclick: () => { G.Battle.runOnly(t, c.id); game.save(); game.render(); } }, 'Play');
    };
    const card = (c) => {
      const cur = O.of(c);
      const pick = (key) => h('label', { class: 'pick' }, h('span', { class: 'label' }, O.LABELS[key]),
        UI.select(`ord-${c.id}-${key}`, String(cur[key]), O.CHOICES[key].map(([v, t]) => [String(v), t]), (v) => { O.set(c, key, v); game.save(); game.openOverlay('orders', o); }));
      const every = cur.ask === 'every';
      return h('section', { class: 'panel stack tight orders-card' },
        h('div', { class: 'row spread' }, h('h3', null, c.name),
          h('span', { class: 'row' },
            playBtn(c),
            h('button', { class: 'small' + (every ? ' selected' : ''), 'aria-pressed': every ? 'true' : 'false', title: 'A prompt for every blow, every foe that passes', onclick: () => { O.set(c, 'ask', every ? 'matters' : 'every'); game.save(); game.openOverlay('orders', o); } }, 'Ask every time'),
            h('button', { class: 'small', title: 'Back to the party\'s starting orders', onclick: () => { O.reset(c, false); game.save(); game.openOverlay('orders', o); } }, 'Defaults'))),
        h('p', { class: 'small muted' }, O.describe(c) + '.'),
        every ? null : h('div', { class: 'orders-grid' }, ['block', 'parry', 'dodge', 'opportunity', 'ask'].map(pick), cur.ask === 'matters' ? pick('drop') : null));
    };
    return shell('Reaction orders', h('div', { class: 'stack' },
      heroes.map(card)), close, 'wide');
  };

  // Training at camp: the Training Yard's panel, priced for a camp.
  UI.Overlays.train = function (game) {
    const close = () => game.closeOverlay();
    return shell('Training at camp', h('div', { class: 'stack' }, UI.Bits.trainer(game, { name: 'Drill and practice' }, { camp: true }),
      h('button', { class: 'primary', onclick: close }, 'Done')), close, 'wide train');
  };

  // A recruit (start.yaml recruits) asked to join: their word, their kit, and a place for them if one is free.
  UI.Overlays.recruit = function (game, o) {
    const w = game.world, close = () => game.closeOverlay();
    const r = World.recruits(w).find((x) => x.id === o.id);
    if (!r) return shell('Gone', h('p', null, 'They have moved on.'), close);
    const D = G.DATA, { fallen, room } = World.recruitOptions(w);
    const gear = [r.armorItem && (D.ARMOR[r.armorItem.armor] || {}).name, ...(r.weaponItems || []).map((x) => (D.WEAPONS[x.weapon] || {}).name), r.shieldItem && `${(D.SHIELDS[r.shieldItem.shield] || {}).name} shield`].filter(Boolean);
    const join = (replace) => {
      const res = World.recruit(w, r.id, replace);
      if (!res.ok) { toast(res.reason); return; }
      toast(`${res.char.name} joins you.`);
      close();
      game.render();
    };
    const choices = r.canJoin ? fallen.map((f) => h('button', { class: 'primary', onclick: () => join(f.id) }, `Take ${f.name}'s place`)) : [];
    if (room && r.canJoin) choices.push(h('button', { class: 'primary', onclick: () => join(null) }, r.fee && !(r.feeFree && G.Cond.test(w, r.feeFree)) ? `Join us (${r.fee} gold)` : 'Join us'));
    return shell(r.name, h('div', { class: 'stack' },
      h('div', { class: 'row' }, UI.Sprites.portrait({ look: r.look, name: r.name }, 72), r.pitch ? h('p', null, `“${r.pitch}”`) : null),
      h('p', { class: 'small muted' }, `Level ${r.level}. ${gear.join(', ')}.`),
      choices.length ? null : h('p', { class: 'muted' }, r.canJoin ? 'Your company is full. Come back when you need someone.' : `${r.name} will not come yet.`),
      h('div', { class: 'row' }, ...choices, h('button', { onclick: close }, 'Not now'))), close);
  };

  UI.Overlays.loot = function (game, o) {
    const close = () => game.closeOverlay();
    return shell(o.title || 'You find', h('div', { class: 'stack' }, o.lines.length ? h('ul', { class: 'loot-list' }, UI.Bits.tally(o.lines).map((l) => h('li', null, UI.itemIcon(l), l))) : h('p', { class: 'muted' }, 'Nothing but dust.'), h('button', { class: 'primary', onclick: close }, 'Take it')), close);
  };
})(globalThis.BBB);
