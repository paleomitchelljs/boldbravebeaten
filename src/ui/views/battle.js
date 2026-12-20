/* Battle view: setup, the map, declarations, resolution, loot. */
(function (G) {
  'use strict';
  const UI = G.UI;
  const { h, num, bar, toast, initials } = UI;
  const C = G.Character;
  const Combat = G.Combat;
  const Items = G.Items;
  const D = G.DATA;

  // A mark for each kind of terrain on the map.
  const TILE_GLYPH = { stoneWall: '■', iceWall: '▦', brambleWall: '✶', forceWall: '▫', fireWall: '▲', windWall: '≋', stormWall: 'ϟ', hot: '♨', ice: '≈', charged: 'ϟ', winds: '~', rough: '∴', brambles: '✶', pit: '◯', rune: 'ᚱ', trap: '⚠' };

  function bui(app) {
    return app.ui.battle || (app.ui.battle = { mode: null, pending: null, placeSel: null, lootTo: '', removeDefeated: true });
  }

  // The AI runs a fighter set to auto, and every hero on autopilot (Battle.aiRuns).
  function aiControlled(app, c) {
    if (!app.state.settings.aiEnemies) return false;
    return c.control === 'auto' || !!(G.Battle && G.Battle.aiRuns && G.Battle.aiRuns(app.state, c));
  }

  function occupantAt(enc, chars, x, y) {
    let best = null;
    for (const id of enc.ids) {
      const p = enc.pos[id];
      if (!p || p.x !== x || p.y !== y) continue;
      if (!best || (C.isActive(chars[id]) && !C.isActive(chars[best]))) best = id;
    }
    return best;
  }

  // ---- Setup -------------------------------------------------------------
  function setupView(app) {
    const s = app.state;
    const all = s.order.map((id) => s.characters[id]).filter((c) => !c.status.dead);
    const su = app.ui.battleSetup || (app.ui.battleSetup = {});
    if (!su.picked) {
      su.picked = {};
      all.forEach((c) => { if (C.isActive(c)) su.picked[c.id] = true; });
    }
    su.w = su.w || 10;
    su.h = su.h || 7;
    const picked = all.filter((c) => su.picked[c.id]);
    const sides = new Set(picked.map((c) => c.side));
    const row = (c) => h('label', { class: 'row small', for: 'pick-' + c.id, style: { gap: '8px' } },
      h('input', { id: 'pick-' + c.id, type: 'checkbox', checked: !!su.picked[c.id], onchange: (e) => { su.picked[c.id] = e.target.checked; app.render(); } }),
      h('span', { class: 'chip ' + (c.side === 'party' ? 'party' : 'enemy') }, 'L' + c.level),
      h('span', null, c.name), h('span', { class: 'muted' }, UI.Cards.gearLine(c)),
      !C.isActive(c) ? h('span', { class: 'chip bad' }, C.collapsed(c) ? 'Collapsed' : 'Unconscious') : null);
    return h('div', { class: 'stack', style: { gap: '20px' } },
      h('div', { class: 'view-head' }, h('div', { class: 'stack tight' }, h('h1', null, 'Battle'),
        h('p', { class: 'muted' }, 'Pick who fights, then place them on the grid. The fight runs on a clock: whoever\'s clock is lowest acts next, one action at a time. Players type in their dice when asked; the platform does the arithmetic.'))),
      h('div', { class: 'grid-2' },
        h('section', { class: 'panel' }, h('h2', null, 'Party'), all.filter((c) => c.side === 'party').map(row)),
        h('section', { class: 'panel' },
          h('div', { class: 'panel-head' }, h('h2', null, 'Enemies'), h('button', { class: 'small', onclick: () => app.go('enemies') }, 'Generate more')),
          all.filter((c) => c.side !== 'party').length ? all.filter((c) => c.side !== 'party').map(row) : h('p', { class: 'muted small' }, 'No enemies on file yet.'))),
      h('section', { class: 'panel' },
        h('div', { class: 'row', style: { alignItems: 'end', gap: '14px' } },
          h('label', { class: 'field', for: 'grid-w' }, h('span', { class: 'label' }, 'Grid width'), num('grid-w', su.w, (v) => { su.w = Math.max(3, Math.min(20, Math.round(v))); app.render(); }, { min: 3, max: 20 })),
          h('label', { class: 'field', for: 'grid-h' }, h('span', { class: 'label' }, 'Grid height'), num('grid-h', su.h, (v) => { su.h = Math.max(2, Math.min(16, Math.round(v))); app.render(); }, { min: 2, max: 16 })),
          h('span', { class: 'small muted', style: { maxWidth: '40ch' } }, 'A narrow grid is a corridor: confined space favors armor. A wide one lets the quick escape and flank.'),
          h('button', { class: 'primary', disabled: sides.size < 2, onclick: () => {
            const enc = Combat.createEncounter('Battle', picked.map((c) => c.id), s.characters, su.w, su.h);
            s.encounter = enc;
            bui(app).mode = 'place';
            app.save(); app.render();
          } }, 'Set up the field')),
        sides.size < 2 ? h('p', { class: 'small muted' }, 'Pick at least one character from each side.') : null));
  }

  // ---- Map ---------------------------------------------------------------
  // What the map should show for the current choice: who can be targeted, where one can cast, the ground; and, whatever
  // the choice, where the one acting can move (a move is made by clicking a square, not chosen as an action).
  function mapState(app, enc, legal) {
    const chars = app.state.characters;
    const ui = bui(app);
    const actor = Combat.currentActor(enc);
    const ghosts = {};
    for (const d of enc.decls) if (d.type === 'move' && !d.done) ghosts[d.to.x + ',' + d.to.y] = true;
    const targets = {};
    if (ui.mode === 'target' && ui.pending) for (const t of ui.pending.targets) targets[t.id] = t;
    let reach = null;
    if (ui.mode !== 'place' && legal && legal.move && actor && chars[actor] && !aiControlled(app, chars[actor])) {
      reach = {};
      const m = legal.move;
      const blocked = {};
      for (const id of enc.ids) {
        if (id === actor || !C.isActive(chars[id])) continue;
        const p = Combat.projectedPos(enc, id);
        blocked[p.x + ',' + p.y] = true;
      }
      // With terrain: walls (and foes) are walked around and rough ground costs more.
      const terrain = G.Terrain && enc.tiles && Object.keys(enc.tiles).length;
      const map = terrain ? G.Terrain.costMap(enc, m.from, chars[actor], null, Combat.foeSquares(enc, chars, chars[actor])) : null;
      for (let y = 0; y < enc.grid.h; y++) for (let x = 0; x < enc.grid.w; x++) {
        const d = Combat.steps(m.from, { x, y });
        const squares = map ? map.cost[map.idx(x, y)] : d;
        if (!isFinite(squares)) continue;
        const need = C.moveTicks(chars[actor], Math.round(squares));
        if (d > 0 && Math.round(squares) <= m.maxSquares && !blocked[x + ',' + y]) reach[x + ',' + y] = need;
      }
    }
    // Casting at a square: those in range with a clear line.
    let castable = null;
    if (ui.mode === 'cast' && ui.pending && legal) {
      castable = {};
      const me = Combat.projectedPos(enc, actor);
      const o = ui.pending.option;
      for (let y = 0; y < enc.grid.h; y++) for (let x = 0; x < enc.grid.w; x++) {
        const d = Combat.dist(me, { x, y });
        if (d < o.minRange || d > o.maxRange) continue;
        if (d >= 2 && G.Terrain && enc.tiles && G.Terrain.lineCheck(enc, me, { x, y }, 'missile').blocked) continue;
        castable[x + ',' + y] = true;
      }
    }
    // Terrain this side can see (hidden runes only by those who laid them).
    const viewer = actor && chars[actor] && !aiControlled(app, chars[actor]) ? chars[actor].side : 'party';
    const ground = {};
    if (G.Terrain && enc.tiles) for (const t of G.Terrain.all(enc)) if (G.Terrain.visible(t.f, viewer)) (ground[t.x + ',' + t.y] || (ground[t.x + ',' + t.y] = [])).push(t);
    const late = () => false; // (no passes: a move lands as it is made)
    return { actor, ghosts, targets, reach, castable, ground, late };
  }

  function mapView(app, enc, legal) {
    const chars = app.state.characters;
    const ui = bui(app);
    const { actor, ghosts, targets, reach, castable, ground, late } = mapState(app, enc, legal);
    const cells = [];
    for (let y = 0; y < enc.grid.h; y++) {
      for (let x = 0; x < enc.grid.w; x++) {
        const id = occupantAt(enc, chars, x, y);
        const key = x + ',' + y;
        const c = id ? chars[id] : null;
        let token = null;
        if (c) {
          const cls = ['token', c.side === 'party' ? '' : 'enemy', C.isActive(c) ? '' : 'down', c.status.dead ? 'dead' : '', c.status.prone ? 'prone' : '',
            id === actor ? 'active' : '', targets[id] ? 'targetable' : '', ui.placeSel === id ? 'active' : ''].join(' ');
          token = h('span', { class: cls, title: c.name }, initials(c.name));
        }
        const canMove = reach && reach[key] != null;
        const canCast = castable && castable[key];
        const g = ground[key] || [];
        const tileCls = g.map((t) => ' tile-' + t.f.kind).join('');
        const glyph = !token && !canMove && g.length ? h('span', { class: 'glyph', 'aria-hidden': 'true' }, TILE_GLYPH[g[g.length - 1].f.kind] || '·') : null;
        cells.push(h('button', {
          class: 'cell' + tileCls + (canMove ? ' can-move' + (late(reach[key]) ? ' late' : '') : '') + (canCast ? ' can-cast' : '') + (ghosts[key] && !c ? ' ghost' : '') + (c ? ' has-token' : ''),
          title: g.length ? g.map((t) => `${t.def.name}${t.f.beats != null ? ` (${t.f.beats} rd)` : ''}`).join(', ') : null,
          'aria-label': (c ? `${c.name} at ${x + 1}, ${y + 1}` : `Square ${x + 1}, ${y + 1}${canMove ? `, move for ${reach[key]} ticks` : ''}`) + (g.length ? ` — ${g.map((t) => t.def.name).join(', ')}` : ''),
          onclick: () => cellClick(app, enc, legal, x, y, id, reach, castable),
        }, token || (canMove ? String(reach[key]) : glyph)));
      }
    }
    return h('div', { class: 'map-wrap' }, h('div', { class: 'map', style: { gridTemplateColumns: `repeat(${enc.grid.w}, auto)`, '--cols': enc.grid.w } }, cells));
  }

  function cellClick(app, enc, legal, x, y, id, reach, castable) {
    const ui = bui(app);
    if (ui.mode === 'cast' && castable && castable[x + ',' + y]) {
      declare(app, enc, { actor: Combat.currentActor(enc), type: 'cast', option: ui.pending.option, at: { x, y } });
      return;
    }
    if (ui.mode === 'place') {
      if (id) ui.placeSel = ui.placeSel === id ? null : id;
      else if (ui.placeSel) { enc.pos[ui.placeSel] = { x, y }; ui.placeSel = null; app.save(); }
      app.render();
      return;
    }
    const actor = Combat.currentActor(enc);
    if (reach && reach[x + ',' + y] != null) {
      declareMove(app, enc, actor, { x, y }, ui.hazardCmd || (ui.hazardCmd = {}), () => app.render());
      return;
    }
    if (ui.mode === 'target' && id && ui.pending.targets.some((t) => t.id === id)) {
      finishTarget(app, enc, id);
      return;
    }
    if (id) openSheet(app, enc, id);
  }

  function finishTarget(app, enc, targetId) {
    const ui = bui(app);
    const actor = Combat.currentActor(enc);
    const p = ui.pending;
    if (p.kind === 'strike') declare(app, enc, { actor, type: 'strike', option: p.option, target: targetId });
    else if (p.kind === 'cast') declare(app, enc, { actor, type: 'cast', option: p.option, target: targetId });
    else declare(app, enc, Object.assign({ actor, type: p.type, target: targetId }, p.option ? { option: p.option } : {}));
  }

  // What the engine needs from the screen: dice, and a reaction from whoever is attacked or
  // passed. Computer-run fighters decide for themselves; players are asked (the host's prompt, or
  // the GM table's pop-up).
  function ioFor(app) {
    return {
      roller: UI.Dice.makeRoller(app),
      onBeat: app.hooks && app.hooks.onBeat ? app.hooks.onBeat : null,
      react: (req, enc, chars) => {
        const c = chars[req.actor];
        if (aiControlled(app, c)) return G.AI.react(enc, chars, req);
        // Standing orders answer for a hero unless the blow is one to ask about (src/game/orders.js).
        const o = G.Orders ? G.Orders.decide(enc, chars, req) : null;
        if (o && !o.ask) { if (o.note) Combat.log(enc, o.note, 'defend'); return o.answer; }
        return app.hooks && app.hooks.react ? app.hooks.react(req, enc, chars) : askReaction(app, req, enc, chars);
      },
    };
  }

  // Take an action: it resolves at once (with any reactions it draws), then the screen redraws.
  async function declare(app, enc, decl) {
    const ui = bui(app);
    if (enc.phase !== 'act' || ui.busy) return;
    ui.busy = true;
    app.render();
    let err;
    const sent = Object.assign({}, decl);
    try { err = await Combat.act(enc, app.state.characters, decl, ioFor(app)); } finally { ui.busy = false; }
    // The last action each fighter took, for the repeat key (R).
    if (!err) (ui.lastDecl || (ui.lastDecl = {}))[decl.actor] = sent;
    // Remember whom each fighter last went for: their next command defaults to them (syncCommand).
    const chars = app.state.characters;
    if (!err && decl.target && chars[decl.target] && chars[decl.actor] && chars[decl.target].side !== chars[decl.actor].side) (ui.lastTarget || (ui.lastTarget = {}))[decl.actor] = decl.target;
    if (err) toast(err);
    else {
      ui.mode = null;
      ui.pending = null;
      if (ui.cmd) { ui.cmd.moveTo = null; ui.cmd.castAt = null; }
    }
    app.save();
    app.render();
  }

  // Wait (an action): until the next thing happens, or just after a named fighter has acted (opts.for).
  async function finishTurn(app, enc, id, opts) {
    const ui = bui(app);
    if (ui.busy) return;
    // Afraid: a step away from what frightens them is owed first (Combat.mustFlee).
    const chars = app.state.characters;
    if (Combat.mustFlee(enc, chars, chars[id])) { toast(`Afraid: first step away from ${Combat.fearSource(enc, chars, chars[id]).name}`); return; }
    ui.busy = true;
    try { await Combat.submit(enc, app.state.characters, Object.assign({ actor: id, type: 'wait' }, opts || {}), ioFor(app)); } finally { ui.busy = false; }
    ui.mode = null;
    ui.pending = null;
    app.save();
    app.render();
  }

  // What an undefended blow would do through the target's armor, for the reaction prompt.
  function blowPreview(enc, chars, req) {
    const d = req.decl || {};
    const atk = chars[d.actor || req.actor], tgt = chars[d.target || req.target];
    const option = d.option || (req.options && req.options[0]);
    if (!atk || !tgt || !option || d.type && d.type !== 'strike') return null;
    const h = Combat.computeHit(atk, tgt, option, { distance: Combat.dist(enc.pos[atk.id], enc.pos[tgt.id]) });
    // The wound: its expected severity (0–3); stamina: winding and heat.
    const wound = Math.round((h.sev || 0) * 10) / 10;
    const stamina = Math.round((h.winding || 0) + (h.stamina || 0));
    // A point against armor (CONFIG.pierce): how often the margin carries it through.
    const point = h.throughP != null && h.throughP < 1 ? ` · ${Math.round((1 - h.throughP) * 100)}% turned` : '';
    const down = h.downP >= 0.005 ? ` · down ${Math.round(h.downP * 100)}%` : '';
    return { wound, stamina, wear: Math.round(h.durLoss || 0), hit: h, text: (wound >= 0.1 || stamina ? `${wound >= 0.1 ? `wound ~${wound}` : ''}${wound >= 0.1 && stamina ? ', ' : ''}${stamina ? `~${stamina} stamina` : ''}` : 'armor stops it') + down + point };
  }




  // ---- The odds (archive/docs/melee/history/PLAN-tuning.md step 7): Combat.foresee in words ------------------------------------------------
  const pct = (x) => `${Math.round(Math.max(0, Math.min(1, x)) * 100)}%`;
  // A number of points: whole from one up, one decimal under it (".4"), nothing under .15.
  const pts = (x) => (x >= 0.95 ? String(Math.round(x)) : x >= 0.15 ? x.toFixed(1).replace(/^0/, '') : null);
  const THEY = { block: 'block', parry: 'parry', dodge: 'dodge', offParry: 'catch it' };

  // What the attacker's character could know of this blow (null when it can't be read: no target, no harm by these rules).
  function foreseeBlow(enc, chars, attackerId, targetId, option) {
    const a = chars[attackerId], t = chars[targetId];
    if (!a || !t || !option) return null;
    try {
      return Combat.foresee(a, t, option, { enc, chars, distance: enc.pos[attackerId] && enc.pos[targetId] ? Combat.dist(enc.pos[attackerId], enc.pos[targetId]) : undefined });
    } catch (e) { return null; }
  }

  // The harm of a landed blow in a few words: the likeliest worst wound (its severity's chance), then stamina.
  function harmWords(hit) {
    const parts = [];
    const s = hit.sev || [1, 0, 0, 0];
    let k = 1;
    for (let i = 2; i <= 3; i++) if (s[i] > s[k]) k = i;
    if (1 - s[0] >= 0.005) parts.push(`a wound ${pct(1 - s[0])} (severity ${k} ${pct(s[k])})`);
    if (hit.stamina >= 0.5) parts.push(`${Math.round(hit.stamina)} stamina`);
    return parts.length ? parts.join(', ') : 'stopped';
  }

  // The one line: lands (against which defence), what a hit takes, and the chance it drops them.
  function oddsText(f) {
    const best = f.best ? f.defences.find((d) => d.kind === f.best) : null;
    const lands = best ? `Lands ${pct(f.lands)} (they ${THEY[best.kind] || best.kind}${best.through ? '; beats through' : ''})` : `Lands ${pct(1)} (${f.down ? 'down' : 'no defence'})`;
    const end = f.down ? `${f.downP > 0.005 ? `down ${pct(f.downP)} · ` : ''}kills ${pct(f.kill)}` : `down ${pct(f.downP)} · drops them ${pct(f.drop)}`;
    return `${f.spent ? 'Spent: ' : ''}${f.flank ? 'Flanked: ' : ''}${lands} · ${harmWords(f.hit)} · ${end}`;
  }

  const marginMean = (ms) => ms.reduce((n, x) => n + x.m * x.p, 0);

  // The breakdown behind the line, a sentence a row.
  function oddsBreakdown(f, t) {
    const hit = f.hit;
    const names = (G.CONFIG.locations && G.CONFIG.locations.names) || {};
    const sevName = (i) => (i >= C.destroySev() ? 'destroyed' : i >= C.mortalSev() ? 'mortal' : `severity ${i}`);
    const sev = hit.sev.map((p, i) => i).filter((i) => i > 0 && hit.sev[i] >= 0.005).map((i) => `${sevName(i)} ${pct(hit.sev[i])}`);
    const where = Object.entries(hit.places || {}).sort((x, y) => y[1] - x[1]).filter(([, p]) => p >= 0.005).map(([l, p]) => `${(names[l] || l).toLowerCase()} ${pct(p)}`);
    const rows = [];
    rows.push(`If it lands untouched: ${sev.length ? `a wound: ${sev.join(', ')}` : 'no wound'}${where.length ? ` (at the ${where.join(', ')})` : ''}; bleeding ${hit.bleed.toFixed(1)}; ${hit.stamina.toFixed(1)} stamina; armor wear ${hit.wear.toFixed(1)}. A vital wound ${pct(hit.vital)}; ${f.down ? `kills ${pct(hit.kill)}` : `puts them down ${pct(hit.down)}${hit.collapse > 0.005 ? `, winds them to a collapse ${pct(hit.collapse)}` : ''}${hit.kill > 0.005 ? ` (kills ${pct(hit.kill)})` : ''}`}.`);
    if (hit.through != null) rows.push(`Untouched, the point gets through the armor ${pct(hit.through)}; otherwise the armor turns it.`);
    if (hit.margins && hit.margins.length) rows.push(`Its margin untouched: ${hit.margins[0].m} to ${hit.margins[hit.margins.length - 1].m}, ${marginMean(hit.margins).toFixed(1)} on average (more gets a point through armor, a vital wound, a gap).`);
    if (f.spent) rows.push('Spent: you haven\'t the stamina, so it lands softer and is easier to meet.');
    if (f.flank) rows.push(`Flanked: with a foe of theirs on the far side, ${t.name} defends at −${f.flank}.`);
    for (const d of f.defences) {
      const bits = [`${d.name}: stops it ${pct(d.odds)} (costs them ${d.ticks} ticks${d.stamina ? `, ${d.stamina} stamina${d.spent ? ', spent' : ''}` : ''})`];
      if (d.absorb) bits.push(`a stopped blow still jars ${d.absorb} stamina out of them`);
      if (d.through) bits.push(d.kind === 'block' ? `the power drives ${harmWords(d.through)} through the shield` : `${pct(d.carry)} of its force beats through (${harmWords(d.through)})`);
      if (d.shieldBreak) bits.push(`the shield breaks ${pct(d.shieldBreak)}`);
      rows.push(`${bits.join('; ')}. Against it: drops them ${pct(d.drop)}.`);
    }
    if (!f.defences.length) rows.push(f.down ? `${t.name} is down: no defence.` : `${t.name} has no defence against this blow.`);
    rows.push('Not counted: feats that don\'t show, wards and illusions.');
    return rows;
  }


  // A wounded fighter's wounds, e.g. "torso 2, bleeding 2 (−4 stamina a beat); arms 1" (null when unhurt).
  function woundText(c) {
    const list = C.describeWounds(c).map((w) => `${w.text}${w.does ? ` (${w.does})` : ''}`);
    return list.length ? list.join('; ') : null;
  }

  // A collapsed fighter: the beat they come round at.
  function downText(enc, c) {
    if (c.status.dead) return 'dead';
    if (!C.isActive(c)) {
      const r = C.collapsed(c) ? Combat.comesRoundAt(enc, c) : null;
      return r != null && isFinite(r) ? `collapsed: up at beat ${r + 1}` : C.collapsed(c) ? 'collapsed' : C.isDying(c) ? `dying${c.status.dying != null && !c.hero ? `: ${c.status.dying} beat${c.status.dying === 1 ? '' : 's'} left` : ''}` : C.isDown(c) ? `down${C.bleeding(c) ? ', bleeding' : ''}` : 'unconscious';
    }
    return null;
  }

  // The words for a reaction request: who, what, and each choice with its ticks and odds. ahead: how far the reactor's
  // clock is past now (CONFIG.clock.overreach is as far as they may be and still react).
  function reactionModel(app, req, enc, chars) {
    const me = chars[req.actor];
    const ap = Combat.ahead(enc, req.actor);
    if (req.kind === 'defend') {
      const a = chars[req.attacker];
      const what = req.hidden ? 'a blow you can\'t read' : req.decl.type === 'strike' ? req.decl.option.label : D.ACTIONS[req.decl.type].name;
      const prev = req.hidden ? null : blowPreview(enc, chars, req);
      // What each choice risks (Combat.foresee from the attacker's side: the same dice): the defence's odds are the
      // engine's own (req.options); if it fails, what the blow does to you after you have paid for it.
      const f = !req.hidden && req.decl.type === 'strike' ? foreseeBlow(enc, chars, a.id, me.id, req.decl.option) : null;
      const out = (d) => (d ? `${harmWords(d.failed)}${d.failed.drop >= 0.005 ? `, drops you ${pct(d.failed.drop)}` : ''}` : '');
      const choice = (o) => {
        const d = f ? f.defences.find((x) => x.kind === o.type) : null;
        const held = d ? [d.absorb ? `still jars ${d.absorb} stamina` : null, d.through ? `${pct(d.carry)} beats through (${harmWords(d.through)})` : null, d.shieldBreak ? `shield breaks ${pct(d.shieldBreak)}` : null].filter(Boolean) : [];
        const cost = `${o.ticks} ticks${o.stamina ? `, ${o.stamina} stamina${o.spent ? ' (spent)' : ''}` : ''}`;
        return {
          value: o.type, label: o.name, cost: `${o.ticks}t`, odds: o.odds != null ? pct(o.odds) : '?',
          line: o.odds == null ? 'You can\'t read the blow' : `${o.stamina ? `${o.stamina} st · ` : ''}fails: ${d ? out(d) : prev ? prev.text : '?'}`,
          hint: `${cost}${o.spent ? ': you haven\'t the stamina; it leaves you at 1 and the roll is harder' : ''}. ${o.odds != null ? `${pct(o.odds)} to stop it` : 'You can\'t read the blow'}${held.length ? ` (held: ${held.join('; ')})` : ''}.${d ? ` If it fails: ${out(d)}.` : ''}`,
        };
      };
      const take = f ? `${harmWords(f.hit)}${f.hit.drop >= 0.005 ? `, drops you ${pct(f.hit.drop)}` : ''}` : prev ? prev.text : null;
      return {
        title: `${a.name} → ${me.name}`, from: a.name, to: me.name, tag: what, sub: `${what}${take ? ` · if it lands: ${take}` : ''}`, ahead: ap,
        choices: req.options.map(choice),
        none: { label: 'Take it', note: 'keep the time', line: take ? `lands: ${take}` : null },
      };
    }
    if (req.kind === 'cover') {
      const a = chars[req.attacker], t = chars[req.target];
      const o = req.options[0];
      // What gets through to them if the cover fails (or is not tried): the blow, untouched.
      const f = !o.hidden && req.decl && req.decl.type === 'strike' ? foreseeBlow(enc, chars, a.id, t.id, req.decl.option) : null;
      const lands = f ? `${harmWords(f.hit)}${f.hit.drop >= 0.005 ? `, drops ${t.name} ${pct(f.hit.drop)}` : ''}` : null;
      return {
        title: `${me.name} covers ${t.name}`, from: me.name, to: t.name, sub: `${a.name} swings at ${t.name}, who isn't defending: block it for them with your shield (−${o.penalty != null ? o.penalty : G.CONFIG.defense.cover.penalty})`, ahead: ap,
        choices: [{ value: 'cover', label: 'Cover', cost: `${o.ticks}t`, odds: o.odds != null ? pct(o.odds) : '?', line: `${o.stamina} st${lands ? ` · fails: ${lands}` : ''}`, hint: `${o.ticks} ticks, ${o.stamina} stamina; the blow lands on your shield${o.odds != null ? ` ${pct(o.odds)} of the time` : ''}.${lands ? ` If it fails: ${lands}.` : ''}` }],
        none: { label: 'Let it land', note: 'keep the time', line: lands ? `${t.name} takes ${lands}` : null },
      };
    }
    const t = chars[req.target];
    const why = { closes: 'presses inside', leaves: 'leaves', moves: 'moves about in' }[req.why] || 'leaves';
    const sub = req.why === 'riposte' ? `You parried ${t.name}: answer with a blow they may still defend.` : req.why === 'cleave' ? `Your blow dropped its foe: carry it on into ${t.name}, free.` : `${t.name} ${why} ${me.name}'s reach. A hit stops them.`;
    return {
      title: `${me.name} → ${t.name}`, from: me.name, to: t.name, tag: { closes: 'closing in', leaves: 'leaving', moves: 'moving', riposte: 'riposte', cleave: 'cleave' }[req.why] || 'leaving', sub, ahead: ap,
      choices: req.options.map((o) => {
        const f = foreseeBlow(enc, chars, req.actor, req.target, o);
        const p = f ? null : blowPreview(enc, chars, { decl: { actor: req.actor, target: req.target, type: 'strike', option: o } });
        return { value: o, label: o.label, cost: `${o.ticks}t`, odds: f ? pct(f.lands) : '', line: f ? `${harmWords(f.hit)} · ${f.down ? 'kills' : 'drops'} ${pct(f.down ? f.kill : f.drop)}` : p ? p.text : null, hint: f ? oddsBreakdown(f, t).join(' ') : p ? p.text : '' };
      }),
      none: { label: 'Let go', note: 'keep the time' },
    };
  }

  // The GM table's reaction pop-up (the game draws its own over the map).
  function askReaction(app, req, enc, chars) {
    return new Promise((resolve) => {
      const m = reactionModel(app, req, enc, chars);
      const done = (v) => { closeModal(); resolve(v); };
      const box = h('div', { class: 'modal info-pop', role: 'dialog', 'aria-modal': 'true', onclick: (e) => e.stopPropagation() },
        h('span', { class: 'label' }, `Reaction · ${m.ahead} ticks ahead`), h('h2', null, m.title), h('p', { class: 'small muted' }, m.sub),
        h('div', { class: 'stack tight' }, m.choices.map((c) => h('button', { class: 'act', title: c.hint || null, onclick: () => done(c.value) }, h('span', null, c.label), h('span', { class: 'small muted num' }, `${c.cost}${c.odds ? ` · ${c.odds}` : ''}`), c.line ? h('span', { class: 'small react-line' }, c.line) : null)),
          h('button', { class: 'act', onclick: () => done(null) }, h('span', null, m.none.label), h('span', { class: 'small muted' }, m.none.note), m.none.line ? h('span', { class: 'small react-line' }, m.none.line) : null)));
      const root = document.getElementById('modal-root');
      root.innerHTML = '';
      root.appendChild(h('div', { class: 'modal-backdrop' }, box));
    });
  }

  // ---- Command panel -----------------------------------------------------
  // Under the map: the name, a type dropdown (Martial, Magic, Move, Other), the action
  // dropdown(s), a target and Declare. Numbers and rules sit behind ⓘ buttons and pop-ups.
  // The fighter's clock, for the pane: now, where the chosen (or hovered) action would put their clock, its lead (when
  // it lands), and whether they could still react after it (CONFIG.clock.overreach). markCost({ticks, lead}) redraws
  // it for a hovered action; null goes back to the chosen one.
  function clockMeter(enc, id, plan) {
    const O = G.CONFIG.clock.overreach;
    const scale = Math.max(30, O + 12);
    const at = (t) => `${Math.max(0, Math.min(100, (100 * t) / scale))}%`;
    const bar = h('span', { class: 'clk-bar' });
    const note = h('span', { class: 'ap-note small num muted' }, '');
    const el = h('span', { class: 'ap-meter clk', 'aria-label': `Clock: tick ${enc.now}` }, bar);
    el.markCost = (cost) => {
      const c = cost == null ? null : typeof cost === 'number' ? { ticks: cost, lead: 0 } : cost;
      bar.innerHTML = '';
      bar.appendChild(h('i', { class: 'reach', style: { left: '0%', width: at(O) }, title: `Within ${O} ticks of now you can still react` }));
      if (c) {
        bar.appendChild(h('i', { class: 'will' + (c.ticks > O ? ' over' : ''), style: { left: '0%', width: at(c.ticks) } }));
        if (c.lead) bar.appendChild(h('i', { class: 'lead', style: { left: at(c.lead) }, title: `Lands at +${c.lead}` }));
      }
      note.textContent = c ? `+${c.ticks}${c.lead ? ` · lands +${c.lead}` : ''} · ${c.ticks > O ? 'no reaction till +' + (c.ticks - O) : 'can react'}` : `tick ${enc.now}`;
      note.title = c ? `This takes ${c.ticks} ticks${c.lead ? `, landing after ${c.lead} (committed till then)` : ''}: your next action at tick ${enc.now + c.ticks}. ${c.ticks > O ? `More than ${O} ahead: you can't block, parry or dodge for ${c.ticks - O} ticks.` : 'You can still react after it.'}` : '';
    };
    el.planCost = plan != null ? plan : null;
    el.markCost(plan);
    return h('span', { class: 'ap-pips' }, el, note);
  }

  // Hovering (or focusing) an action marks its ticks on the clock; letting go goes back to the chosen action's.
  function hoverCost(cost) {
    if (typeof document === 'undefined') return;
    const el = document.querySelector('.battle-screen .ap-meter');
    if (el && el.markCost) el.markCost(cost != null ? cost : el.planCost);
  }

  function costText(ticks, st, sp, spent, lead) {
    return [`${ticks}t${lead ? ` (lands +${lead})` : ''}`, st ? `${st} st${spent ? ' (spent)' : ''}` : null, sp || null].filter(Boolean).join(' · ');
  }

  // What a spell spends (OVERHAUL.md M3): a prep, or overchannelled harm; a power its charge.
  const prepText = (o) => !o || !o.spell || o.power ? null : o.unprepped ? `${G.Magic.overchannelCost(o.spell.tier)} harm` : `a prep (${o.preps} carried)`;

  // A spent action (CONFIG.stamina.spent): more stamina than the fighter has; taken anyway, weaker.
  const SPENT_HINT = 'Spent: you haven\'t the stamina. Taken anyway, it leaves you at 1, and a blow lands softer and is easier to meet (a defence is harder to make).';


  function openInfo(title, body) {
    const box = h('div', { class: 'modal info-pop', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'info-title', onclick: (e) => e.stopPropagation() },
      h('div', { class: 'row spread' }, h('h2', { id: 'info-title' }, title), h('button', { class: 'small ghost', onclick: closeModal, 'aria-label': 'Close' }, '✕')),
      h('div', { class: 'stack tight small' }, body));
    const root = document.getElementById('modal-root');
    root.innerHTML = '';
    root.appendChild(h('div', { class: 'modal-backdrop', onclick: closeModal }, box));
    document.addEventListener('keydown', escClose);
  }

  // The (i): hover for the details where the game's hover card is loaded (UI.tip); the GM table opens a pop-up.
  function infoButton(title, body) {
    if (UI.tip) return UI.tip(() => [h('b', null, title), body()], `About ${title}`);
    return h('button', { class: 'info-btn', type: 'button', 'aria-label': `About ${title}`, title: 'Details', onclick: (e) => { e.stopPropagation(); openInfo(title, body()); } }, 'i');
  }

  function facts(rows) {
    return h('dl', { class: 'facts' }, rows.filter((r) => r && r[1] != null && r[1] !== '').map(([k, v]) => [h('dt', null, k), h('dd', null, v)]));
  }

  const ACTION_INFO = {
    block: 'Meets the next blow, arrow or bolt with the shield: a fixed roll against the shield\'s target number.',
    parry: 'Meets the next blow with the weapon: your DEX/SPD against the attacker\'s STR/SPD, ties to you. No parry against arrows, spells or power blows; it waits for the next blow.',
    dodge: 'Slips the next attack of any kind: your DEX/SPD against the attacker\'s STR/SPD, ties to you.',
    offParry: 'The off-hand dagger meets the next thrust only.',
    trip: 'Knocks a foe down: opposed roll.',
    disarm: 'Knocks the weapon from a foe\'s hand: opposed roll.',
    shove: 'Pushes a foe back a square; a foe pushed mid-move loses the move.',
    clinch: 'Closes in and takes hold: the first step of the grappling ladder.',
    grapple: 'From a clinch to a hold.',
    pin: 'From a hold to a pin: the pinned can only try to break free, and armor no longer guards their vitals.',
    throw: 'Throws a held foe to the ground.',
    break: 'Breaks free of a hold.',
    bait: 'CHA against the foe\'s WIS. Won: they commit too early and defend worse until the next beat.',
    readIntent: 'A cheap glance: WIS against the foe\'s CHA. Read right, you gain on guarding against them and on hitting through their guards. You can misread, and a misread costs you.',
    bandage: 'Stops one bleed on yourself or someone adjacent.',
    vanish: 'Out of sight for 2 beats: no foe beyond arm\'s reach can aim at you, and your blows are harder to meet. Striking ends it.',
    feign: 'Drop and lie still: no foe can aim at you until you act again.',
    rally: 'You and allies within 3 squares get a beat\'s regeneration at once, and the collapsed among them come round.',
    command: 'An ally within 4 squares acts a few ticks sooner.',
    rouse: 'Bring round a collapsed or unconscious ally beside you, with a quarter of their stamina (they are still on the ground). Once per ally a fight.',
    demoralize: 'STR or CHA against the foe\'s WIL. Won: they are frightened of you until the next beat.',
    nameWeakness: 'For 2 beats everyone\'s blows ignore this creature\'s resistances.',
    wait: 'Let time pass: until the next thing happens, or just after a fighter of your choice has acted. You can still react while you wait.',
  };

  const SHAPE_INFO = {
    bolt: 'A bolt at one target.',
    area: 'Bursts over every square within the radius. Friends too. Aim it at your square to burst round you (it spares you).',
    ground: 'Covers the ground for some beats. Friends too.',
    wall: 'Raises a wall across squares, square by square from the one you tap.',
    terrain: 'Opens or changes the ground.',
    rune: 'A hidden rune that springs on the first foe to step on it.',
    bane: 'A curse on one foe; resisted.', mind: 'Works on one mind; WIL resists.',
    boon: 'A blessing on an ally or yourself.', ward: 'A ward on an ally or yourself: it lifts what it keeps off first.',
    restore: 'Mends an ally or yourself.', revive: 'Calls back an ally who died this fight, while there is still time.',
    drain: 'Takes from a foe and gives it to you.', give: 'Gives some of yours to an ally.',
    blink: 'Steps through space, through walls and out of any hold.',
    raise: 'A body gets up and fights for you until the fight ends or you fall.',
    summon: 'Something appears for some beats. Unbound, it rages at whatever is nearest, friend or foe.',
    dispel: 'Lifts every spell on a creature, or every spell laid on the ground.',
    banish: 'Sends an outsider out of the world; WIL resists.',
    channel: 'Your stamina poured into an ally.',
    see: 'Brings hidden runes and the unseen to light.',
  };

  const sortTargets = (ts, chars, me, preferAlly) => ts.slice().sort((a, b) => {
    const fa = (chars[a.id].side !== me.side) !== !!preferAlly, fb = (chars[b.id].side !== me.side) !== !!preferAlly;
    return (fb - fa) || (b.inReach - a.inReach) || ((a.distance || 0) - (b.distance || 0));
  });

  // Every choice open to the actor, by type. Each entry knows how to declare and explain itself.
  function commandModel(app, enc, legal, c) {
    const chars = app.state.characters;
    const why = (o) => o.why || (o.affordable ? null : 'Not possible now');
    const martial = [], maneuver = [], magic = [], other = [];
    for (const o of legal.attacks) {
      const e = { key: 'a:' + C.optionKey(o), option: o, ticks: o.ticks, lead: o.lead, stamina: o.stamina, sp: prepText(o), affordable: o.affordable, why: why(o), spent: !!o.spent };
      if (o.spell) magic.push(Object.assign(e, { kind: 'strike', label: o.label, targets: sortTargets(o.targets, chars, c) }));
      else {
        const w = o.weaponId ? c.weapons.find((x) => x.id === o.weaponId) : null;
        const wd = w ? Items.weaponDurability(w) : null, wm = w ? Items.weaponMaxDurability(w) : 0;
        const wear = wm && wd != null && wd / wm <= ((G.CONFIG.gearWarn || {}).weaponWorn || 0.5) ? (wd <= 0 ? ' ⚠ broken' : ` ⚠ worn ${Math.round(100 * wd / wm)}%`) : '';
        const coat = w && w.coat && w.coat.hits > 0 ? ` · ${w.coat.name.toLowerCase()} ×${w.coat.hits}` : '';
        martial.push(Object.assign(e, { group: (w ? Items.itemName(w) : 'Unarmed') + coat + wear, kind: 'strike', label: o.label + (w ? ` · ${Items.itemName(w)}` : '') + wear, short: o.label, weapon: w, targets: sortTargets(o.targets, chars, c) }));
      }
    }
    for (const m of legal.maneuvers) {
      const e = { key: 'm:' + m.type, kind: 'maneuver', type: m.type, label: D.ACTIONS[m.type].name, ticks: m.ticks, lead: m.lead, stamina: m.stamina, spent: !!m.spent, affordable: m.affordable, why: m.affordable ? null : 'No one in reach', targets: sortTargets(m.targets, chars, c) };
      if (['bait', 'readIntent', 'demoralize', 'nameWeakness'].includes(m.type)) other.push(Object.assign(e, { group: 'Wits' }));
      else maneuver.push(Object.assign(e, { group: 'Maneuvers' }));
    }
    for (const o of legal.spells || []) {
      magic.push({ key: 's:' + o.spellKey, kind: 'cast', option: o, label: o.label, ticks: o.ticks, lead: o.lead, stamina: 0, sp: prepText(o), affordable: o.affordable, why: why(o),
        square: o.target === 'square', targets: o.target === 'square' ? null : sortTargets(o.targets || [], chars, c, o.target === 'ally') });
    }
    legal.other.forEach((o) => {
      other.push({ key: 'o:' + o.type + (o.option ? ':' + C.optionKey(o.option) : ''), group: 'Gear and self', kind: 'other', type: o.type, option: o.option,
        label: o.name + (o.note ? ` (${o.note})` : ''), ticks: o.ticks, lead: o.lead, stamina: o.stamina, spent: !!o.spent, affordable: o.affordable, why: why(o),
        targets: o.targets ? sortTargets(o.targets, chars, c, true) : null });
    });
    // Short names on the buttons: the bracketed part (point, edge) only where two blows of one group share a name.
    for (const list of [martial, maneuver, other]) {
      for (const e of list) {
        const base = (e.short || e.label).replace(/\s*\(.*\)$/, '');
        const clash = list.filter((x) => x !== e && x.group === e.group && (x.short || x.label).replace(/\s*\(.*\)$/, '') === base).length;
        e.short = clash ? (e.short || e.label) : base;
      }
    }
    const move = legal.move ? { key: 'move', kind: 'move', label: 'Move', ticks: C.moveTicks(c, 1), lead: 0, stamina: legal.move.stamina, spent: !!legal.move.spent, affordable: true, move: legal.move } : null;
    // The bar (the user, 2026-12-14): fixed buttons in a fixed order, a kind of action each. A button with several ways
    // (two weapons' thrusts, the spells by school) lists them under the bar when chosen.
    const schools = G.CONFIG.magic.book.schools || {};
    for (const e of magic) e.group = schools[e.option.spell.school || ''] || 'Other';
    const by = { thrust: [], swing: [], shoot: [], cast: magic, maneuver: [], gear: [], other: [] };
    for (const e of martial) {
      const m = e.option.motion;
      (e.option.unarmed ? by.maneuver : m === 'thrust' ? by.thrust : m === 'shoot' ? by.shoot : by.swing).push(e);
    }
    by.maneuver.push(...maneuver);
    for (const e of other) (GEAR_ACTS.includes(e.type) ? by.gear : by.other).push(e);
    const ok = (list) => list.some((e) => e.affordable);
    // [key, label, icon, any affordable, how many]
    const types = BAR.map(([k, label, ic]) => (k === 'move' ? [k, label, ic, !!move, move ? 1 : 0] : [k, label, ic, ok(by[k]), by[k].length]));
    return { martial, maneuver, magic, other, move, by, types };
  }
  const BAR = [['thrust', 'Thrust', 'sword'], ['swing', 'Swing', 'sword'], ['shoot', 'Shoot', 'eye'], ['cast', 'Cast', 'star'],
    ['maneuver', 'Maneuver', 'hand'], ['gear', 'Gear', 'pack'], ['other', 'Other', 'dots'], ['move', 'Move', 'boot']];
  const GEAR_ACTS = ['drawSidearm', 'readyPrimary', 'pickUp', 'dropWeapon', 'release', 'drink', 'bandage', 'cauterize'];
  // The weapons with blows (not fists), for the chips at the pane's top; a blow's weapon key.
  const MARTIAL = ['thrust', 'swing', 'shoot'];
  const wkey = (e) => (e.weapon ? e.weapon.id : null);
  function weaponsOf(model) {
    const seen = new Map();
    for (const k of MARTIAL) for (const e of model.by[k]) if (e.weapon && !seen.has(wkey(e))) seen.set(wkey(e), { key: wkey(e), name: Items.itemName(e.weapon), w: e.weapon });
    return [...seen.values()];
  }
  // A button's ways: a blow's, only the chosen weapon's.
  function bucket(model, k, weapon) {
    const list = model.by[k] || [];
    return MARTIAL.includes(k) && weapon ? list.filter((e) => !e.weapon || wkey(e) === weapon) : list;
  }
  // A turn with no button chosen yet: a caster's on Cast, else the button of their first blow.
  function defaultType(model, c) {
    if (model.by.cast.length && C.skill(c, 'arcane')) return 'cast';
    const first = model.martial.find((e) => e.affordable && !e.option.unarmed) || model.martial.find((e) => e.affordable);
    const k = first && ['thrust', 'swing', 'shoot', 'maneuver'].find((x) => model.by[x].includes(first));
    if (k) return k;
    const any = model.types.find((t) => t[3] && t[0] !== 'move') || model.types.find((t) => t[4] && t[0] !== 'move');
    return any ? any[0] : model.move ? 'move' : null;
  }

  // Keep the chosen type and action valid, and set the map's highlighting to match: targets to
  // tap or squares to cast at. (Squares to move to are always shown.) Runs before the map draws.
  function syncCommand(app, enc, legal) {
    const ui = bui(app);
    const id = Combat.currentActor(enc);
    const c = app.state.characters[id];
    const model = commandModel(app, enc, legal, c);
    if (!ui.cmd || ui.cmd.for !== id) {
      // A fighter's turn opens on the tab they last used; a caster's first turn on Magic.
      const last = ui.lastType && ui.lastType[id];
      ui.cmd = { for: id, type: last || null, act: null, target: null, vs: '', weapon: (ui.lastWeapon && ui.lastWeapon[id]) || null };
      if (!aiControlled(app, c)) runQueue(app, enc, id, model);
    }
    const cmd = ui.cmd;
    // The weapon in use (the chips at the pane's top): Thrust, Swing and Shoot are its blows.
    model.weapons = weaponsOf(model);
    if (!model.weapons.some((w) => w.key === cmd.weapon)) cmd.weapon = model.weapons[0] ? model.weapons[0].key : null;
    if (cmd.weapon) (ui.lastWeapon || (ui.lastWeapon = {}))[id] = cmd.weapon;
    model.list = (k) => bucket(model, k, cmd.weapon);
    const has = (k) => (k === 'move' ? !!model.move : !!(model.by[k] && model.by[k].length));
    if (!cmd.type || !has(cmd.type)) cmd.type = defaultType(model, c);
    // Move is not kept: the next turn opens on the last kind of action.
    if (cmd.type && cmd.type !== 'move') (ui.lastType || (ui.lastType = {}))[id] = cmd.type;
    let entry = null;
    if (cmd.type && cmd.type !== 'move') {
      // The way last used under this button, if it can be taken; else the first that can.
      const list = model.list(cmd.type).length ? model.list(cmd.type) : model.by[cmd.type];
      const mem = (ui.lastAct || (ui.lastAct = {}))[id] || (ui.lastAct[id] = {});
      entry = list.find((e) => e.key === cmd.act) || list.find((e) => e.key === mem[cmd.type] && e.affordable) || list.find((e) => e.affordable) || list[0] || null;
      cmd.act = entry ? entry.key : null;
      if (entry) mem[cmd.type] = entry.key;
    }
    if (entry && entry.targets && !entry.targets.some((t) => t.id === cmd.target)) {
      // The default: the foe this fighter last went for, if they are still a target here; else the first of the
      // sorted list (the preferred side, in reach, nearest). A click on another figure switches.
      const last = ui.lastTarget && ui.lastTarget[id];
      cmd.target = last && entry.targets.some((t) => t.id === last) && app.state.characters[last].side !== c.side && !(entry.targets[0] && app.state.characters[entry.targets[0].id].side === c.side)
        ? last : entry.targets[0] ? entry.targets[0].id : null;
    }
    // The map follows the choice.
    if (ui.mode !== 'place') {
      ui.mode = null;
      ui.pending = null;
      if (entry && entry.square) { ui.mode = 'cast'; ui.pending = { option: entry.option }; }
      else if (entry && entry.targets && entry.targets.length) {
        ui.mode = 'target';
        ui.pending = { kind: entry.kind === 'strike' || entry.kind === 'cast' ? entry.kind : 'other', type: entry.type, option: entry.option, label: entry.label, targets: entry.targets };
      }
    }
    return { model, entry };
  }

  function entryInfo(app, enc, c, e) {
    const o = e.option;
    const rows = [['Cost', costText(e.ticks, e.stamina, e.sp, e.spent, e.lead)]];
    const notes = [];
    if (e.kind === 'strike' && !o.spell) {
      const range = (o.minRange === o.maxRange ? `${o.maxRange}` : `${o.minRange}–${o.maxRange}`) + (o.closePenalty ? (G.CONFIG.range.closeRule === 'blunt' ? ' (half force, blunt, at 1)' : ' (half at 1)') : '');
      rows.unshift(['Weapon', e.weapon ? Items.itemName(e.weapon) : 'Unarmed'], ['Damage', `P/S/B ${o.damage.join('/')}`], ['Range', range]);
      if (o.strain > 1) rows.push(['Strain', `${o.strain.toFixed(1)}× your strength: slow and tiring (ticks and stamina ×${(o.strain * o.strain).toFixed(1)})`]);
      if (o.lead) notes.push(`Committed for ${o.lead} ticks before it lands${o.exposes ? ', with no block or parry till then' : ''}: a foe may strike first, step away, or knock you down and spoil it.`);
    } else if (o && o.spell) {
      const s = o.spell;
      const shape = { area: `radius ${s.radius}`, ground: `radius ${s.radius}, ${s.beats} beats`, wall: `${s.length} squares, ${s.beats} beats`, terrain: `${s.length} square${s.length > 1 ? 's' : ''}`, bane: `${s.beats} beats`, boon: `${s.beats} beats`, summon: `${s.beats} beats${s.bound ? ', bound' : ', unbound'}`, ward: `${s.beats} beats`, mind: `${s.beats} beats`, dispel: `radius ${s.radius}`, see: `radius ${s.radius}` }[s.shape];
      rows.unshift(['Power', `${s.magnitude}${s.element ? ' ' + s.element : ''}`], ['Range', `${o.minRange}–${o.maxRange}${s.named ? ', only one whose name you know' : ''}`], shape ? ['Reach', shape] : null);
      notes.push(SHAPE_INFO[s.shape] || '');
      if (e.square) notes.push('Tap a highlighted square on the map to cast.');
    } else notes.push(ACTION_INFO[e.type] || '');
    if (e.why) rows.push(['Unavailable', e.why]);
    return [facts(rows), notes.filter(Boolean).map((n) => h('p', null, n))];
  }

  // Where a hero's blow goes (the user, 2026-12-14: picking a place was too fiddly): always where the AI would aim it
  // (AI.bestAim), as foes' blows do. Null: unaimed (no aim rule, a spell, a fist, or armor the same all over).
  function autoAim(enc, chars, id, e, targetId) {
    const L = G.CONFIG.locations;
    const a = chars[id], t = targetId ? chars[targetId] : null;
    if (!L || !L.aim || !t || e.kind !== 'strike' || !e.option || e.option.spell || e.option.unarmed || (!L.wounds && C.armorUniform(t))) return null;
    const best = G.AI.bestAim(a, t, e.option, Combat.dist(enc.pos[id], enc.pos[targetId]), enc);
    return best && best.loc ? best.loc : null;
  }

  // A move onto or across ground that hurts (lava, a pit, fire) takes one more confirmation: the first go names the
  // hazard, the next one walks. Returns the hazards' names when it only warned.
  function moveHazards(app, enc, id, to) {
    const T = G.Terrain, chars = app.state.characters, c = chars && chars[id];
    if (!T || !enc.tiles || !c) return [];
    return T.hazardsOn(enc, T.path(enc, enc.pos[id], to, c, Combat.foeSquares(enc, chars, c)), c);
  }
  function declareMove(app, enc, id, to, cmd, rerender) {
    const names = moveHazards(app, enc, id, to), key = to.x + ',' + to.y;
    if (names.length && cmd.hazardOk !== key) {
      cmd.hazardOk = key;
      toast(`${names.join(' and ')} on the way. Again to go anyway.`);
      if (rerender) rerender();
      return names;
    }
    cmd.hazardOk = null;
    declare(app, enc, { actor: id, type: 'move', to });
    return null;
  }

  // Close in (the user, 2026-12-12: "choosing to thrust should cue up a move to put you in range", as in Baldur's Gate
  // 3): an action at a target out of reach moves the fighter first, to the cheapest square in this move's reach from
  // which it reaches (else the nearest the move gets), and queues the action; when the fighter's clock comes up again
  // it is declared at once if the target is in reach, or the walk goes on (APPROACH_TRIES moves at most).
  const APPROACH_TRIES = 4;
  const rangeOf = (e) => e.option ? { minRange: e.option.minRange || (e.kind === 'cast' && e.option.target !== 'foe' ? 0 : 1), maxRange: e.option.maxRange != null ? e.option.maxRange : e.option.reach || 1 } : { minRange: 1, maxRange: 1 };
  const approachable = (t) => !!t && !t.inReach && !t.unseen && t.distance != null;
  function approachSquare(app, enc, id, e, targetId) {
    const reach = app.ui.lastReach, tp = Combat.projectedPos(enc, targetId);
    if (!reach || !tp) return null;
    const tt = e.targets && e.targets.find((x) => x.id === targetId);
    const r = tt && tt.range != null ? { minRange: 1, maxRange: tt.range } : rangeOf(e), kind = (r.maxRange > 1.5 || e.kind === 'cast') ? 'missile' : 'melee';
    let best = null, near = null;
    for (const [k, ticks] of Object.entries(reach)) {
      const [x, y] = k.split(',').map(Number), d = Combat.dist({ x, y }, tp);
      if (d >= r.minRange && d <= r.maxRange && !(d >= 2 && G.Terrain && enc.tiles && G.Terrain.lineCheck(enc, { x, y }, tp, kind).blocked)) {
        if (!best || ticks < best.ticks) best = { x, y, ticks };
      } else if (d > r.maxRange) {
        if (!near || d < near.d || (d === near.d && ticks < near.ticks)) near = { x, y, d, ticks };
      }
    }
    if (best) return { to: { x: best.x, y: best.y }, ticks: best.ticks, there: true };
    const from = Combat.projectedPos(enc, id);
    return near && near.d < Combat.dist(from, tp) ? { to: { x: near.x, y: near.y }, ticks: near.ticks, there: false } : null;
  }
  function approach(app, enc, id, e, cmd) {
    const ui = bui(app), q = ui.queue || (ui.queue = {});
    const prev = q[id];
    const sq = approachSquare(app, enc, id, e, cmd.target);
    if (!sq) { delete q[id]; toast(`No way to get ${G.Character && app.state.characters[cmd.target] ? app.state.characters[cmd.target].name : 'them'} in reach from here.`); return; }
    q[id] = { key: e.key, target: cmd.target, tries: prev && prev.key === e.key && prev.target === cmd.target ? prev.tries + 1 : 1 };
    if (!sq.there) toast('Closing in: too far for one move.');
    declare(app, enc, { actor: id, type: 'move', to: sq.to });
  }
  // On the fighter's next turn: the queued action, if it can be done now.
  function runQueue(app, enc, id, model) {
    const ui = bui(app), q = ui.queue && ui.queue[id];
    if (!q) return;
    delete ui.queue[id];
    const all = [].concat(model.martial, model.maneuver, model.magic, model.other);
    const e = all.find((x) => x.key === q.key), t = e && e.targets && e.targets.find((x) => x.id === q.target);
    const tc = app.state.characters[q.target];
    if (!e || !t || !tc || !C.isActive(tc)) return;
    const cmd = ui.cmd;
    Object.assign(cmd, { act: e.key, target: q.target });
    if (e.weapon) cmd.weapon = wkey(e);
    cmd.type = Object.keys(model.by).find((k) => model.by[k].includes(e)) || cmd.type;
    if (t.inReach) { if (e.affordable !== false || e.kind === 'maneuver') setTimeout(() => declareEntry(app, enc, id, e, cmd), 0); return; }
    if (approachable(t) && q.tries < APPROACH_TRIES) { ui.queue[id] = q; setTimeout(() => approach(app, enc, id, e, cmd), 0); }
  }

  function declareEntry(app, enc, id, e, cmd) {
    const t = cmd.target;
    const tt = e.targets && e.targets.find((x) => x.id === t);
    if (approachable(tt) && app.state.characters[id] && !(G.Effects && G.Effects.has(app.state.characters[id], 'noAct'))) return approach(app, enc, id, e, cmd);
    if (e.kind === 'strike') {
      const pick = autoAim(enc, app.state.characters, id, e, t);
      return declare(app, enc, Object.assign({ actor: id, type: 'strike', option: e.option, target: t }, pick ? { location: pick } : {}));
    }
    if (e.kind === 'strike' || e.kind === 'cast') return declare(app, enc, { actor: id, type: e.kind, option: e.option, target: t });
    if (e.kind === 'guard') return declare(app, enc, { actor: id, type: e.type, against: cmd.vs || null });
    return declare(app, enc, e.targets ? Object.assign({ actor: id, type: e.type, target: t }, e.option ? { option: e.option } : {}) : { actor: id, type: e.type, option: e.option });
  }


  // The pane's head: who, their clock (the chosen action's ticks on it), stamina and preps carried.
  function paneHead(app, enc, id, legal, plan) {
    const chars = app.state.characters;
    const c = chars[id];
    const sp = G.Magic && G.Magic.isCaster(c) ? G.Magic.prepsOf(c).reduce((t, p) => t + p.n, 0) : null;
    const max = C.maxStamina(c);
    return h('div', { class: 'cmd-head' },
      UI.Sprites ? h('button', { class: 'cmd-face', title: 'Character sheet', 'aria-label': `${c.name}: character sheet`, onclick: () => openSheet(app, enc, id) }, UI.Sprites.portrait(c, 40)) : null,
      h('div', { class: 'cmd-id' },
        h('button', { class: 'who linkish', onclick: () => openSheet(app, enc, id), title: 'Character sheet' }, c.name),
        h('div', { class: 'cmd-stats', title: `Stamina ${c.stamina}/${max}${sp != null ? ` · ${sp} preps` : ''}${C.fatigueShare(c) ? ` · tired: actions +${Math.round(100 * C.fatigueShare(c))}% ticks` : ''}` }, bar(c.stamina, max), h('span', { class: 'small num muted' }, `${c.stamina}`),
          sp != null ? h('span', { class: 'small num muted', title: `${sp} preps carried` }, ` · ${sp} preps`) : null)),
      legal ? h('div', { class: 'cmd-ap', title: `Tick ${enc.now}: beat ${enc.beat + 1}, the next beat at ${enc.nextBeat}` }, clockMeter(enc, id, plan)) : null,
      gearWarn(c),
      autopilotBtn(app, c),
      c.status.prone ? h('span', { class: 'chip prone-chip', title: 'Knocked down: blows and defences are weaker until you stand up' }, 'Prone') : null,
      woundChip(c));
  }

  // Hand a hero the player runs to the AI; not the last one.
  function autopilotBtn(app, c) {
    const B = G.Battle;
    if (!B || !B.manual || c.side !== 'party' || c.control === 'auto' || B.aiRuns(app.state, c) || B.manual(app.state).length < 2) return null;
    return h('button', { type: 'button', class: 'chip autopilot-chip', title: `Put ${c.name} on autopilot: the AI runs them until you take over`,
      onclick: () => { if (B.setAutopilot(app.state, c.id, true)) { app.save(); app.render(); } } }, 'Autopilot');
  }

  // Wounds in the pane's head: boxes filled of boxes, coloured by how near down; every wound and what it does on hover
  // or a tap.
  function woundChip(c) {
    const text = woundText(c);
    if (!text) return null;
    const load = C.woundLoad(c), max = C.boxes(c), share = max ? load / max : 0;
    return h('button', { type: 'button', class: 'chip wound-chip num' + (share >= 0.66 ? ' bad' : share >= 0.33 ? ' mid' : ''), title: `Wounds: ${text} (attributes lost until healed)`,
      onclick: () => toast(`Wounds: ${text}`) }, `Wounds ${load}/${max}`);
  }

  // A worn or broken weapon, or arrows running out: a chip in the pane's head, the details on hover.
  function gearWarn(c) {
    const ws = C.gearWarnings ? C.gearWarnings(c) : [];
    if (!ws.length) return null;
    const bad = ws.some((x) => x.kind === 'broken' || (x.kind === 'arrows' && /^No/.test(x.text)));
    return h('span', { class: 'chip gear-warn' + (bad ? ' bad' : ''), title: ws.map((x) => x.text).join('; '), 'aria-label': ws.map((x) => x.text).join('; ') }, '⚠ ' + (ws.length === 1 ? ws[0].kind === 'arrows' ? ws[0].text : ws[0].kind : ws.length + ' gear'));
  }

  function pane(cls, head, body, foot) {
    return h('section', { class: 'panel cmd' + (cls ? ' ' + cls : '') }, head, h('div', { class: 'cmd-body' }, body), foot ? h('div', { class: 'cmd-foot' }, foot) : null);
  }

  const costShort = (e) => `${e.ticks}t${e.stamina ? ` ${e.stamina}${e.spent ? '!' : ''}st` : ''}`;

  // The pane (the user, 2026-12-15: smaller than the map; no odds, no Do-it): the weapon chips, the target, then the
  // actions in two columns (1-8). A button with one way does it at once; with several (Cast, Maneuver, Gear, Other, a
  // weapon's two thrusts) it opens their list in its place, and a line there does it. A way whose target is not the one
  // chosen picks its first target instead, and the next tap does it.
  // ---- The action bar (docs/melee/ACTION-BAR.md) ----------------------------------------------------------------------
  // A hero's slots (G.ActionBar refs) resolved against this turn's model: a group's list, Move, or the ways a ref names.
  // Without G.ActionBar (gm.html) the 8 fixed buttons stay.
  const AB = () => G.ActionBar;
  const usesBar = (app, c) => !!AB() && c.side === 'party';
  const spellIdOf = (o) => {
    if (o.spell && o.spell.id) return o.spell.id;
    const k = String(o.spellKey || '');
    if (!k || k.startsWith('power:')) return null;
    return (G.Magic && G.Magic.parseKey ? G.Magic.parseKey(k).id : k).split(':')[0];
  };
  function slotWays(ref, model, weapon) {
    const r = AB().parse(ref);
    if (!r) return null;
    if (r.kind === 'group') return { group: r.id, ways: bucket(model, r.id, weapon) };
    if (r.kind === 'move') return { move: true, ways: model.move ? [model.move] : [] };
    let ways = [];
    if (r.kind === 'motion') ways = model.martial.filter((e) => !e.option.unarmed && e.option.motion === r.id && (!weapon || !e.weapon || e.weapon.id === weapon));
    else if (r.kind === 'action') ways = model.martial.filter((e) => e.option.unarmed === r.id).concat(model.maneuver.filter((e) => e.type === r.id), model.other.filter((e) => e.type === r.id));
    else if (r.kind === 'spell') ways = model.magic.filter((e) => e.option && spellIdOf(e.option) === r.id);
    else if (r.kind === 'item') ways = model.other.filter((e) => e.type === 'drink' && e.option && e.option.good === r.id);
    return { ways };
  }
  // A slot's name when nothing resolves (hollow): from the data.
  function refName(ref, model) {
    const r = AB().parse(ref);
    if (!r) return '';
    if (r.kind === 'move') return 'Move';
    if (r.kind === 'group') return (model.types.find((t) => t[0] === r.id) || [])[1] || r.id;
    if (r.kind === 'motion') return { thrust: 'Thrust', swing: 'Swing', twoHanded: 'Two-handed swing', power: 'Power blow', shoot: 'Shoot' }[r.id] || r.id;
    if (r.kind === 'action') return (D.ACTIONS[r.id] || { name: r.id }).name;
    if (r.kind === 'spell') { const s = G.Magic && G.Magic.spellDef ? G.Magic.spellDef(r.id) : null; return (s && s.name) || r.id; }
    if (r.kind === 'item') { const g = G.World && G.World.goodDef ? G.World.goodDef(r.id) : null; return g ? 'Drink ' + g.name : r.id; }
    return ref;
  }
  // The context slot (A6): the one thing the hero's state calls for, if it can be done.
  function contextWay(model, c) {
    const find = (t) => model.other.concat(model.maneuver).find((e) => e.type === t);
    if (c.status.prone) { const e = find('standUp'); if (e) return e; }
    for (const t of ['tearFree', 'break']) { const e = find(t); if (e) return e; }
    if (!c.wield) for (const t of ['pickUp', 'readyPrimary', 'drawSidearm']) { const e = find(t); if (e) return e; }
    return null;
  }
  // A ref's name outside a fight (the palette, the sheet).
  function slotName(ref) {
    const r = AB().parse(ref);
    if (!r) return '';
    return r.kind === 'group' ? ({ thrust: 'Thrust ▸', swing: 'Swing ▸', shoot: 'Shoot ▸', cast: 'Cast ▸', maneuver: 'Maneuver ▸', gear: 'Gear ▸', other: 'Other ▸' }[r.id] || r.id) : refName(ref, { types: [] });
  }
  // The palette (in a fight: a slot's long-press or right-click; the sheet's Bar tab): every ref the hero might set,
  // grouped as the tints, with presets and a clear.
  function barPalette(c, goods, onPick, onPreset, title) {
    const P = AB().palette(c, goods);
    const names = { blow: 'Blows', body: 'Body', wits: 'Wits', lead: 'Leading', self: 'Self and gear', spell: 'Spells', group: 'Lists' };
    const nameOf = slotName;
    return h('div', { class: 'ab-palette' },
      title ? h('div', { class: 'ab-pal-head' }, title) : null,
      h('div', { class: 'ab-presets' },
        h('button', { class: 'small', type: 'button', onclick: () => onPick(null) }, 'Clear slot'),
        ...[['default', 'Default from kit'], ['classic', 'Classic'], ['empty', 'Empty']].map(([k, l]) => h('button', { class: 'small', type: 'button', onclick: () => onPreset(k) }, l))),
      Object.entries(P).filter(([, l]) => l.length).map(([k, l]) => h('div', { class: 'ab-pal-group' },
        h('span', { class: 'label' }, names[k]),
        // The spells' colour key: what each colour does (the glyph is the element).
        k === 'spell' && UI.spellForm ? h('div', { class: 'ab-forms' }, [...new Map(l.map((ref) => { const f = UI.spellForm(G.Magic.spellDef(ref.slice(6))); return [f.form, f]; })).values()].map((f) =>
          h('span', { class: 'ab-form' }, h('i', { style: { background: f.color } }), f.name))) : null,
        h('div', { class: 'ab-pal-row' }, l.map((ref) => h('button', { class: 'ab-pal', type: 'button', title: nameOf(ref), 'aria-label': nameOf(ref), onclick: () => onPick(ref) }, UI.actionIcon ? UI.actionIcon(ref, 22) : null, h('span', null, nameOf(ref))))))));
  }

  // The bar's face (A1-A6): the context slot, then the hero's slots, symbols only unless settings.barLabels. A slot
  // that resolves to nothing is hollow; none affordable, dim; one way does it; several open their list; a long-press
  // or right-click sets it.
  function barView(app, enc, id, c, model, cmd, bar, resolved, entry, fn) {
    const labels = !!(app.state.settings && app.state.settings.barLabels);
    const ctxE = contextWay(model, c);
    const specificOn = resolved.some((r) => r && !r.group && !r.move && entry && r.ways.includes(entry));
    const slot = (ref, r, i) => {
      if (!ref) return h('button', { class: 'ab-slot pick-btn empty', type: 'button', title: `Empty: right-click or hold to set (${i === 9 ? 0 : i + 1})`,
        onclick: () => { cmd.editing = i; fn.rerender(); }, oncontextmenu: (e) => { e.preventDefault(); cmd.editing = i; fn.rerender(); } },
        h('span', { class: 'key' }, i === 9 ? '0' : String(i + 1)));
      const ways = r.ways, one = ways.length === 1 ? ways[0] : null;
      const hollow = !ways.length;
      const can = r.move ? !!model.move : ways.some((e) => e.affordable || (e.targets && e.targets.some(fn.approachable)));
      const on = r.group ? cmd.type === r.group && !specificOn && !r.move : r.move ? cmd.type === 'move' : !!(entry && ways.includes(entry) && cmd.type !== 'move');
      const name = one && !r.group ? (one.short || one.label) : refName(ref, model);
      const why = hollow ? 'not known or not possible now' : !can ? (one && one.why) || 'not possible now' : null;
      const cost = r.group ? (ways.length === 1 ? costShort(ways[0]) : ways.length ? '▸' : '') : one ? costShort(one) : ways.length > 1 ? '▸' : '';
      const press = () => {
        if (hollow) { toast(`${name}: ${why}`); return; }
        if (r.group) return fn.press(r.group);
        if (r.move) return fn.press('move');
        cmd.moveTo = null; cmd.castAt = null;
        const k = Object.keys(model.by).find((x) => model.by[x].some((e) => ways.includes(e)));
        if (k) cmd.type = k;
        if (ways.length > 1) { cmd.open = 'slot:' + i; cmd.act = null; fn.rerender(); return; }
        fn.doEntry(one);
      };
      let hold = null;
      return h('button', { class: 'ab-slot cmd-tab pick-btn' + (on ? ' on' : '') + (hollow ? ' hollow' : !can ? ' dim' : '') + (one && one.spent ? ' spent' : ''), type: 'button',
        'aria-pressed': on ? 'true' : 'false', 'aria-label': name, title: `${name} (${i === 9 ? 0 : i + 1})${why ? ': ' + why : ''}`,
        onmouseenter: () => fn.hoverCost(one), onmouseleave: () => fn.hoverCost(null),
        onclick: () => { if (hold === 'done') { hold = null; return; } press(); },
        oncontextmenu: (e) => { e.preventDefault(); cmd.editing = i; fn.rerender(); },
        ontouchstart: () => { hold = setTimeout(() => { hold = 'done'; cmd.editing = i; fn.rerender(); }, 450); },
        ontouchend: () => { if (hold && hold !== 'done') { clearTimeout(hold); hold = null; } } },
      h('span', { class: 'key' }, i === 9 ? '0' : String(i + 1)),
      UI.actionIcon ? UI.actionIcon(ref, labels ? 22 : 26) : null,
      h('span', { class: 'nm' }, name),
      cost ? h('span', { class: 'cost num' }, cost) : null);
    };
    return h('div', { class: 'ab-row' + (labels ? ' labels' : '') },
      h('div', { class: 'ab-ctx' },
        ctxE ? h('button', { class: 'ab-slot stand-up' + (ctxE.affordable ? '' : ' dim'), type: 'button', 'aria-label': ctxE.label, title: `${ctxE.label} (U)${ctxE.affordable ? '' : ': ' + (ctxE.why || 'not possible now')}`, onclick: () => declareEntry(app, enc, id, ctxE, cmd) },
          h('span', { class: 'key' }, 'U'), UI.actionIcon ? UI.actionIcon('action:' + ctxE.type, labels ? 22 : 26) : null, h('span', { class: 'nm' }, ctxE.label), h('span', { class: 'cost num' }, costShort(ctxE)))
          : h('span', { class: 'ab-slot ctx-empty', 'aria-hidden': 'true' })),
      h('div', { class: 'ab-bar', role: 'toolbar', 'aria-label': 'Actions' }, bar.map((ref, i) => slot(ref, resolved[i], i))));
  }

  function declarePanel(app, enc, legal, sync) {
    const chars = app.state.characters;
    const ui = bui(app);
    const id = Combat.currentActor(enc);
    const c = chars[id];
    if (aiControlled(app, c)) {
      const mine = c.side === 'party' && c.control !== 'auto';
      return pane('waiting ' + (c.side === 'party' ? 'party' : 'enemy'), paneHead(app, enc, id, c.side === 'party' || app.state.settings.gmView ? legal : null),
        [h('p', { class: 'muted small' }, c.side === 'party' ? 'Deciding…' : 'Their move. The game asks if one of yours can react.'),
          mine ? h('button', { class: 'take-over', title: `Take ${c.name} off autopilot: you run them too (Q runs only the next hero)`, onclick: () => { G.Battle.setAutopilot(app.state, id, false); app.save(); app.render(); } }, `Take over ${c.name}`) : null]);
    }
    const { model, entry } = sync;
    const cmd = ui.cmd;
    const moveAP = cmd.moveTo && app.ui.lastReach ? app.ui.lastReach[cmd.moveTo.x + ',' + cmd.moveTo.y] : null;
    const planAP = moveAP != null ? { ticks: moveAP, lead: 0 } : entry && entry.affordable ? { ticks: entry.ticks, lead: entry.lead } : null;
    const head = paneHead(app, enc, id, legal, planAP);
    const rerender = () => app.render();
    const bar = usesBar(app, c) ? AB().barOf(c) : null;
    const resolved = bar ? bar.map((ref) => (ref ? slotWays(ref, model, cmd.weapon) : null)) : null;
    // A slot with several ways opens them as a list keyed 'slot:<i>'.
    const list = (k) => (/^slot:/.test(k || '') ? ((resolved && resolved[+k.slice(5)]) || { ways: [] }).ways : model.list ? model.list(k) : model.by[k] || []);
    // Do a way, or (its target not chosen) choose its first target and wait for the next tap.
    const doEntry = (e) => {
      cmd.act = e.key; cmd.castAt = null; cmd.moveTo = null;
      if (e.square) { rerender(); return; }
      // A blow never goes to a friend unasked: one chosen for a spell is dropped for the foe a blow would pick.
      const tc = cmd.target && chars[cmd.target];
      if (e.targets && (!e.targets.some((t) => t.id === cmd.target) || (e.kind === 'strike' && !e.option.spell && tc && tc.side === c.side))) {
        cmd.target = null; cmd.armed = e.key; rerender();
        if (!e.targets.length) toast('No one in sight');
        return;
      }
      const tt = e.targets && e.targets.find((t) => t.id === cmd.target);
      if (!e.affordable && !(approachable(tt) && model.move)) { toast(e.why || 'Not possible now'); rerender(); return; }
      cmd.armed = null;
      declareEntry(app, enc, id, e, cmd);
    };
    const press = (k) => {
      cmd.moveTo = null; cmd.castAt = null;
      if (k === 'move') { cmd.type = 'move'; cmd.open = null; rerender(); return; }
      const ways = list(k);
      if (!ways.length) return;
      cmd.type = k;
      if (ways.length > 1) { cmd.open = k; cmd.act = null; rerender(); return; }
      doEntry(ways[0]);
    };
    const rows = [];
    // Down on the ground: Stand up first, whatever else (U).
    const upE = !bar && c.status.prone && model.by.other.find((e) => e.type === 'standUp');
    if (upE) rows.push(h('button', { class: 'stand-up primary', title: 'You are prone: stand up (U)', onclick: () => declareEntry(app, enc, id, upE, cmd) },
      h('span', null, 'Stand up'), h('span', { class: 'cost' }, costShort(upE))));
    // The weapons in hand: the blows under Thrust, Swing and Shoot are the chosen one's.
    if (model.weapons && model.weapons.length) rows.push(h('div', { class: 'cmd-weapons', role: 'group', 'aria-label': 'Weapon' }, model.weapons.map((w) =>
      h('button', { class: 'wpn-chip' + (w.key === cmd.weapon ? ' on' : ''), 'aria-pressed': w.key === cmd.weapon ? 'true' : 'false', title: w.name,
        onclick: () => { if (cmd.weapon === w.key) return; cmd.weapon = w.key; cmd.act = null; if (MARTIAL.includes(cmd.open)) cmd.open = null; rerender(); } },
      UI.icon ? UI.icon('sword', 14) : null, h('span', null, w.name)))));
    // The target: a tap on the map, or stepped through here (Tab).
    let target = null;
    if (entry && entry.targets && cmd.type !== 'move') {
      target = entry.targets.find((t) => t.id === cmd.target) || null;
      const ts = entry.targets, at = ts.indexOf(target);
      const step = (d) => { cmd.target = ts[at < 0 ? 0 : (at + d + ts.length) % ts.length].id; cmd.moveTo = null; rerender(); };
      const tname = target ? `${chars[target.id].name}${target.distance != null ? ` · ${target.distance} sq` : ''}${target.inReach ? '' : target.tooClose ? ' · too close' : ' · far'}` : 'Tap a figure on the map';
      rows.push(h('div', { id: 'cmd-target', class: 'tgt-strip' },
        ts.length > 1 ? h('button', { class: 'tgt-prev small', type: 'button', title: 'Previous target (Shift+Tab)', 'aria-label': 'Previous target', onclick: () => step(-1) }, '◀') : null,
        h('span', { class: 'tgt-name' + (ts.length ? '' : ' muted') }, ts.length ? tname : 'No one in sight'),
        ts.length > 1 ? h('button', { class: 'tgt-next small', type: 'button', title: 'Next target (Tab)', 'aria-label': 'Next target', onclick: () => step(1) }, '▶') : null));
    }
    const open = cmd.open && list(cmd.open).length > 1 ? cmd.open : null;
    if (bar && cmd.editing != null) {
      // Setting a slot (A7: free, mid-fight too).
      const i = cmd.editing;
      const done = () => { cmd.editing = null; if (app.save) app.save(); rerender(); };
      rows.push(h('div', { class: 'cmd-list' },
        h('div', { class: 'cmd-list-head' }, h('button', { class: 'cmd-back', title: 'Back (Esc)', onclick: () => { cmd.editing = null; rerender(); } }, `◀ Slot ${i === 9 ? 0 : i + 1}`),
          h('button', { class: 'small', type: 'button', 'aria-pressed': app.state.settings.barLabels ? 'true' : 'false', onclick: () => { app.state.settings.barLabels = !app.state.settings.barLabels; if (app.save) app.save(); rerender(); } }, app.state.settings.barLabels ? 'Words: on' : 'Words: off')),
        barPalette(c, app.state.goods || (G.UI.Game && G.UI.Game.world && G.UI.Game.world.pack && G.UI.Game.world.pack.goods) || {}, (ref) => { AB().set(c, i, ref); done(); }, (k) => { AB().usePreset(c, k); done(); })));
    } else if (bar && !open) {
      cmd.open = null;
      rows.push(barView(app, enc, id, c, model, cmd, bar, resolved, entry, { press, doEntry, rerender, hoverCost, approachable }));
    } else if (!open) {
      cmd.open = null;
      rows.push(h('div', { class: 'cmd-grid', role: 'toolbar', 'aria-label': 'Actions' }, model.types.map(([k, label, ic], i) => {
        const ways = k === 'move' ? (model.move ? [model.move] : []) : list(k);
        const one = k !== 'move' && ways.length === 1 ? ways[0] : null;
        const can = k === 'move' ? !!model.move : ways.some((e) => e.affordable || (e.targets && e.targets.some(approachable)));
        return h('button', { class: 'cmd-tab pick-btn' + (cmd.type === k ? ' on' : '') + (can ? '' : ' dim'), disabled: !ways.length, 'aria-pressed': cmd.type === k ? 'true' : 'false',
          title: `${one ? one.label : label} (${i + 1})${one && one.why ? `: ${one.why}` : ways.length > 1 ? `: ${ways.length} ways` : ''}`,
          onmouseenter: () => hoverCost(one), onmouseleave: () => hoverCost(null),
          onclick: () => press(k) },
        UI.icon ? UI.icon(ic, 16) : null, h('span', { class: 'nm' }, label), h('span', { class: 'cost num' }, one ? costShort(one) : ways.length > 1 ? '▸' : ''), h('kbd', null, String(i + 1)));
      })));
    } else {
      const ways = list(open), label = /^slot:/.test(open) ? refName(bar[+open.slice(5)], model) : (model.types.find((t) => t[0] === open) || [])[1];
      const groups = [...new Set(ways.map((e) => e.group))];
      let n = 0;
      rows.push(h('div', { class: 'cmd-list' },
        h('div', { class: 'cmd-list-head' },
          h('button', { class: 'cmd-back', title: 'Back (Esc)', onclick: () => { cmd.open = null; rerender(); } }, '◀ ' + label),
          entry && ways.includes(entry) ? infoButton(entry.label, () => entryInfo(app, enc, c, entry)) : null),
        groups.map((g) => [
          groups.length > 1 && g ? h('div', { class: 'act-group label' }, g) : null,
          ways.filter((e) => e.group === g).map((e) => {
            n += 1;
            return h('button', { class: 'act-line pick-btn' + (e.key === cmd.act ? ' on' : '') + (e.affordable ? '' : ' dim') + (e.spent ? ' spent' : ''), 'data-hint': !e.affordable ? `${e.label}: ${e.why}` : e.spent ? `${e.label}. ${SPENT_HINT}` : e.label,
              title: e.sp ? `${e.label}: ${e.sp}` : null,
              onmouseenter: () => hoverCost(e), onmouseleave: () => hoverCost(null),
              onclick: () => doEntry(e) },
            h('span', { class: 'nm' }, e.short || e.label), h('span', { class: 'num' }, costShort(e)), n <= 9 ? h('kbd', null, String(n)) : h('span'));
          }),
        ])));
    }
    // What the map waits for.
    let hint = null;
    if (cmd.moveTo && moveAP != null) {
      const risky = moveHazards(app, enc, id, cmd.moveTo).length && cmd.hazardOk !== cmd.moveTo.x + ',' + cmd.moveTo.y;
      hint = `${risky ? 'Hazard on the way. ' : ''}Tap the square again to move · ${moveAP}t`;
    } else if (cmd.type === 'move' && model.move) hint = `Tap a square on the map, up to ${model.move.move.maxSquares} squares; again to go.`;
    else if (entry && entry.square && (open || cmd.act === entry.key)) hint = cmd.castAt ? `Tap the square again: ${entry.short || entry.label}` : `Tap a square on the map: ${entry.short || entry.label}`;
    else if (entry && cmd.armed === entry.key && entry.targets && entry.targets.length) hint = `${entry.short || entry.label}: ${target ? `${chars[target.id].name}, tap it again` : 'tap a target'}`;
    if (hint) rows.push(h('p', { class: 'tap-hint' }, hint));
    // The list keeps its scroll through re-renders (a new target); a new button starts it at the top.
    const scrollKey = id + '|' + (open || cmd.type);
    if (typeof document !== 'undefined' && typeof setTimeout === 'function') {
      setTimeout(() => {
        const body = document.querySelector('.cmd .cmd-body');
        if (!body) return;
        body.scrollTop = ui.scroll && ui.scroll.key === scrollKey ? ui.scroll.top : 0;
        body.onscroll = () => { ui.scroll = { key: scrollKey, top: body.scrollTop }; };
      }, 0);
    }
    return pane('', head, rows, [
      h('div', { class: 'cmd-end' },
        h('button', { class: 'end', title: 'Let time pass until the next thing happens; you can still react (E)', onclick: () => finishTurn(app, enc, id) }, 'Wait'),
        repeatButton(app, enc, id),
        infoButton('The clock', () => [
          model.move ? h('p', null, `To move, tap a square on the map (up to ${model.move.move.maxSquares} squares in one move): a silhouette shows where you would stand and the ticks it takes; tap it again to go. The path goes round walls; rough ground costs more. Stepping into a foe's reach, out of it, or twice within it lets them strike at you; one step within it is free.`) : null,
          h('p', null, 'A button does its action at once, on the target shown; tapping a figure on the map picks it, and tapping it again does the chosen action. A button with ▸ opens its list.'),
          h('p', null, 'Every fighter has a clock. Whoever\'s clock is lowest acts next, one action at a time; its ticks go on your clock. A heavy action (a two-handed or power blow, a drawn bow, a gathered spell) lands only when its lead is up, and others act in between.'),
          h('p', null, `A reaction (a block, parry or dodge when a blow comes, a strike at a foe entering your reach, leaving it or stepping twice in it) puts its ticks on your clock too. More than ${G.CONFIG.clock.overreach} ticks ahead of now, you can't react at all.`),
          h('p', null, 'Wait lets time pass until the next thing happens (another\'s action, a blow landing, a beat); R repeats your last action.')])),
    ]);
  }

  // Repeat the fighter's last action (the R key), if it can still be taken as it was.
  function repeatDecl(app, enc, id) {
    const ui = bui(app);
    const d = ui.lastDecl && ui.lastDecl[id];
    if (!d || d.type === 'move') return null;
    const copy = Object.assign({}, d);
    delete copy.ticks; delete copy.lead; delete copy.n; delete copy.tick; delete copy.beat; delete copy.done; delete copy.stamina;
    // A blow again goes where it is best now (autoAim), not where the last one went.
    if (copy.type === 'strike') { delete copy.location; const at = autoAim(enc, app.state.characters, id, { kind: 'strike', option: copy.option }, copy.target); if (at) copy.location = at; }
    return Combat.validate(enc, app.state.characters, Object.assign({}, copy)).err ? null : copy;
  }
  function repeatButton(app, enc, id) {
    const d = repeatDecl(app, enc, id);
    if (!d) return null;
    const chars = app.state.characters;
    const what = d.type === 'strike' || d.type === 'cast' ? d.option.label : (D.ACTIONS[d.type] || { name: d.type }).name;
    return h('button', { class: 'end repeat', title: 'Repeat the last action (R)', onclick: () => declare(app, enc, repeatDecl(app, enc, id)) }, `Again: ${what}${d.target && chars[d.target] ? ' → ' + chars[d.target].name : ''}`);
  }

  function phasePanel(app, enc, legal, sync) {
    const chars = app.state.characters;
    const ui = bui(app);
    const roller = UI.Dice.makeRoller(app);
    if (enc.phase === 'setup' && app.hooks) {
      // Inside the game: the clock starts by itself.
      return pane('waiting', h('div', { class: 'who' }, 'The fight begins'), null);
    }
    if (enc.phase === 'setup') {
      return h('section', { class: 'panel cmd' },
        h('span', { class: 'label' }, 'Ready'),
        h('div', { class: 'who' }, 'Start the clock'),
        h('p', { class: 'muted small' }, ui.mode === 'place' ? 'Tap a token, then a square.' : 'Everyone starts at tick 0 (a side caught off guard later); ties go to SPD, then a d10.'),
        h('div', { class: 'row' },
          h('button', { class: 'primary', onclick: async () => {
            ui.mode = null; ui.placeSel = null;
            await Combat.begin(enc, chars, roller, ioFor(app));
            app.save(); app.render();
          } }, 'Begin'),
          h('button', { class: ui.mode === 'place' ? 'selected' : '', onclick: () => { ui.mode = ui.mode === 'place' ? null : 'place'; ui.placeSel = null; app.render(); } }, ui.mode === 'place' ? 'Done placing' : 'Move tokens')));
    }
    if (enc.phase === 'act' && legal && !ui.busy) return declarePanel(app, enc, legal, sync);
    if (enc.phase === 'act' || enc.phase === 'acting') {
      const id = Combat.currentActor(enc) || enc.actor;
      if (!id || !chars[id]) return pane('waiting', h('div', { class: 'who' }, 'Resolving'), null);
      const mine = chars[id].side === 'party';
      return pane('waiting ' + (mine ? 'party' : 'enemy'), paneHead(app, enc, id, null),
        h('p', { class: 'muted small' }, mine ? 'Acting…' : 'Their move. The game asks if one of yours can react.'));
    }
    if (enc.phase === 'over') return app.hooks && app.hooks.over ? app.hooks.over(app, enc) : lootPanel(app, enc);
    return null;
  }

  // ---- Loot --------------------------------------------------------------
  function lootPanel(app, enc) {
    const s = app.state;
    const chars = s.characters;
    const ui = bui(app);
    const party = s.order.map((id) => chars[id]).filter((c) => c.side === 'party' && !c.status.dead);
    const fallen = enc.ids.map((id) => chars[id]).filter((c) => c.side !== 'party' && !C.isActive(c));
    if (!ui.lootTo || !chars[ui.lootTo]) ui.lootTo = party[0] ? party[0].id : '';
    const to = chars[ui.lootTo];
    const take = (from, item) => {
      if (!to) return;
      if (item === from.armor) from.armor = null;
      else if (item === from.shield) from.shield = null;
      else {
        from.weapons = from.weapons.filter((w) => w !== item);
        if (from.wield === item.id) from.wield = null;
        if (from.sidearm === item.id) from.sidearm = null;
        from.status.dropped = from.status.dropped.filter((x) => x !== item.id);
      }
      to.inventory.items.push(item);
    };
    const rows = [];
    for (const f of fallen) {
      const items = [f.armor, f.shield].concat(f.weapons).filter((it) => it && !(G.DATA.ARMOR[it.type] && G.DATA.ARMOR[it.type].natural));
      rows.push(h('div', { class: 'stack tight' },
        h('div', { class: 'row spread' }, h('b', null, f.name), h('span', { class: 'chip bad' }, f.status.dead ? 'Dead' : C.collapsed(f) ? 'Collapsed' : 'Unconscious')),
        items.map((it) => h('div', { class: 'row spread small' },
          h('span', null, Items.itemName(it), it.durability != null ? h('span', { class: 'muted num' }, ` · dur ${it.durability}`) : null, ' ', h('span', { class: 'chip' }, Items.itemRarity(it))),
          h('button', { class: 'small', disabled: !to, onclick: () => { take(f, it); app.save(); app.render(); } }, 'Take'))),
        (f.inventory.gold || f.inventory.bandages) ? h('div', { class: 'row spread small' },
          h('span', null, `${f.inventory.gold} gold, ${f.inventory.bandages} bandages`),
          h('button', { class: 'small', disabled: !to, onclick: () => { to.inventory.gold += f.inventory.gold; to.inventory.bandages += f.inventory.bandages; f.inventory.gold = 0; f.inventory.bandages = 0; app.save(); app.render(); } }, 'Take')) : null,
        !items.length && !f.inventory.gold && !f.inventory.bandages ? h('span', { class: 'small muted' }, 'Nothing left.') : null));
    }
    return h('section', { class: 'panel cmd' },
      h('span', { class: 'label' }, `After ${enc.beat} beats (tick ${enc.now})`),
      h('div', { class: 'who' }, enc.winner === 'party' ? 'Victory' : enc.winner ? 'Defeat' : 'No one stands'),
      fallen.length && party.length ? h('div', { class: 'stack' },
        h('label', { class: 'inline', for: 'loot-to' }, h('span', { class: 'label' }, 'Loot goes to'), UI.select('loot-to', ui.lootTo, party.map((c) => [c.id, c.name]), (v) => { ui.lootTo = v; app.render(); })),
        rows) : null,
      h('label', { class: 'inline small', for: 'remove-defeated' }, h('input', { id: 'remove-defeated', type: 'checkbox', checked: ui.removeDefeated, onchange: (e) => (ui.removeDefeated = e.target.checked) }), 'Remove defeated enemies from the roster'),
      h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => {
        Combat.cleanup(enc, chars);
        if (ui.removeDefeated) fallen.forEach((f) => app.removeCharacter(f.id, true));
        s.encounter = null;
        app.ui.battleSetup = null;
        ui.mode = null;
        app.save();
        app.go('roster');
        toast('Battle over. Rest to recover.');
      } }, 'End battle')));
  }

  // ---- Combatants: a slim list of names; a name opens that character's sheet ----
  function canSeeAP(app, enc, id) {
    return true; // the timeline is in plain sight
  }

  function rosterView(app, enc) {
    const chars = app.state.characters;
    const actor = Combat.currentActor(enc);
    const ids = enc.clock && Object.keys(enc.clock).length ? Combat.byClock(enc, chars, enc.ids) : enc.ids;
    return h('nav', { class: 'roster-strip', 'aria-label': 'Combatants' }, ids.map((id) => {
      const c = chars[id];
      const max = C.maxStamina(c);
      return h('button', {
        class: `rname ${c.side === 'party' ? '' : 'enemy'} ${C.isActive(c) ? '' : 'down'} ${id === actor ? 'current' : ''}`,
        onclick: () => openSheet(app, enc, id), title: 'Open character sheet',
      },
      h('span', { class: 'nm' }, c.name),
      h('span', { class: 'sub num' }, `${c.stamina}/${max}`, enc.clock && enc.clock[id] != null ? ` · +${Combat.ahead(enc, id)}` : ''),
      downText(enc, c) ? h('span', { class: 'sub down-note' }, downText(enc, c)) : null,
      woundText(c) ? h('span', { class: 'sub wound-note num' }, woundText(c)) : null,
      bar(c.stamina, max));
    }));
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
    document.removeEventListener('keydown', escClose);
  }

  function escClose(e) {
    if (e.key === 'Escape') closeModal();
  }

  // A pop-up character sheet: what matters in a fight, with a link to the full sheet.
  function openSheet(app, enc, id) {
    if (app.hooks && app.hooks.sheet) return app.hooks.sheet(id);
    const chars = app.state.characters;
    const c = chars[id];
    if (!c) return;
    const max = C.maxStamina(c);
    const ai = C.armorInfo(c);
    const w = C.wieldedWeapon(c);
    const attrs = G.CONFIG.attributes.map((a) => h('div', { class: 'd' }, h('span', { class: 'label' }, a), h('b', null, `${C.attr(c, a)}`), C.attr(c, a) < C.attrMax(c, a) ? h('span', { class: 'small muted num' }, `of ${C.attrMax(c, a)}`) : null));
    const feats = Object.keys(c.feats).filter((f) => c.feats[f] > 0 && D.FEATS[f]).map((f) => `${D.FEATS[f].name}${D.FEATS[f].ranks.length > 1 ? ' ' + C.roman(c.feats[f]) : ''}`);
    const seeAP = enc.clock && enc.clock[id] != null;
    const box = h('div', { class: 'modal sheet-pop', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pop-title', onclick: (e) => e.stopPropagation() },
      h('div', { class: 'row spread' },
        h('div', { class: 'stack tight' },
          h('span', { class: 'label' }, `${c.side === 'party' ? 'Party' : 'Enemy'} · level ${c.level}`),
          h('h2', { id: 'pop-title' }, c.name)),
        h('button', { class: 'small', onclick: closeModal, 'aria-label': 'Close' }, 'Close')),
      h('div', { class: 'stack tight' },
        h('div', { class: 'row spread small' }, h('span', { class: 'num' }, `Stamina ${c.stamina}/${max} · regen ${C.regen(c)}`), seeAP ? h('span', { class: 'num' }, `ready at tick ${Combat.readyAt(enc, id)}`) : h('span', { class: 'muted' }, '')),
        bar(c.stamina, max)),
      UI.Cards.statusChips(c).length ? h('div', { class: 'row', style: { gap: '4px' } }, UI.Cards.statusChips(c)) : null,
      h('div', { class: 'derived attrs' }, attrs),
      h('div', { class: 'stack tight small' },
        h('div', null, h('b', null, 'Wielding: '), w ? Items.itemName(w) : 'Unarmed'),
        c.weapons.length > 1 ? h('div', null, h('b', null, 'Also carrying: '), c.weapons.filter((x) => x !== w).map(Items.itemName).join(', ')) : null,
        h('div', null, h('b', null, 'Armor: '), c.armor ? `${Items.itemName(c.armor)} · durability ${ai.durability}/${ai.maxDurability}` : 'none'),
        c.shield ? h('div', null, h('b', null, 'Shield: '), `${Items.itemName(c.shield)} · durability ${c.shield.durability}`) : null,
        c.inventory.arrows || c.inventory.bodkins ? h('div', null, h('b', null, 'Arrows: '), `${c.inventory.arrows || 0} broadhead, ${c.inventory.bodkins || 0} bodkin`) : null,
        (c.trinkets || []).length ? h('div', null, h('b', null, 'Wearing: '), c.trinkets.map((t) => t.name).join(', ')) : null,
        c.traits && c.traits.aura ? h('div', null, h('b', null, 'Aura: '), `${c.traits.aura.name || 'aura'} — foes within ${c.traits.aura.radius} squares lose ${c.traits.aura.stamina} stamina each round${c.traits.aura.cond ? ` and fall into ${G.CONFIG.conditions[c.traits.aura.cond].name.toLowerCase()}` : ''}`) : null,
        h('div', null, h('b', null, 'Bandages: '), c.inventory.bandages)),
      feats.length ? h('details', { class: 'feat-tree' }, h('summary', null, h('span', null, 'Feats'), h('span', { class: 'muted' }, feats.length)), h('p', { class: 'small', style: { padding: '8px 12px' } }, feats.join(', '))) : null,
      h('div', { class: 'row spread' },
        h('span', { class: 'small muted' }, 'Edits happen on the full sheet.'),
        h('button', { class: 'small', onclick: () => { closeModal(); app.go('sheet', id); } }, 'Open full sheet')));
    const root = document.getElementById('modal-root');
    root.innerHTML = '';
    root.appendChild(h('div', { class: 'modal-backdrop', onclick: closeModal }, box));
    document.addEventListener('keydown', escClose);
  }

  function declsView(app, enc) {
    const chars = app.state.characters;
    const live = enc.decls.filter((d) => d.declaredPass != null);
    if (!live.length) return null;
    const viewer = app.state.settings.gmView ? null : Combat.currentActor(enc);
    const ui = bui(app);
    return h('details', { class: 'panel fold', open: !!ui.showDecls, ontoggle: (e) => (ui.showDecls = e.target.open) },
      h('summary', null, h('h3', null, 'Declared this round'), h('span', { class: 'small muted' }, `${live.length} · ${viewer ? `as ${chars[viewer].name} sees it` : 'GM view'}`)),
      h('div', { class: 'decls' }, live.map((d) => {
        const desc = viewer === null && app.state.settings.gmView ? Combat.describeDecl(enc, chars, d, d.actor) : Combat.describeDecl(enc, chars, d, viewer);
        return h('div', { class: 'decl' + (desc.hidden ? ' hidden' : '') + (d.done ? ' done' : '') }, h('span', { class: 'p' }, 'P' + d.declaredPass), h('span', null, desc.text));
      })));
  }

  function logView(app, enc) {
    const ui = bui(app);
    const last = enc.log.length ? enc.log[enc.log.length - 1].text : 'Nothing has happened yet.';
    const box = h('div', { class: 'log', id: 'battle-log' }, enc.log.slice(-200).map((l) => h('div', { class: 'l ' + (l.cls || '') }, l.text)));
    requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; });
    return h('details', { class: 'panel fold', open: ui.showLog !== false && (ui.showLog || window.matchMedia('(min-width: 921px)').matches), ontoggle: (e) => (ui.showLog = e.target.open) },
      h('summary', null, h('h3', null, 'Battle log'), h('span', { class: 'small muted last' }, last)),
      enc.log.length ? box : null);
  }

  // ---- Computer-run actions -------------------------------------------------
  // ms before a computer-run fighter's action when it follows another fighter's (the banner plays for 1.1 s), and when
  // it follows its own.
  const AI_PACE = { first: 1250, next: 900 };
  function scheduleAI(app, enc) {
    const chars = app.state.characters;
    if (app.hooks && app.hooks.autoStart && enc.phase === 'setup' && !app.ui.starting) {
      app.ui.starting = true;
      setTimeout(async () => {
        app.ui.starting = false;
        if (app.state.encounter !== enc || enc.phase !== 'setup') return;
        await Combat.begin(enc, chars, UI.Dice.makeRoller(app), ioFor(app));
        app.save();
        app.render();
      }, 500);
      return;
    }
    if (enc.phase !== 'act') return;
    const id = Combat.currentActor(enc);
    if (!id || !aiControlled(app, chars[id]) || app.ui.aiPending || bui(app).busy) return;
    app.ui.aiPending = true;
    // Paced so it can be watched (the user, 2026-11-09): a computer-run turn's first action waits for the turn
    // banner to clear (AI_PACE.first), each after it AI_PACE.next, so the banner never hides what they do.
    const first = app.ui.aiTurn !== id;
    app.ui.aiTurn = id;
    setTimeout(async () => {
      // The player may have taken this hero over meanwhile (lead mode).
      if (app.state.encounter !== enc || enc.phase !== 'act' || Combat.currentActor(enc) !== id || !aiControlled(app, chars[id])) { app.ui.aiPending = false; app.render(); return; }
      try { await Combat.submit(enc, chars, G.AI.choose(enc, chars, id), ioFor(app)); } finally { app.ui.aiPending = false; }
      app.save();
      app.render();
    }, first ? AI_PACE.first : AI_PACE.next);
  }

  function view(app) {
    const enc = app.state.encounter;
    if (!enc) return setupView(app);
    const chars = app.state.characters;
    const legal = enc.phase === 'act' ? Combat.legalActions(enc, chars, Combat.currentActor(enc)) : null;
    scheduleAI(app, enc);
    const human = legal && !aiControlled(app, chars[Combat.currentActor(enc)]);
    const sync = human ? syncCommand(app, enc, legal) : null;
    if (legal && !human && bui(app).mode !== 'place') { bui(app).mode = null; bui(app).pending = null; }
    const status = enc.phase === 'act' || enc.phase === 'acting' ? `${(app.state.characters[enc.actor] || {}).name || ''} acts` : enc.phase === 'over' ? 'The fight is over' : '';
    return h('div', { class: 'battle-view' },
      h('div', { class: 'battle-head' },
        h('h1', null, enc.phase !== 'setup' ? `Tick ${enc.now} · beat ${enc.beat + 1}` : 'Battle'),
        h('span', { class: 'small muted' }, status),
        enc.phase !== 'over' && !app.hooks ? UI.confirmButton('Abandon', 'Abandon? Wounds stay', () => {
          Combat.cleanup(enc, chars);
          app.state.encounter = null;
          app.ui.battleSetup = null;
          app.save(); app.render();
        }) : null),
      h('div', { class: 'battle' },
        rosterView(app, enc),
        h('div', { class: 'battle-map' }, mapView(app, enc, legal)),
        h('div', { class: 'battle-side stack' }, phasePanel(app, enc, legal, sync), declsView(app, enc), logView(app, enc))));
  }

  UI.Views.battle = view;
  // The pieces the game's own battle screen (src/ui/game/screens/battle.js) reuses.
  UI.Views.battleParts = { barPalette, slotName, bui, mapState, cellClick, declarePanel, phasePanel, scheduleAI, syncCommand, aiControlled, openInfo, closeModal, declare, declareMove, declareEntry, finishTurn, repeatDecl, clockMeter, ioFor, reactionModel, blowPreview, autoAim, foreseeBlow, oddsText, woundText, downText, TILE_GLYPH };
})(globalThis.BBB);
