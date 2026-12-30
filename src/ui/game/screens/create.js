/*
 * New game (the user, 2026-11-02): the portraits of every hero who can start (start.yaml presets and recruits); pick
 * one to six (rules.yaml game.party.size), then begin with them as they are or edit them first: name, attributes, feats, words and gear. Those
 * not picked wait to be recruited, but for those with no home (New Game only).
 */
(function (G) {
  'use strict';
  const UI = G.UI;
  const { h, tip, icon, toast } = UI;
  const C = G.Character;
  const Items = G.Items;
  const Sprites = UI.Sprites;

  const ATTR_BLURB = { STR: 'Force: damage, grappling, carrying heavy gear', CON: 'Toughness: shock, bleeding, poison; regeneration with WIL', DEX: 'Aim, parry, locks, traps', SPD: 'Initiative, AP, movement, stealth', INT: 'Magic, lore, deception', WIL: 'Resolve: acting through wounds, coming round, regeneration, resisting magic', WIS: 'Perception, reading people', CHA: 'Charm, appeal, bargaining' };
  // Standard spells (tier I, no school feat needed) a new caster may start with.
  const STANDARD = () => Object.entries(G.CONFIG.magic.book.spells).filter(([, d]) => d.tier === 1 && !d.signature).map(([id]) => id);
  const SIZE = () => G.CONFIG.game.party.size;
  const keyOf = (hero) => hero.id || hero.name;
  // The start cities (start.yaml starts); the draft holds the one picked, Isdi (`start`) until the player says otherwise.
  const starts = () => (G.Content.world.start || {}).starts || [];
  const startId = (st) => (starts().find((s) => s.id === st.start) || G.World.startOf() || {}).id;
  const startName = (st) => (G.World.startOf(st && st.start) || {}).name || 'town';
  const begin = (game, specs) => { const id = startId(picks(game)); game.draft = null; game.newGame(specs, null, id); };
  const clone = (x) => JSON.parse(JSON.stringify(x));

  // What a hero carries, in a few words: the weapon in hand and the armor.
  function gearLine(c) {
    const w = C.wieldedWeapon(c);
    return [w ? Items.itemName(w) : 'unarmed', c.armor ? Items.itemName(c.armor) : 'no armor'].join(', ');
  }

  // ---- The portraits ------------------------------------------------------------------------------------------------
  // The new party being drawn up lives on the game (game.go clears game.ui), so going back from the editor keeps the
  // picks, and going on to it again keeps the edits for the same heroes. The title's New Game starts it afresh.
  function picks(game) {
    if (!game.draft) game.draft = { picked: [], start: null, members: null, pools: null, keys: null, slot: 0 };
    return game.draft;
  }
  function editPicks(game, st, chosen) {
    const keys = chosen.map(keyOf);
    if (!st.members || String(st.keys) !== String(keys)) { st.members = chosen.map((x) => clone(G.World.settle(x))); st.pools = chosen.map(spent); st.keys = keys; st.slot = 0; }
    game.go('create');
  }

  // The land behind the start cities: coast and country only, no streets or dungeons (nobody has walked it yet). A pixel
  // is LAND squares across and takes the commonest ground around it (one with no colour doesn't count); past the drawn regions is sea.
  const LAND = 4;
  let land = null;
  function landCanvas(F) {
    const places = G.Content.world.places;
    if (land && land.places === places) return land.cv;
    const W = F.cols * F.RW, H = F.rows * F.RH, sq = new Array(W * H);
    const cv = h('canvas', { class: 'start-land', width: W / LAND, height: H / LAND, 'aria-hidden': 'true' });
    const ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) return cv;
    let sea = null;
    for (const [id, p] of F.regions) {
      const g = G.Explore.grid(id), T = (UI.Tilemap.tileset((p.look || {}).tileset) || {}).terrains || {};
      if (!sea && T.sea) sea = T.sea.color;
      const x0 = (p.world[1] - F.c0) * F.RW, y0 = (p.world[0] - F.r0) * F.RH, colors = {};
      const colorOf = (ch) => {
        const def = g.legend[ch], gr = G.Explore.groundOf(ch) || G.Explore.groundOf((def || {}).on) || g.under;
        return (gr && ((T[gr.tile] || {}).color || gr.color)) || 'none';
      };
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
        const ch = g.rows[y][x];
        sq[(y0 + y) * W + x0 + x] = ch in colors ? colors[ch] : (colors[ch] = colorOf(ch));
      }
    }
    for (let py = 0; py < cv.height; py++) for (let px = 0; px < cv.width; px++) {
      const n = {};
      let best = null;
      for (let y = (py - 1) * LAND; y < (py + 2) * LAND; y += 2) for (let x = (px - 1) * LAND; x < (px + 2) * LAND; x += 2) {
        const c = (x >= 0 && y >= 0 && x < W && y < H && sq[y * W + x]) || sea;
        if (c && c !== 'none' && (n[c] = (n[c] || 0) + 1) > (n[best] || 0)) best = c;
      }
      ctx.fillStyle = best || '#4a6a34'; ctx.fillRect(px, py, 1, 1);
    }
    land = { places, cv };
    return cv;
  }

  // Where the party begins, and where it wakes when left for dead (world.home): the cities by name on a small map.
  function startPicker(game, st) {
    const cur = startId(st), F = UI.worldFrame();
    const spot = (s) => {
      const go = G.World.startGo(s.id), p = G.Content.world.places[go.to];
      if (!F || !p.world || !go.arrive) return null;
      return { x: ((p.world[1] - F.c0) * F.RW + go.arrive.x + 0.5) / (F.cols * F.RW), y: ((p.world[0] - F.r0) * F.RH + go.arrive.y + 0.5) / (F.rows * F.RH) };
    };
    return h('div', { class: 'start-map', role: 'radiogroup', 'aria-label': 'Start city' },
      F ? landCanvas(F) : null,
      starts().map((s) => {
        const at = spot(s);
        return h('button', { class: 'start-city' + (s.id === cur ? ' selected' : '') + (at && at.y < 0.5 ? ' below' : ''), role: 'radio', 'aria-checked': String(s.id === cur), 'data-start': s.id,
          style: at ? { left: at.x * 100 + '%', top: at.y * 100 + '%' } : { position: 'static' },
          onclick: () => { st.start = s.id; game.render(); } }, h('i', { class: 'start-dot' }), h('b', null, s.name));
      }));
  }

  function heroCard(game, st, hero) {
    const c = G.World.makeCharacter(hero);
    const k = keyOf(hero), at = st.picked.indexOf(k), on = at >= 0;
    const toggle = () => {
      if (on) st.picked.splice(at, 1);
      else if (st.picked.length >= SIZE()) { toast(`A party is ${SIZE()} at most. Take someone out first.`); return; }
      else st.picked.push(k);
      game.render();
    };
    return h('button', { class: 'hero-card' + (on ? ' selected' : ''), 'aria-pressed': String(on), 'data-hero': k, title: hero.blurb || null, onclick: toggle },
      on ? h('span', { class: 'hero-pick num', 'aria-label': `Pick ${at + 1}` }, String(at + 1)) : null,
      h('div', { class: 'alcove' }, Sprites.figure(c, 3)),
      h('b', { class: 'hero-name' }, hero.name),
      h('span', { class: 'small muted' }, `Level ${c.level} · ${gearLine(c)}`));
  }

  UI.Screens.heroes = function (game) {
    const st = picks(game);
    const all = G.World.heroes();
    const chosen = st.picked.map((k) => all.find((x) => keyOf(x) === k)).filter(Boolean);
    const n = chosen.length;
    return h('div', { class: 'create' },
      h('div', { class: 'view-head compact' },
        h('div', { class: 'row' }, h('h1', null, 'Choose your company'), tip(`Pick up to ${SIZE()}. Most of those you leave wait in reserve: you can take them on later, to fill a place or take a fallen friend's.`, 'Your company')),
        h('button', { onclick: () => game.go('title') }, 'Back')),
      h('p', { class: 'muted small' }, n ? `${n} of ${SIZE()} chosen: ${chosen.map((x) => x.name).join(', ')}.` : `Pick 1 to ${SIZE()} heroes.`),
      h('div', { class: 'hero-grid' }, all.map((hero) => heroCard(game, st, hero))),
      h('div', { class: 'row' }, h('h2', null, 'Start city'), tip('Where the party begins. It is home: you wake there when left for dead, and it is where you rise again.', 'Start city')),
      startPicker(game, st),
      h('div', { class: 'row create-foot' },
        h('button', { class: 'primary big', disabled: !n, onclick: () => begin(game, chosen.map(clone)) }, 'Begin'),
        h('button', { class: 'big', disabled: !n, onclick: () => editPicks(game, st, chosen) }, 'Edit Characters'),
        n && n < SIZE() ? h('span', { class: 'small muted' }, `${SIZE() - n} place${SIZE() - n === 1 ? '' : 's'} left empty: recruit them on the road.`) : null));
  };

  // ---- Editing the chosen ---------------------------------------------------------------------------------------------
  const spent = (m) => Object.values(m.attrs).reduce((t, v) => t + v, 0);

  // The character as built, and which of its feats could not be taken in order (a prerequisite removed) and why.
  function build(m) {
    const base = G.World.makeCharacter(Object.assign({}, m, { feats: [] }));
    const skipped = [];
    for (const f of m.feats) { const r = C.canTakeFeat(base, f); if (r.ok) C.addFeat(base, f); else skipped.push({ f, why: r.reason }); }
    return { c: base, skipped };
  }

  function problems(m, pool) {
    const p = [];
    const { c, skipped } = build(m);
    if (!m.name.trim()) p.push('needs a name');
    if (spent(m) !== pool) p.push(`spend all ${pool} attribute points (${spent(m)} spent)`);
    for (const s of skipped) p.push(`${(G.DATA.FEATS[s.f] || {}).name || s.f}: ${s.why.toLowerCase()}`);
    if (((m.skills || {}).arcane || 0) > 0 && !(m.spells || []).length) p.push('a caster needs a spell');
    void c;
    return p;
  }

  const sel = (id, label, value, options, onchange, cls) => h('label', { class: 'pick ' + (cls || '') },
    h('span', { class: 'label' }, label),
    h('select', { id, 'aria-label': label, onchange: (e) => onchange(e.target.value) }, options.map((o) => (o.group
      ? h('optgroup', { label: o.group }, o.items.map(([v, l, dis]) => h('option', { value: v, selected: String(v) === String(value), disabled: !!dis }, l)))
      : h('option', { value: o[0], selected: String(o[0]) === String(value), disabled: !!o[2] }, o[1])))));

  // Materials a starting item may be made of (nothing exotic): its usual one and the ordinary others it allows.
  const ordinary = (ids) => ids.filter((id, i) => ids.indexOf(id) === i && G.DATA.MATERIALS[id] && !G.DATA.MATERIALS[id].exotic);
  const armorMaterials = (t) => ordinary([G.DATA.ARMOR[t].material].concat(G.DATA.ARMOR[t].materials || []));
  const weaponMaterials = (t) => { const m = G.DATA.WEAPONS[t].material; return (G.DATA.MATERIALS[m] || {}).metal ? ordinary([m, 'bronze', 'iron', 'steel']) : [m]; };
  const shieldMaterials = () => Object.keys(G.DATA.SHIELD_MATERIALS).filter((id) => !(G.DATA.MATERIALS[id] || {}).exotic);
  const matName = (id) => (G.DATA.MATERIALS[id] || G.DATA.SHIELD_MATERIALS[id] || {}).name || id;
  const wieldable = () => Object.entries(G.DATA.WEAPONS).filter(([, w]) => !w.natural);

  // The gear: armor, the weapon in hand and the one at the belt (or in the off hand), the shield; each with a material.
  function gearEditor(game, m, c) {
    const set = () => game.render();
    const main = C.wieldedWeapon(c);
    const second = c.weapons.find((w) => w.id === (c.offhand || c.sidearm));
    // The editor writes the gear as item specs, starting from what the hero has now.
    const weapons = () => [main && { weapon: main.type, material: Items.materialOf(main) }, second && { weapon: second.type, material: Items.materialOf(second) }];
    const setWeapons = (list) => { m.weaponItems = list.filter(Boolean); };
    const armorT = c.armor && c.armor.type !== 'none' ? c.armor.type : '';
    const shieldT = c.shield ? c.shield.size : '';
    const twoHanded = main && G.DATA.WEAPONS[main.type].hands === 2;
    const rows = [
      h('div', { class: 'row2' },
        sel('gear-armor', 'Armor', armorT, [['', 'None']].concat(Object.entries(G.DATA.ARMOR).filter(([, a]) => !a.natural).map(([id, a]) => [id, a.name])),
          (v) => { m.armorItem = v ? { armor: v, material: G.DATA.ARMOR[v].material } : null; set(); }),
        armorT ? sel('gear-armor-mat', 'Of', Items.materialOf(c.armor), armorMaterials(armorT).map((id) => [id, matName(id)]), (v) => { m.armorItem = { armor: armorT, material: v }; set(); }) : h('span')),
      h('div', { class: 'row2' },
        sel('gear-main', 'In hand', main ? main.type : '', wieldable().map(([id, w]) => [id, w.name]), (v) => {
          const list = weapons(); list[0] = { weapon: v, material: G.DATA.WEAPONS[v].material }; setWeapons(list);
          if (G.DATA.WEAPONS[v].hands === 2) m.shieldItem = null;
          if (/bow/.test(v) && !m.arrows) m.arrows = 20;
          set();
        }),
        main ? sel('gear-main-mat', 'Of', Items.materialOf(main), weaponMaterials(main.type).map((id) => [id, matName(id)]), (v) => { const list = weapons(); list[0].material = v; setWeapons(list); set(); }) : h('span')),
      h('div', { class: 'row2' },
        sel('gear-second', 'At the belt', second ? second.type : '', [['', 'None']].concat(wieldable().filter(([, w]) => w.hands === 1).map(([id, w]) => [id, w.name + (w.offhand ? ' (off hand)' : '')])), (v) => {
          const list = weapons(); list[1] = v ? { weapon: v, material: G.DATA.WEAPONS[v].material } : null; setWeapons(list); set();
        }),
        second ? sel('gear-second-mat', 'Of', Items.materialOf(second), weaponMaterials(second.type).map((id) => [id, matName(id)]), (v) => { const list = weapons(); list[1].material = v; setWeapons(list); set(); }) : h('span')),
      h('div', { class: 'row2' },
        sel('gear-shield', 'Shield', shieldT, [['', 'None']].concat(Object.entries(G.DATA.SHIELDS).map(([id, s]) => [id, s.name, twoHanded])),
          (v) => { m.shieldItem = v ? { shield: v, material: 'wood' } : null; set(); }),
        shieldT ? sel('gear-shield-mat', 'Of', c.shield.material, shieldMaterials().map((id) => [id, matName(id)]), (v) => { m.shieldItem = { shield: shieldT, material: v }; set(); }) : h('span')),
    ];
    return h('section', { class: 'stack tight' },
      h('div', { class: 'row spread' }, h('span', { class: 'label' }, 'Gear'), tip('What they set out with. Find or buy anything exotic later. A two-handed weapon leaves no hand for a shield.', 'Gear')),
      rows,
      /bow/.test(main ? main.type : '') ? h('p', { class: 'small muted' }, `${m.arrows || 0} arrows`) : null);
  }

  // Feats: what they have (each can go), and a list of what they could take next, up to their level's budget.
  function featEditor(game, m, c, skipped) {
    const set = () => game.render();
    const budget = C.featBudget(c), have = m.feats.length;
    const name = (id) => (G.DATA.FEATS[id] || {}).name || id;
    const chips = m.feats.map((id, i) => {
      const bad = skipped.find((s) => s.f === id);
      return h('span', { class: 'chip feat-chip' + (bad ? ' warn' : ''), title: bad ? bad.why : (G.DATA.FEATS[id] || {}).effect || '' },
        name(id),
        h('button', { class: 'chip-x', 'aria-label': `Remove ${name(id)}`, onclick: () => { m.feats.splice(i, 1); set(); } }, icon('close', 9)));
    });
    const ui = game.ui.createTree || (game.ui.createTree = {});
    return h('section', { class: 'stack tight' },
      h('div', { class: 'row spread' }, h('span', { class: 'label' }, 'Feats'),
        h('span', { class: 'row' }, tip('Feats buy efficiency and options, not raw stats. Some need others first, or several in their tree. More come with levels, at the Training Yard.', 'Feats'), h('span', { class: `chip ${have === budget ? 'ok' : 'warn'}` }, `${have}/${budget}`))),
      h('div', { class: 'row wrap' }, chips.length ? chips : h('span', { class: 'small muted' }, 'None yet.')),
      UI.FeatTree.view({
        c, tree: ui.tree, sel: ui.sel,
        onTree: (id) => { ui.tree = id; ui.sel = null; set(); },
        onSel: (id) => { ui.sel = id; set(); },
        feats: (t) => Object.values(G.DATA.FEATS).filter((f) => f.tree === t.id && f.auto),
        can: (f) => C.canTakeFeat(c, f.id),
        action: (f) => (C.canTakeFeat(c, f.id).ok ? h('button', { class: 'primary', onclick: () => { m.feats.push(f.id); set(); } }, C.rank(c, f.id) ? `Add rank ${C.rank(c, f.id) + 1}` : 'Add') : null),
      }));
  }

  // Skills: the level's points (rules.yaml skills), each 0–10. Feats need them, so they come first.
  function skillEditor(game, m, c) {
    m.skills = m.skills || {};
    const used = Object.values(m.skills).reduce((t, n) => t + n, 0);
    const left = C.skillBudget(c) - used;
    const set = () => game.render();
    return h('section', { class: 'stack tight' },
      h('div', { class: 'row spread' }, h('span', { class: 'label' }, 'Skills'), h('span', { class: 'row' },
        tip(`${C.skillBudget(c)} points at level ${c.level}, 0 to ${(G.CONFIG.skills || {}).max || 10} each, +1 a rank to the rolls each governs. A feat tree's skill opens its tiers (novice 1, apprentice 3, adept 5, expert 7, master 9). Points left can be spent later.`, 'Skills'),
        h('span', { class: `chip ${left === 0 ? 'ok' : 'warn'}` }, `${left} left`))),
      UI.Bits.skillGrid({ edit: true, left, rank: (id) => m.skills[id] || 0,
        canLower: (id) => (m.skills[id] > 0 ? { ok: true } : { ok: false, reason: 'None to take back' }),
        raise: (id) => { m.skills[id] = (m.skills[id] || 0) + 1; set(); },
        lower: (id) => { m.skills[id] -= 1; if (!m.skills[id]) delete m.skills[id]; set(); } }));
  }

  function memberEditor(game, st) {
    const m = st.members[st.slot];
    const pool = st.pools[st.slot];
    const P = G.CONFIG.game.party;
    const { c, skipped } = build(m);
    const left = pool - spent(m);
    const set = () => game.render();
    const attr = (a) => h('div', { class: 'astep', title: ATTR_BLURB[a] },
      h('span', { class: 'label' }, a),
      h('div', { class: 'row stepper' },
        h('button', { class: 'step', disabled: m.attrs[a] <= P.attrMin, 'aria-label': `Lower ${a}`, onclick: () => { m.attrs[a]--; set(); } }, icon('minus', 10)),
        h('span', { class: 'num val' }, m.attrs[a]),
        h('button', { class: 'step', disabled: m.attrs[a] >= P.attrMax || left <= 0, 'aria-label': `Raise ${a}`, onclick: () => { m.attrs[a]++; set(); } }, icon('plus', 10))));
    const casts = ((m.skills || {}).arcane || 0) > 0;
    const book = G.CONFIG.magic.book.spells;
    const spells = STANDARD().concat((m.spells || []).filter((n) => !STANDARD().includes(n)));
    return h('div', { class: 'create-grid' },
      h('div', { class: 'create-doll' },
        h('div', { class: 'alcove big' }, Sprites.figure(c, 7)),
        h('label', { class: 'pick' }, h('span', { class: 'label' }, 'Name'), h('input', { id: 'cname', value: m.name, maxlength: 24, oninput: (e) => { m.name = e.target.value; refreshTabs(); }, onchange: set })),
        h('span', { class: 'small muted' }, `Level ${c.level}`)),
      h('div', { class: 'create-form' },
        h('section', { class: 'stack tight' },
          h('div', { class: 'row spread' }, h('span', { class: 'label' }, 'Attributes'), h('span', { class: 'row' }, tip(`${pool} points, ${P.attrMin} to ${P.attrMax} each. Attributes only rise further through Conditioning feats; levels do not raise them.`, 'Attributes'), h('span', { class: `chip ${left === 0 ? 'ok' : 'warn'}` }, `${left} left`))),
          h('div', { class: 'attrs' }, G.CONFIG.attributes.map(attr))),
        skillEditor(game, m, c),
        featEditor(game, m, c, skipped),
        casts ? h('section', { class: 'stack tight' },
          h('div', { class: 'row spread' }, h('span', { class: 'label' }, 'Spells known'), tip('Standard spells any caster may know. More come from spell books and teachers. A caster begins knowing at least one.', 'Spells')),
          h('div', { class: 'row wrap' }, spells.map((n) => { const on = (m.spells || []).includes(n); return h('button', { class: 'chip' + (on ? ' ok' : ''), 'aria-pressed': String(on), onclick: () => { m.spells = on ? m.spells.filter((x) => x !== n) : (m.spells || []).concat(n); set(); } }, book[n].name); }))) : null,
        gearEditor(game, m, c)));
  }

  function refreshTabs() {
    const st = UI.Game.draft;
    if (!st || !st.members) return;
    document.querySelectorAll('[data-slot-tab]').forEach((el) => { el.textContent = st.members[Number(el.dataset.slotTab)].name || '—'; });
  }

  UI.Screens.create = function (game) {
    const st = game.draft;
    if (!st || !st.members || !st.members.length) return UI.Screens.heroes(game);
    const bad = st.members.map((m, i) => problems(m, st.pools[i]));
    const ok = bad.every((p) => !p.length);
    return h('div', { class: 'create' },
      h('div', { class: 'view-head compact' },
        h('div', { class: 'row' }, h('h1', null, 'Your company'), tip('Change what you like: names, attributes, feats and gear. Each keeps a separate pool of attribute points and their level\'s feats.', 'Your company')),
        h('button', { onclick: () => game.go('heroes') }, 'Back to the heroes')),
      h('div', { class: 'tabs members', role: 'tablist' }, st.members.map((m, i) => h('button', { class: `tab ${st.slot === i ? 'active' : ''}`, role: 'tab', 'aria-selected': st.slot === i, onclick: () => { st.slot = i; game.render(); } },
        Sprites.portrait(build(m).c, 28), h('span', { 'data-slot-tab': i }, m.name || '—'), bad[i].length ? h('span', { class: 'chip warn', title: bad[i].join('; ') }, '!') : h('span', { class: 'chip ok' }, '✓')))),
      bad[st.slot].length ? h('p', { class: 'small warn-text' }, 'Needs: ' + bad[st.slot].join('; ') + '.') : null,
      memberEditor(game, st),
      h('div', { class: 'row create-foot' },
        h('button', { class: 'primary big', disabled: !ok, onclick: () => begin(game, st.members.map((m) => Object.assign({}, m, { name: m.name.trim() }))) }, `Begin in ${startName(st)}`),
        !ok ? h('span', { class: 'small muted' }, 'Every hero needs a name, all their points spent, and feats they can hold. Hover the ! on a tab.') : null));
  };
})(globalThis.BBB);
