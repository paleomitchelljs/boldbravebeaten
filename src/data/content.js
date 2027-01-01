/*
 * Content: loads the YAML files in data/ and installs them.
 *
 * One registry says which file feeds which catalog. Engine catalogs (armor, weapons, feats,
 * monsters…) are filled in place so every module holding a reference sees the change; game
 * content (items, factions, places…) lands in Content.world. Installing is repeatable: the
 * Bench re-installs edited files without a reload.
 *
 * Node reads the files with fs (Content.loadSync); the browser fetches them (Content.load).
 */
(function (G) {
  'use strict';
  const Y = G.Yaml;

  const replaceObject = (target, src) => {
    for (const k of Object.keys(target)) delete target[k];
    Object.assign(target, src || {});
  };

  // Each entry: file, key (in Content.world for game content), install(data) for engine catalogs.
  const REGISTRY = [
    { file: 'rules.yaml', optional: true, install: (d) => G.Content.applyRules(d) },
    { file: 'armor.yaml', install: (d) => replaceObject(G.DATA.ARMOR, d) },
    { file: 'shields.yaml', install: (d) => { replaceObject(G.DATA.SHIELDS, d.types); replaceObject(G.DATA.SHIELD_MATERIALS, d.materials); } },
    { file: 'materials.yaml', install: (d) => replaceObject(G.DATA.MATERIALS, d) },
    { file: 'origins.yaml', install: (d) => replaceObject(G.DATA.ORIGINS, d) },
    { file: 'crafts.yaml', install: (d) => replaceObject(G.DATA.CRAFTS, d) },
    { file: 'enchantments.yaml', install: (d) => replaceObject(G.DATA.ENCHANTMENTS, d) },
    { file: 'weapons.yaml', install: (d) => replaceObject(G.DATA.WEAPONS, d) },
    { file: 'feats.yaml', install: installFeats },
    { file: 'spells.yaml', install: (d) => replaceObject(G.CONFIG.magic.book, d) },
    { file: 'monsters.yaml', install: (d) => replaceObject(G.Enemies.MONSTERS, d) },
    { file: 'foes.yaml', install: (d) => replaceObject(G.Enemies.TEMPLATES, d) },
    // Game content (kept in Content.world.<key>).
    { file: 'items.yaml', key: 'items' },
    { file: 'skills.yaml', key: 'skills' },
    { file: 'factions.yaml', key: 'factions' },
    { file: 'voices.yaml', key: 'voices' },
    { file: 'npcs.yaml', key: 'npcs' },
    // The townsfolk of the generated towns (tools/citygen.js), placeholders: merged over npcs.yaml's.
    { file: 'citizens.yaml', key: 'npcs', merge: true, optional: true },
    { file: 'places.yaml', key: 'places' },
    // The open world's outdoor places, generated (tools/worldgen.js): merged over places.yaml's, field by field (a town's
    // entry may be only `at`, where it stands on the overworld).
    { file: 'outdoors.yaml', key: 'places', merge: 'fields', optional: true },
    // The towns' streets, generated (tools/citygen.js): each entry's fields (map, legend, look…) laid over the town of
    // that id in places.yaml, which keeps its name, locations and services.
    { file: 'cities.yaml', key: 'places', merge: 'fields', optional: true },
    { file: 'quests.yaml', key: 'quests' },
    { file: 'start.yaml', key: 'start' },
    { file: 'calendar.yaml', key: 'calendar' },
    { file: 'art.yaml', key: 'art' },
    { file: 'tilesets.yaml', key: 'tilesets' },
    { file: 'fx.yaml', key: 'fx' },
    { file: 'icons.yaml', key: 'icons' },
  ];

  function installFeats(trees) {
    G.DATA.TREES.length = 0;
    for (const k of Object.keys(G.DATA.FEATS)) delete G.DATA.FEATS[k];
    for (const t of trees || []) {
      G.DATA.TREES.push({ id: t.id, name: t.name, attrs: t.attrs, group: t.group || null, skill: t.skill || null, branches: t.branches || [] });
      for (const id of Object.keys(t.feats || {})) {
        const f = t.feats[id];
        G.DATA.FEATS[id] = Object.assign({ id, tree: t.id, requires: [], effect: '', auto: false }, f);
      }
    }
  }

  // rules.yaml: deep-merged over CONFIG, so a tuned number can live beside the content.
  const base = {};
  function applyRules(d) {
    const merge = (dst, src) => {
      for (const k of Object.keys(src)) {
        if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && dst[k] && typeof dst[k] === 'object') merge(dst[k], src[k]);
        else dst[k] = src[k];
      }
    };
    if (d) merge(G.CONFIG, d);
  }

  const world = {};
  const sources = {}; // file -> text as loaded or last edited

  function installAll(texts) {
    const errors = [];
    const parsed = {};
    for (const r of REGISTRY) {
      const text = texts[r.file];
      if (text == null) { if (!r.optional && !r.key) errors.push(`${r.file}: missing`); continue; }
      try { parsed[r.file] = Y.parse(text); } catch (e) { errors.push(`${r.file}: ${e.message}`); }
    }
    if (errors.length) return { ok: false, errors };
    for (const r of REGISTRY) {
      if (!(r.file in parsed)) continue;
      sources[r.file] = texts[r.file];
      if (r.key && r.merge === 'fields') {
        const into = world[r.key] = world[r.key] || {};
        for (const [id, v] of Object.entries(parsed[r.file] || {})) into[id] = Object.assign(into[id] || {}, v);
      } else if (r.key) world[r.key] = r.merge ? Object.assign(world[r.key] || {}, parsed[r.file]) : parsed[r.file];
      else if (r.install) r.install(parsed[r.file]);
    }
    return { ok: true, errors: [], warnings: validate() };
  }

  // ---- Validation: cross references between files --------------------------
  function validate() {
    const W = world;
    const D = G.DATA;
    const out = [];
    const err = (m) => out.push(m);
    const has = (cat, id) => id in cat;
    const goods = (W.items && W.items.goods) || {};
    const tables = (W.items && W.items.tables) || {};
    const places = W.places || {};
    const factions = W.factions || {};
    const npcs = W.npcs || {};
    const quests = W.quests || {};
    const CAL = W.calendar || {};
    const skillList = (W.skills && W.skills.skills) || {};
    const checks = (W.skills && W.skills.checks) || {};
    const skillOk = (where, id) => { if (!has(skillList, id)) err(`${where}: skill "${id}" is not in skills.yaml`); };
    // A character's skills (a preset, a recruit, a monster, a template's band): known ids, 0–10. A hero's may be a list
    // of stages (start.yaml), each a map.
    const skillsOk = (where, sk) => {
      if (Array.isArray(sk)) { for (const st of sk) skillsOk(where, st); return; }
      for (const [k, v] of Object.entries(sk || {})) {
        skillOk(where, k);
        if (!(Number.isInteger(v) && v >= 0 && v <= ((G.CONFIG.skills || {}).max || 10))) err(`${where}: skill ${k} must be a whole number 0–${(G.CONFIG.skills || {}).max || 10}`);
      }
    };
    const goodExists = (id) => has(goods, id);
    const comp = (W.items && W.items.components) || {};
    for (const [id, g] of Object.entries(goods)) {
      const c = g && g.component;
      if (!c) continue;
      if (!has(comp.kinds || {}, c.kind)) err(`items.goods.${id}: component kind "${c.kind}" is not in items.yaml components.kinds`);
      if (![1, 2, 3].includes(c.grade)) err(`items.goods.${id}: component grade must be 1, 2 or 3`);
      if (!['component', 'part'].includes(g.kind)) err(`items.goods.${id}: a component must be a good of kind component or part`);
    }
    // An item's tags: material, origin, craft and enchantments, checked against its kind.
    const tagsOk = (where, kind, type, e) => {
      if (e.name != null && typeof e.name !== 'string') err(`${where}: name must be text`);
      if (e.material) {
        if (kind === 'shield') { if (!has(D.SHIELD_MATERIALS, e.material)) err(`${where}: shield material "${e.material}" unknown`); }
        else if (!has(D.MATERIALS, e.material)) err(`${where}: material "${e.material}" is not in materials.yaml`);
        else if (kind === 'armor' && D.ARMOR[type] && D.ARMOR[type].materials && !D.ARMOR[type].materials.includes(e.material)) err(`${where}: ${type} is not made of ${e.material}`);
      }
      if (e.origin && !has(D.ORIGINS, e.origin)) err(`${where}: origin "${e.origin}" is not in origins.yaml`);
      // Armor: the locations a piece covers (rules.yaml locations), or a coverage keyword.
      if (kind === 'armor') {
        const L = G.CONFIG.locations;
        if (e.covers != null && (!Array.isArray(e.covers) || !e.covers.length)) err(`${where}: covers must be a list of locations`);
        for (const l of e.covers || []) if (L && !L.order.includes(l)) err(`${where}: location "${l}" is not in rules.yaml locations`);
        if (e.coverage && L && !L.coverage[e.coverage]) err(`${where}: coverage "${e.coverage}" is not in rules.yaml locations.coverage`);
        if (e.covers && e.coverage) err(`${where}: give covers or coverage, not both`);
      }
      const craft = e.craft;
      if (craft && !G.Items.craftId(craft)) err(`${where}: craft "${craft}" is not in crafts.yaml`);
      for (const x of e.enchantments || []) {
        if (!has(D.ENCHANTMENTS, x)) err(`${where}: enchantment "${x}" is not in enchantments.yaml`);
        else if (!(D.ENCHANTMENTS[x].kinds || []).includes(kind)) err(`${where}: enchantment "${x}" can't be laid on a ${kind}`);
      }
    };
    const book = G.CONFIG.magic.book;
    const spellIds = book.spells || {};
    const spellOk = (where, id) => { if (!has(spellIds, id)) err(`${where}: spell "${id}" is not in spells.yaml`); };
    // An item's or a monster's power names a spell.
    const powerOk = (where, p) => {
      if (!p.name) err(`${where}: power needs a name`);
      spellOk(where, p.spell);
    };
    // The spells (spells.yaml): school, tier, shape, element, and the things they leave, exist.
    {
      const shapes = book.shapes || {}, els = book.elements || {}, schools = book.schools || {};
      const kinds = ((W.items && W.items.components) || {}).kinds;
      for (const [id, e] of Object.entries(spellIds)) {
        const where = `spells.${id}`;
        if (!e.name) err(`${where}: needs a name`);
        if (!has(schools, e.school)) err(`${where}: school "${e.school}" is not in spells.yaml schools`);
        if (![1, 2, 3, 4].includes(e.tier)) err(`${where}: tier is 1-4`);
        if (!e.shape || !shapes[e.shape]) err(`${where}: shape "${e.shape}" is not in spells.yaml shapes`);
        if (e.elem && !els[e.elem]) err(`${where}: elem "${e.elem}" is not in spells.yaml elements`);
        if (e.aim && !['foe', 'ally', 'any', 'ground'].includes(e.aim)) err(`${where}: aim "${e.aim}" unknown`);
        for (const k of [e.cond].concat(e.cures || [])) if (k && !G.CONFIG.conditions[k]) err(`${where}: condition "${k}" unknown`);
        for (const k of [e.ground, e.wall, e.terrain]) if (k && !G.CONFIG.terrain[k]) err(`${where}: terrain "${k}" unknown`);
        if (e.ward && e.ward !== 'magic' && !els[e.ward]) err(`${where}: ward "${e.ward}" is no element`);
        for (const r of [e.raise].concat((e.better || []).map((x) => x.raise))) if (r && !(G.CONFIG.magic.raise || {})[r]) err(`${where}: raise "${r}" is not in CONFIG.magic.raise`);
        for (const x of e.better || []) if (!has(D.FEATS, x.feat)) err(`${where}: feat "${x.feat}" unknown`);
        if (e.monster && e.monster !== 'elemental' && !has(G.Enemies.MONSTERS, e.monster)) err(`${where}: monster "${e.monster}" unknown`);
        if (e.only && !['undead', 'living', 'outsider'].includes(e.only)) err(`${where}: only "${e.only}" unknown`);
        if (!Array.isArray(e.components) || !e.components.length) err(`${where}: needs components`);
        for (const c of e.components || []) {
          const [kind, grade] = String(c).split('/');
          if (kinds && !has(kinds, kind)) err(`${where}: component kind "${kind}" is not in items.yaml components.kinds`);
          if (grade && ![1, 2, 3].includes(+grade)) err(`${where}: component "${c}": grade is 1-3`);
          if (!Object.values(goods).some((g) => g.component && g.component.kind === kind && g.component.grade >= (+grade || 1))) err(`${where}: no good serves "${c}"`);
        }
      }
      // A school feat (`school`) a school, each school one; its signatures need it.
      for (const f of Object.values(D.FEATS)) if (f.school && !has(schools, f.school)) err(`feats.${f.id}: school "${f.school}" unknown`);
      for (const sc of Object.keys(schools)) {
        const n = Object.values(D.FEATS).filter((f) => f.school === sc).length;
        if (n !== 1) err(`feats: school "${sc}" has ${n} school feats (one wanted)`);
      }
      // School feats name spells, schools, shapes and elements that exist.
      for (const f of Object.values(D.FEATS)) for (const r of (f.spell && [].concat(f.spell.match || [])) || []) {
        for (const x of [].concat(r.spell || [])) spellOk(`feats.${f.id}.spell`, x);
        for (const x of [].concat(r.school || [])) if (!has(schools, x)) err(`feats.${f.id}.spell: school "${x}" unknown`);
        for (const x of [].concat(r.shape || [])) if (!shapes[x]) err(`feats.${f.id}.spell: shape "${x}" unknown`);
        for (const x of [].concat(r.elem || [])) if (!els[x]) err(`feats.${f.id}.spell: elem "${x}" unknown`);
        for (const k of Object.keys(r)) if (!['spell', 'school', 'shape', 'aim', 'elem'].includes(k)) err(`feats.${f.id}.spell: match key "${k}" unknown`);
      }
    }
    // Effect keys (src/rules/effects.js): a key no rule reads is a typo or a retired mechanic.
    const keysOk = (kind, bag, where) => { if (G.Effects) for (const m of G.Effects.check(kind, bag, where)) err(m); };
    for (const [id, m] of Object.entries(G.Enemies.MONSTERS)) {
      keysOk('traits', m.traits, `monsters.${id}.traits`);
      (m.trinkets || []).forEach((t, i) => keysOk('gearEffects', t.effects, `monsters.${id}.trinkets[${i}].effects`));
    }
    for (const [id, w] of Object.entries(D.WEAPONS)) keysOk('weaponTrait', w.trait, `weapons.${id}.trait`);
    for (const [id, e] of Object.entries(D.ENCHANTMENTS)) { keysOk('gearEffects', e.effects, `enchantments.${id}.effects`); keysOk('strike', e.strike, `enchantments.${id}.strike`); }
    for (const [id, g] of Object.entries(goods)) keysOk('gearEffects', g.effects, `items.goods.${id}.effects`);
    for (const [id, c] of Object.entries(G.CONFIG.conditions || {})) keysOk('condition', c, `conditions.${id}`);
    for (const f of Object.values(D.FEATS)) keysOk('gearEffects', f.effects, `feats.${f.id}.effects`);
    for (const [id, e] of Object.entries(D.ENCHANTMENTS)) {
      if (e.power) powerOk(`enchantments.${id}`, e.power);
      for (const x of (e.strike && e.strike.slay) || []) if (!x.trait) err(`enchantments.${id}: slay needs a trait`);
      if (e.strike && e.strike.onHit && !G.CONFIG.conditions[e.strike.onHit.cond]) err(`enchantments.${id}: condition "${e.strike.onHit.cond}" unknown`);
    }
    const gearSpecOk = (where, e) => {
      if (e.weapon && !has(D.WEAPONS, e.weapon)) err(`${where}: weapon "${e.weapon}" is not in weapons.yaml`);
      if (e.armor && !has(D.ARMOR, e.armor)) err(`${where}: armor "${e.armor}" is not in armor.yaml`);
      if (e.shield && !has(D.SHIELDS, e.shield)) err(`${where}: shield "${e.shield}" is not in shields.yaml`);
      if (e.weapon || e.armor || e.shield) tagsOk(where, e.weapon ? 'weapon' : e.armor ? 'armor' : 'shield', e.weapon || e.armor || e.shield, e);
      if (e.good && !goodExists(e.good)) err(`${where}: good "${e.good}" is not in items.yaml`);
      if (e.table && !has(tables, e.table)) err(`${where}: table "${e.table}" is not in items.yaml`);
    };
    // The calendar (calendar.yaml): months, moon phases, parts of the day, cycles and named events.
    (function calendarOk() {
      const c = CAL, at = 'calendar';
      if (!Array.isArray(c.months) || !c.months.length) return err(`${at}: months missing`);
      const ids = new Set();
      for (const m of c.months) { if (!m.id || !m.name || !(m.days >= 1)) err(`${at}.months: "${m.id}" needs id, name and days >= 1`); if (ids.has(m.id)) err(`${at}.months: duplicate "${m.id}"`); ids.add(m.id); }
      const s = c.start || {};
      if (!Number.isInteger(s.year) || !ids.size || !(s.month >= 1 && s.month <= c.months.length) || !(s.day >= 1 && s.day <= (c.months[s.month - 1] || {}).days)) err(`${at}.start: not a date in the months`);
      const mo = c.moon || {};
      if (!(mo.cycle >= 1) || !Array.isArray(mo.phases) || !mo.phases.length) err(`${at}.moon: needs cycle and phases`);
      else {
        let last = -1;
        mo.phases.forEach((p, i) => { if (!p.id || p.from == null || p.from <= last || p.from >= mo.cycle) err(`${at}.moon.phases[${i}]: "from" must rise within 0..cycle-1`); last = p.from; });
        if (mo.phases[0].from !== 0) err(`${at}.moon.phases: the first must start at 0`);
      }
      const ps = c.parts || [];
      if (!ps.length || ps.some((p, i) => !p.id || !(p.from >= 0 && p.from < 24) || (i && p.from <= ps[i - 1].from))) err(`${at}.parts: ids with hours rising within 0..23`);
      else { if (!ps.some((p) => p.id === 'night')) err(`${at}.parts: needs a "night" part`); }
      for (const [id, n] of Object.entries(c.cycles || {})) if (!(Number.isInteger(n) && n >= 2)) err(`${at}.cycles.${id}: length must be an integer >= 2`);
      const keys = ['every', 'offset', 'moon', 'month', 'day', 'year'];
      for (const [id, e] of Object.entries(c.events || {})) {
        const r = e.rule;
        if (!e.name || !r || typeof r !== 'object' || !Object.keys(r).length) { err(`${at}.events.${id}: needs name and a rule`); continue; }
        for (const k of Object.keys(r)) if (!keys.includes(k)) err(`${at}.events.${id}: unknown rule key "${k}"`);
        if (r.every != null && !(Number.isInteger(r.every) && r.every >= 1 && Number.isInteger(r.offset || 0) && (r.offset || 0) >= 0 && (r.offset || 0) < r.every)) err(`${at}.events.${id}: every needs an integer >= 1 and offset in 0..every-1`);
        if (r.offset != null && r.every == null) err(`${at}.events.${id}: offset without every`);
        for (const m of r.moon == null ? [] : [].concat(r.moon)) if (!(mo.phases || []).some((p) => p.id === m)) err(`${at}.events.${id}: moon phase "${m}" unknown`);
        for (const m of r.month == null ? [] : [].concat(r.month)) if (!(ids.has(m) || (Number.isInteger(m) && m >= 1 && m <= c.months.length))) err(`${at}.events.${id}: month "${m}" unknown`);
      }
    })();

    const condOk = (where, c) => {
      if (!c) return;
      if (c.item && !goodExists(c.item)) err(`${where}: condition item "${c.item}" unknown`);
      if (c.standing && !has(factions, c.standing.faction)) err(`${where}: condition faction "${c.standing.faction}" unknown`);
      if (c.quest && !has(quests, String(c.quest).split(':')[0])) err(`${where}: condition quest "${c.quest}" unknown`);
      for (const a of c.calendar == null ? [] : [].concat(c.calendar)) if (!(CAL.events || {})[a]) err(`${where}: condition calendar event "${a}" unknown`);
      for (const a of c.moon == null ? [] : [].concat(c.moon)) if (!((CAL.moon || {}).phases || []).some((p) => p.id === a)) err(`${where}: condition moon phase "${a}" unknown`);
      for (const a of c.part == null ? [] : [].concat(c.part)) if (!(CAL.parts || []).some((p) => p.id === a)) err(`${where}: condition part "${a}" unknown`);
      for (const a of c.cycle == null ? [] : [].concat(c.cycle)) { const [id, n] = String(a).split(':'); if (!(CAL.cycles || {})[id] || !(Number(n) >= 1 && Number(n) <= CAL.cycles[id])) err(`${where}: condition cycle "${a}" unknown or out of range`); }
      for (const a of c.any || []) condOk(where, a);
      if (c.not) condOk(where, c.not);
    };
    // Day and night stop at a dungeon's door (the user, 2026-12-26): inside, who is there and what they'll say never
    // turns on the hour or the moon. The open world may.
    const byHour = (c) => !!c && (c.night != null || c.part != null || c.moon != null
      || [].concat(c.calendar || []).some((e) => ((CAL.events || {})[e] || {}).night) || (c.any || []).some(byHour) || byHour(c.not));

    for (const [id, m] of Object.entries(G.Enemies.MONSTERS)) {
      if (m.group) { for (const k of m.group) if (!has(G.Enemies.MONSTERS, k)) err(`monsters.${id}: group member "${k}" is not a monster`); continue; }
      if (m.armor && !has(D.ARMOR, m.armor)) err(`monsters.${id}: armor "${m.armor}" is not in armor.yaml`);
      if (m.armorItem) { if (!has(D.ARMOR, m.armorItem.type)) err(`monsters.${id}: armor "${m.armorItem.type}" is not in armor.yaml`); else tagsOk(`monsters.${id}.armorItem`, 'armor', m.armorItem.type, m.armorItem); }
      if (m.shieldItem) { if (!has(D.SHIELDS, m.shieldItem.size)) err(`monsters.${id}: shield "${m.shieldItem.size}" is not in shields.yaml`); else tagsOk(`monsters.${id}.shieldItem`, 'shield', m.shieldItem.size, m.shieldItem); }
      for (const w of m.weaponItems || []) { if (!has(D.WEAPONS, w.type)) err(`monsters.${id}: weapon "${w.type}" is not in weapons.yaml`); else tagsOk(`monsters.${id}.weaponItems`, 'weapon', w.type, w); }
      for (const w of m.natural || []) if (!has(D.WEAPONS, w)) err(`monsters.${id}: natural weapon "${w}" is not in weapons.yaml`);
      for (const w of m.weapons || []) if (!has(D.WEAPONS, w)) err(`monsters.${id}: weapon "${w}" is not in weapons.yaml`);
      for (const f of Object.keys(m.feats || {})) if (!has(D.FEATS, f)) err(`monsters.${id}: feat "${f}" is not in feats.yaml`);
      for (const f of m.featPrefs || []) if (!has(D.FEATS, f)) err(`monsters.${id}: featPrefs "${f}" is not in feats.yaml`);
      for (const x of Array.isArray(m.spells) ? m.spells : Object.keys(m.spells || {})) spellOk(`monsters.${id}`, x);
      if (m.spells && !Array.isArray(m.spells)) for (const [x, n] of Object.entries(m.spells)) if (!Number.isInteger(n) || n < 0) err(`monsters.${id}.spells.${x}: preps a whole number`);
      if (m.book) {
        const b = typeof m.book === 'string' ? { good: m.book } : m.book;
        const g = ((W.items || {}).goods || {})[b.good];
        if (!g || g.kind !== 'book' || !g.teaches) err(`monsters.${id}.book: "${b.good}" is not a book that teaches`);
        if (b.chance != null && !(b.chance > 0 && b.chance <= 1)) err(`monsters.${id}.book: chance in (0, 1]`);
        if (!m.spells) err(`monsters.${id}.book: only a caster carries one`);
      }
      if (m.nouns) err(`monsters.${id}: nouns retired; list spells`);
      (m.powers || []).forEach((p, i) => powerOk(`monsters.${id}.powers[${i}]`, p));
      if (m.faction && !has(factions, m.faction)) err(`monsters.${id}: faction "${m.faction}" is not in factions.yaml`);
      if (m.loot && !has(tables, m.loot)) err(`monsters.${id}: loot table "${m.loot}" is not in items.yaml`);
      for (const g of Object.keys(m.parts || {})) if (!goodExists(g) || goods[g].kind !== 'part') err(`monsters.${id}: part "${g}" is not a good of kind part in items.yaml`);
      if (m.tier != null && !(Number.isInteger(m.tier) && m.tier >= 1 && m.tier <= 6)) err(`monsters.${id}: tier must be 1 to 6 (tools/tiers.js)`);
      if (m.level != null && !(Number.isInteger(m.level) && m.level >= 1)) err(`monsters.${id}: level must be a whole number from 1`);
    }
    const art = W.art || {};
    const artOk = (where, sp) => { if (sp && typeof sp === 'object' && sp.art && !has(art, sp.art)) err(`${where}: art "${sp.art}" is not in art.yaml`); };
    const COMPASS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
    for (const [id, a] of Object.entries(art)) {
      if (a.type !== 'pixellab') continue;
      const size = (v) => v > 0 || (Array.isArray(v) && v.length === 2 && v.every((x) => x > 0));
      if (!a.dir || !size(a.size)) err(`art.${id}: a pixellab entry needs dir and size (a number, or [width, height])`);
      for (const f of ['walks', 'rotations']) for (const d of a[f] || []) if (!COMPASS.includes(d)) err(`art.${id}.${f}: "${d}" is not a compass direction`);
      for (const f of ['walk', 'idle', 'attack', 'thrust', 'leap']) {
        const c = a[f];
        if (c == null || typeof c === 'string') continue;
        if (typeof c !== 'object' || (f !== 'walk' && !c.anim)) { err(`art.${id}.${f}: want an animation name, or {anim, dir, frames, dirs}`); continue; }
        if (c.frames != null && !(c.frames > 0)) err(`art.${id}.${f}.frames: want a positive number`);
        for (const d of c.dirs || []) if (!COMPASS.includes(d)) err(`art.${id}.${f}.dirs: "${d}" is not a compass direction`);
      }
      const ramp = (r) => Array.isArray(r) && r.length > 1 && r.every((s) => Array.isArray(s) && typeof s[0] === 'number' && /^#[0-9a-f]{6}$/i.test(s[1]));
      const range = (r) => r == null || (Array.isArray(r) && r.length === 2 && r.every((v) => typeof v === 'number'));
      if (a.recolor && !(ramp(a.recolor) || (Array.isArray(a.recolor) && a.recolor.length && a.recolor.every((r) =>
        r && typeof r === 'object' && ramp(r.ramp) && range(r.hue) && range(r.sat) && range(r.light)))))
        err(`art.${id}.recolor: want [[brightness 0..1, "#rrggbb"], ...] (two stops or more), or a list of {hue, sat, light, ramp}`);
    }
    for (const [id, m] of Object.entries(G.Enemies.MONSTERS)) artOk(`monsters.${id}.sprite`, m.sprite);
    for (const [id, t] of Object.entries(G.Enemies.TEMPLATES)) artOk(`foes.${id}.sprite`, t.sprite);
    for (const [id, n] of Object.entries(W.npcs || {})) artOk(`npcs.${id}.sprite`, n.sprite);
    for (const [id, t] of Object.entries(G.Enemies.TEMPLATES)) {
      if (t.faction && !has(factions, t.faction)) err(`foes.${id}: faction "${t.faction}" is not in factions.yaml`);
    }
    for (const f of Object.values(D.FEATS)) {
      for (const alt of f.requires) for (const r of alt) {
        const p = String(r).split(':');
        if (p[0] === 'skill') skillOk(`feats.${f.id}: requires`, p[1]);
        else if (!has(D.FEATS, p[0])) err(`feats.${f.id}: requires unknown feat "${p[0]}"`);
      }
      const t = D.TREES.find((x) => x.id === f.tree);
      if (f.branch && !t.branches.some((b) => b.id === f.branch)) err(`feats.${f.id}: branch "${f.branch}" is not one of ${f.tree}'s branches`);
      if (f.capstone && !f.branch) err(`feats.${f.id}: a capstone needs a branch`);
    }
    for (const [id, s] of Object.entries(checks)) if (s.skill) skillOk(`skills.checks.${id}`, s.skill);
    for (const t of D.TREES) {
      if (t.skill) skillOk(`feats.${t.id}`, t.skill);
      for (const b of t.branches) if (b.skill) skillOk(`feats.${t.id}.branches.${b.id}`, b.skill);
    }
    for (const [id, m] of Object.entries(G.Enemies.MONSTERS)) if (!m.group) skillsOk(`monsters.${id}.skills`, m.skills);
    for (const [id, t] of Object.entries(G.Enemies.TEMPLATES)) (t.skills || []).forEach((b, i) => skillsOk(`foes.${id}.skills[${i}]`, b));
    for (const [k, sk] of Object.entries(((G.CONFIG.skills || {}).retired || {}).feats || {})) skillOk(`rules.yaml skills.retired.${k}`, sk);
    for (const [id, f] of Object.entries(factions)) {
      for (const k of ['allies', 'enemies']) for (const o of f[k] || []) if (!has(factions, o)) err(`factions.${id}.${k}: "${o}" is not a faction`);
    }
    for (const [id, g] of Object.entries(goods)) {
      if (g.kind === 'trinket') {
        const slots = ((G.CONFIG.game || {}).wornSlots || []);
        if (slots.length && !slots.some((w) => w.id === g.slot || w.takes === g.slot)) err(`items.goods.${id}: trinket slot "${g.slot}" is not in rules.yaml game.wornSlots`);
        if (g.power) powerOk(`items.goods.${id}`, g.power);
        if (g.teaches) for (const x of [].concat(g.teaches.spells || [])) spellOk(`items.goods.${id}.teaches`, x);
      }
    }
    for (const [id, t] of Object.entries(tables)) t.forEach((e, i) => gearSpecOk(`items.tables.${id}[${i}]`, e));

    // The stock answers of each people (voices.yaml; docs/world/VOICES.md): `common` has every key, a voice what it says its own way.
    const voices = W.voices || {}, VOICE_KEYS = Object.keys(voices.common || {});
    if (!voices.common) err('voices.yaml: no `common`');
    for (const [id, v] of Object.entries(voices)) for (const [k, l] of Object.entries(v || {})) {
      if (!VOICE_KEYS.includes(k)) err(`voices.${id}: "${k}" is not one of common's answers`);
      if (!Array.isArray(l) || !l.length || l.some((x) => typeof x !== 'string')) err(`voices.${id}.${k}: must be a list of lines`);
    }

    for (const [id, n] of Object.entries(npcs)) {
      if (n.voice && !has(voices, n.voice)) err(`npcs.${id}: voice "${n.voice}" is not in voices.yaml`);
      for (const [k, l] of Object.entries(n.says || {})) if (!VOICE_KEYS.includes(k) || !Array.isArray(l) || !l.length) err(`npcs.${id}.says.${k}: must be a list of lines under one of voices.yaml common's keys`);
      if (n.faction && !has(factions, n.faction)) err(`npcs.${id}: faction "${n.faction}" is not in factions.yaml`);
      if (n.home && !((places[n.home.place] || {}).locations || []).some((l) => l.id === n.home.location)) err(`npcs.${id}.home: ${n.home.place}/${n.home.location} is not a location`);
      const seen = new Set();
      for (const t of n.topics || []) {
        if (seen.has(t.id)) err(`npcs.${id}: duplicate topic id "${t.id}"`);
        seen.add(t.id);
        if (t.starts && !has(quests, t.starts)) err(`npcs.${id}.${t.id}: starts unknown quest "${t.starts}"`);
        if (t.gives && t.gives.good && !goodExists(t.gives.good)) err(`npcs.${id}.${t.id}: gives unknown good "${t.gives.good}"`);
        if (t.takes && !goodExists(t.takes)) err(`npcs.${id}.${t.id}: takes unknown good "${t.takes}"`);
        for (const f of Object.keys(t.standing || {})) if (!has(factions, f)) err(`npcs.${id}.${t.id}: standing faction "${f}" unknown`);
        condOk(`npcs.${id}.${t.id}`, t.requires); condOk(`npcs.${id}.${t.id}`, t.hide);
      }
    }

    // A trap (docs/guide/DATA.md "A trap"; rules.yaml game.traps): its tell, trigger, effect, reset, knownTo, disarm, bypass.
    const trapOk = (at, t, lid) => {
      const K = (G.CONFIG.game || {}).traps || {};
      const num = (v) => typeof v === 'number' && isFinite(v);
      if (t.damage) err(`${at}: \`damage\` is the old one-roll trap; give an \`effect\` (a blow, an element, a terrain)`);
      if (!lid && !num(t.tn)) err(`${at}: a trap needs a Perception tn`);
      if (t.disarm != null && !num(t.disarm)) err(`${at}: disarm must be a number (or left out: it can't be disarmed)`);
      if (t.strike != null && !num(t.strike)) err(`${at}: strike must be a number`);
      if (!t.tell) err(`${at}: a trap needs a \`tell\` (what gives it away)`);
      if (!(t.trigger in (K.triggers || {}))) err(`${at}: trigger "${t.trigger}" is not in rules.yaml game.traps.triggers`);
      if (lid && t.trigger !== 'lid') err(`${at}: a chest's trap is set off by its lid (trigger: lid)`);
      for (const k of t.knownTo || []) if (!has(factions, k) && !has(G.Enemies.MONSTERS, k)) err(`${at}: knownTo "${k}" is no faction or monster`);
      for (const w of t.bypass || []) { const id = typeof w === 'string' ? w : w && w.way; if (id !== 'spring' && !has(K.ways || {}, id)) err(`${at}: bypass "${id}" is not a way in rules.yaml game.traps.ways`); }
      if (t.reset != null && (typeof t.reset !== 'object' || ['minutes', 'rounds'].some((k) => t.reset[k] != null && !num(t.reset[k])))) err(`${at}: reset is {minutes, rounds}`);
      if (t.reveal) condOk(at, t.reveal);
      const E = t.effect;
      if (!E || typeof E !== 'object') { err(`${at}: a trap needs an effect`); return; }
      if (!E.blow && !E.element && !E.terrain && !E.to) err(`${at}: the effect does nothing (blow, element, terrain or to)`);
      if (E.blow) {
        const b = E.blow;
        if (!Array.isArray(b.damage) || b.damage.length !== 3 || !b.damage.every(num)) err(`${at}: blow.damage is [P, S, B]`);
        if (b.motion && !has(D.MOTIONS, b.motion)) err(`${at}: blow.motion "${b.motion}" unknown`);
        if (b.mode && !has(G.CONFIG.blowModes || {}, b.mode)) err(`${at}: blow.mode "${b.mode}" unknown (quick, normal, power)`);
        if (b.aim && !((G.CONFIG.locations || {}).order || []).includes(b.aim)) err(`${at}: blow.aim "${b.aim}" is not a location (rules.yaml locations.order)`);
        if (b.wound && !['P', 'S', 'B'].includes(b.wound.kind)) err(`${at}: blow.wound.kind is P, S or B`);
      }
      if (E.element) {
        if (!(G.CONFIG.magic.book.elements || {})[E.element.elem]) err(`${at}: element "${E.element.elem}" is not in spells.yaml elements`);
        if (!num(E.element.mag)) err(`${at}: element.mag must be a number`);
      }
      if (E.terrain && !(G.CONFIG.terrain || {})[E.terrain]) err(`${at}: terrain "${E.terrain}" is not in CONFIG.terrain`);
      if (E.who && !['lead', 'next'].includes(E.who)) err(`${at}: who is lead or next`);
      if (E.to && (!has(places, E.to) || (E.at && places[E.to].map && !places[E.to].map.join('').includes(E.at)))) err(`${at}: pit leads to unknown place or arrival "${E.to}" "${E.at}"`);
    };

    for (const [id, p] of Object.entries(places)) {
      for (const e of p.exits || []) {
        if (!has(places, e.to)) err(`places.${id}: exit to unknown place "${e.to}"`);
        condOk(`places.${id}.exit`, e.requires);
      }
      for (const loc of p.locations || []) {
        for (const n of loc.npcs || []) if (!has(npcs, n)) err(`places.${id}.${loc.id}: npc "${n}" is not in npcs.yaml`);
        for (const s of loc.services || []) {
          if (s.faction && !has(factions, s.faction)) err(`places.${id}.${loc.id}: service faction "${s.faction}" unknown`);
          (s.stock || []).forEach((e, i) => { gearSpecOk(`places.${id}.${loc.id}.stock[${i}]`, e); condOk(`places.${id}.${loc.id}.stock[${i}]`, e.req); });
        }
      }
      if (p.at) {
        if (p.kind !== 'town') err(`places.${id}.at: only a town record stands on the overworld`);
        else if (!has(places, p.at.place) || !places[p.at.place].map) err(`places.${id}.at: place "${p.at.place}" is not a walkable place`);
        else if (!(p.at.x >= 0 && p.at.y >= 0 && p.at.y < places[p.at.place].map.length && p.at.x < places[p.at.place].map[0].length)) err(`places.${id}.at: (${p.at.x}, ${p.at.y}) is off ${p.at.place}'s map`);
      }
      if (p.map) {
        const legend = p.legend || {};
        const rows = p.map;
        const w = rows[0].length;
        rows.forEach((r, y) => { if (r.length !== w) err(`places.${id}: map row ${y + 1} is ${r.length} wide, expected ${w}`); });
        const marks = new Set(rows.join(''));
        const ground = (G.CONFIG.game || {}).ground || {};
        for (const ch of marks) if (!'#. +'.includes(ch) && !(ch in legend) && !(ch in ground)) err(`places.${id}: map character "${ch}" has no legend entry`);
        for (const ch of Object.keys(legend)) if (ch in ground) err(`places.${id}: legend "${ch}" is a ground letter (rules.yaml game.ground)`);
        const look = p.look || {};
        if (look.ground && !(look.ground in ground)) err(`places.${id}.look.ground: "${look.ground}" is not a ground letter`);
        if (look.tileset && !has(W.tilesets || {}, look.tileset)) err(`places.${id}.look.tileset: "${look.tileset}" is not in tilesets.yaml`);
        for (const ch of Object.keys(legend)) if (!marks.has(ch)) err(`places.${id}: legend "${ch}" is not on the map`);
        for (const [ch, def] of Object.entries(legend)) {
          const at = `places.${id}.legend.${ch}`;
          if (def.kind === 'monster' && !(p.encounters && def.encounter in p.encounters) && !has(G.Enemies.MONSTERS, def.encounter)) err(`${at}: encounter "${def.encounter}" unknown`);
          if (def.kind === 'npc' && (def.npc != null || !def.services) && !has(npcs, def.npc)) err(`${at}: npc "${def.npc}" unknown`);
          if (def.kind === 'npc' && def.when) condOk(at, def.when);
          if (!p.open && (def.kind === 'npc' || def.kind === 'monster')) {
            if (byHour(def.when) || byHour(def.requires)) err(`${at}: here only at some hours; inside a dungeon day and night don't matter (docs/world/CALENDAR.md)`);
            const who = def.kind === 'npc' ? def.npc : ((p.encounters || {})[def.encounter] || {}).parley;
            for (const t of (npcs[who] || {}).topics || []) if (byHour(t.requires) || byHour(t.hide)) err(`${at}: ${who}.${t.id} turns on the hour; inside a dungeon day and night don't matter (docs/world/CALENDAR.md)`);
          }
          if (def.kind === 'enter') {
            const town = def.town ? places[def.town] : p;   // `town`: the record the door opens, when this place is the overworld
            if (def.town && (!town || town.kind !== 'town')) err(`${at}: door into unknown town "${def.town}"`);
            else if (!town || town.kind !== 'town' || !(town.locations || []).some((l) => l.id === def.location)) err(`${at}: a door into "${def.location}", which is not a location of ${def.town ? `town "${def.town}"` : 'this town'}`);
          }
          if (def.kind === 'npc' && def.services && !Array.isArray(def.services)) {
            const sp = places[def.services.place], sl = sp && (sp.locations || []).find((l) => l.id === def.services.location);
            if (!sl || !(sl.services || []).length) err(`${at}: services ${def.services.place}/${def.services.location} not found`);
          }
          if (def.on && !(def.on in ground)) err(`${at}: on "${def.on}" is not a ground letter`);
          if ((def.kind === 'stairs' || def.kind === 'drop') && !has(places, def.to)) err(`${at}: leads to unknown place "${def.to}"`);
          if ((def.kind === 'stairs' || def.kind === 'drop') && def.at && places[def.to] && places[def.to].map && !places[def.to].map.join('').includes(def.at)) err(`${at}: arrival "${def.at}" is not on ${def.to}'s map`);
          if (def.kind === 'trap') trapOk(at, def, false);
          if (def.kind === 'chest' && def.trap) trapOk(at + '.trap', def.trap, true);
          if (def.opensWhen) condOk(at, def.opensWhen);
          if (def.kind === 'chest' && !has(tables, def.loot)) err(`${at}: loot table "${def.loot}" unknown`);
          if (def.kind === 'pickup' && !goodExists(def.good)) err(`${at}: good "${def.good}" unknown`);
          // Words in a place (docs/world/NOTES.md): who made writing and why; no notes to ourselves in player text.
          if (def.kind === 'note') err(`${at}: kind note is retired: read, look or event (docs/world/NOTES.md)`);
          if (['read', 'look', 'event', 'act'].includes(def.kind)) {
            if (!def.text) err(`${at}: ${def.kind} without text`);
            if (!def.label) err(`${at}: ${def.kind} without a label`);
            if (/\((?=[^)]*\b(?:not built|revisit|TODO|built later)\b)[^)]*\)/i.test(def.text || '')) err(`${at}: a note to ourselves in the text`);
            if (def.when) condOk(at, def.when);
            // A look is what is in front of the party: no dates, hearsay or what others would think.
            if ((def.kind === 'look' || def.kind === 'event') && /\b\d{4}\b|\bsays\b|\bwould\b/.test(def.text || '')) err(`${at}: ${def.kind} text with a date, hearsay or 'would' (docs/world/NOTES.md)`);
          }
          if (def.kind === 'read') for (const k of ['by', 'for', 'sprite']) if (!def[k]) err(`${at}: read without \`${k}\``);
          if (def.kind === 'act') { for (const k of ['act', 'sprite']) if (!def[k]) err(`${at}: act without \`${k}\``); if (def.requires) condOk(at, def.requires); }
          if (def.starts && !has(quests, def.starts)) err(`${at}: starts unknown quest "${def.starts}"`);
          if (def.key && !goodExists(def.key)) err(`${at}: key "${def.key}" unknown`);
          for (const a of def.alt || []) { condOk(at, a.requires); if (a.takes && !goodExists(a.takes)) err(`${at}: takes unknown good "${a.takes}"`); }
        }
        for (const [eid, e] of Object.entries(p.encounters || {})) {
          for (const f of e.foes || []) {
            if (f.monster && !has(G.Enemies.MONSTERS, f.monster)) err(`places.${id}.encounters.${eid}: monster "${f.monster}" unknown`);
            artOk(`places.${id}.encounters.${eid}`, f.sprite);
            if (f.template && !has(G.Enemies.TEMPLATES, f.template)) err(`places.${id}.encounters.${eid}: template "${f.template}" unknown`);
          }
          if (e.parley && !has(npcs, e.parley)) err(`places.${id}.encounters.${eid}: parley npc "${e.parley}" unknown`);
        }
        for (const [i, w2] of (p.wandering || []).entries()) for (const f of w2.foes || []) if (f.monster && !has(G.Enemies.MONSTERS, f.monster)) err(`places.${id}.wandering[${i}]: monster "${f.monster}" unknown`);
      }
    }
    for (const [id, q] of Object.entries(quests)) {
      if (q.giver && !has(npcs, q.giver)) err(`quests.${id}: giver "${q.giver}" unknown`);
      if (q.faction && !has(factions, q.faction)) err(`quests.${id}: faction "${q.faction}" unknown`);
      for (const x of q.exclusive || []) if (!has(quests, x)) err(`quests.${id}: exclusive quest "${x}" unknown`);
      (q.stages || []).forEach((st, i) => condOk(`quests.${id}.stages[${i}]`, st.done_when));
      for (const f of Object.keys((q.reward || {}).standing || {})) if (!has(factions, f)) err(`quests.${id}: reward faction "${f}" unknown`);
    }
    const BT = (G.CONFIG.game || {}).bounty;
    if (BT) for (const k of ['on', 'payer']) if (BT[k] && !has(factions, BT[k])) err(`rules.yaml game.bounty.${k}: faction "${BT[k]}" unknown`);
    for (const [kind, K] of Object.entries((G.CONFIG.game || {}).companions || {})) for (const r of K.ranks || []) for (const m of r) if (!has(G.Enemies.MONSTERS, m)) err(`rules.yaml game.companions.${kind}: monster "${m}" unknown`);
    const watchers = ((G.CONFIG.game || {}).companions || {}).watchers || {};
    for (const [id, x] of Object.entries(watchers)) {
      if (!x.name || !has(W.art || {}, x.art)) err(`rules.yaml game.companions.watchers.${id}: needs a name and art from art.yaml`);
      for (const m of G.Effects.check('traits', x.effects, `rules.yaml game.companions.watchers.${id}`)) err(m);
    }
    for (const [ch, gd] of Object.entries((G.CONFIG.game || {}).ground || {})) {
      if (ch.length !== 1 || '#. +'.includes(ch)) err(`rules.yaml game.ground: "${ch}" must be one character other than # . + and space`);
      if (gd.fight && !(G.CONFIG.terrain || {})[gd.fight]) err(`rules.yaml game.ground."${ch}": fight terrain "${gd.fight}" unknown`);
      if (gd.under && !((G.CONFIG.game.ground || {})[gd.under])) err(`rules.yaml game.ground."${ch}": under "${gd.under}" is not a ground letter`);
    }
    for (const [id, ts] of Object.entries(W.tilesets || {})) {
      const terr = ts.terrains || {};
      if (!Object.keys(terr).length) err(`tilesets.${id}: no terrains`);
      if (ts.floor && !has(terr, ts.floor)) err(`tilesets.${id}: floor "${ts.floor}" is not one of its terrains`);
      for (const [n, own] of Object.entries(terr)) {
        if (own.like && !has(terr, own.like)) err(`tilesets.${id}.${n}: like "${own.like}" is not one of its terrains`);
        const chain = [];
        for (let d = own; d && chain.length < 8; d = d.like ? terr[d.like] : null) chain.unshift(d);
        const t = Object.assign({}, ...chain);
        if (t.wang && !t.over) err(`tilesets.${id}.${n}: a wang set needs \`over\` (the terrain under it)`);
        if (t.over && !has(terr, t.over)) err(`tilesets.${id}.${n}: over "${t.over}" is not one of its terrains`);
        if (t.corners && (t.corners.some((c) => !/^[UL]{4}$/.test(c)) || new Set(t.corners).size !== 16)) err(`tilesets.${id}.${n}: corners must be codes of four U/L letters covering all 16 (repeats are variants)`);
        if (!t.color && !t.tile && !t.wang) err(`tilesets.${id}.${n}: needs a color, a tile or a wang sheet`);
      }
      for (const [n, pr] of Object.entries(ts.props || {})) if (!Array.isArray(pr) || ![5, 7, 9, 11].includes(pr.length)) err(`tilesets.${id}.props.${n}: expected [image, x, y, w, h], [.., dx, dy], [.., dx, dy, frames, fps] or [.., dx, dy, frames, fps, foot0, foot1]`);
    }
    const S = W.start || {};
    if (!(S.starts || []).length) err('start.yaml: starts needs at least one start city');
    const startIds = new Set();
    for (const [i, s] of (S.starts || []).entries()) {
      if (!s.id || startIds.has(s.id)) err(`start.starts[${i}]: id missing or repeated`);
      startIds.add(s.id);
      if (!has(places, s.town) || places[s.town].kind !== 'town') err(`start.starts.${s.id}: town "${s.town}" is not a town record`);
      else if (!s.go && !(places[s.town].at && has(places, places[s.town].at.place))) err(`start.starts.${s.id}: town "${s.town}" has no \`at\` on the overworld (and the start has no \`go\`)`);
      if (s.go && !has(places, s.go.to)) err(`start.starts.${s.id}: go to unknown place "${s.go.to}"`);
    }
    if (S.start && !startIds.has(S.start)) err(`start.yaml: start "${S.start}" is not one of starts`);
    for (const k of S.kits || []) {
      if (k.wield && !has(D.WEAPONS, k.wield)) err(`start.kits.${k.id}: weapon "${k.wield}" unknown`);
      if (k.sidearm && !has(D.WEAPONS, k.sidearm)) err(`start.kits.${k.id}: sidearm "${k.sidearm}" unknown`);
    }
    for (const p of [].concat(S.presets || [], S.recruits || [], ...(S.trials || []).map((t) => t.party || []))) {
      for (const f of p.feats || []) if (!has(D.FEATS, f)) err(`start: ${p.name}'s feat "${f}" unknown`);
      const own = p.companions || {};
      for (const m of own.beast || []) if (!has(G.Enemies.MONSTERS, m)) err(`start: ${p.name}'s beast "${m}" is not a monster`);
      if (own.familiar && !has(((G.CONFIG.game || {}).companions || {}).watchers || {}, own.familiar)) err(`start: ${p.name}'s familiar "${own.familiar}" is not in rules.yaml game.companions.watchers`);
      for (const x of p.spells || []) spellOk(`start: ${p.name}`, x);
      for (const x of p.spells || []) {
        const sp = spellIds[x];
        if (sp && sp.signature && !(p.feats || []).some((f) => (D.FEATS[f] || {}).school === sp.school)) err(`start: ${p.name} knows the signature "${x}" without the ${sp.school} school feat`);
      }
      for (const [x, n] of Object.entries(p.preps || {})) {
        if (!(p.spells || []).includes(x)) err(`start: ${p.name}'s preps of "${x}", a spell they don't know`);
        if (!Number.isInteger(n) || n < 0) err(`start: ${p.name}'s preps.${x}: a whole number`);
      }
      skillsOk(`start: ${p.name}'s skills`, p.skills);
    }
    // A caster whose first weapon takes both hands cannot cast (a spell needs a free hand) without Battle Casting,
    // unless it is a focus (a staff).
    for (const p of [].concat(S.presets || [], ...(S.trials || []).map((t) => t.party || []))) {
      const kit = (S.kits || []).find((k) => k.id === p.kit) || {};
      const first = p.weaponItems ? p.weaponItems[0] && p.weaponItems[0].weapon : kit.wield;
      if ((p.spells || []).length && first && (D.WEAPONS[first] || {}).hands === 2 && !(D.WEAPONS[first] || {}).focus && !(p.feats || []).includes('battle_casting')) err(`start: ${p.name} knows spells but wields a two-handed ${first}, so cannot cast (take battle_casting or a one-handed weapon)`);
    }
    for (const t of S.trials || []) {
      if (t.go && !has(places, t.go.to)) err(`start.trials.${t.id}: go to unknown place "${t.go.to}"`);
      for (const p of t.party || []) {
        for (const f of p.feats || []) if (!has(D.FEATS, f)) err(`start.trials.${t.id}.${p.name}: feat "${f}" unknown`);
        for (const x of p.spells || []) spellOk(`start.trials.${t.id}.${p.name}`, x);
        if (p.kit && !(S.kits || []).some((k) => k.id === p.kit)) err(`start.trials.${t.id}.${p.name}: kit "${p.kit}" unknown`);
        const sp = p.look && p.look.sprite;
        if (typeof sp === 'string' && sp.startsWith('art:') && !has(W.art || {}, sp.slice(4))) err(`start.trials.${t.id}.${p.name}: art "${sp.slice(4)}" unknown`);
      }
    }
    return out;
  }

  // ---- Loading ------------------------------------------------------------
  function loadSync(dir) {
    const fs = require('fs');
    const path = require('path');
    dir = dir || path.join(__dirname, '..', '..', 'data');
    const texts = {};
    for (const r of REGISTRY) {
      const f = path.join(dir, r.file);
      if (fs.existsSync(f)) texts[r.file] = fs.readFileSync(f, 'utf8');
    }
    return installAll(texts);
  }

  async function load(baseUrl) {
    baseUrl = baseUrl || 'data/';
    const texts = {};
    const bundle = G.BUNDLE; // data/bundle.js: lets index.html open straight from disk (file:// cannot fetch)
    await Promise.all(REGISTRY.map(async (r) => {
      try {
        const res = await fetch(baseUrl + r.file, { cache: 'no-cache' });
        if (res.ok) { texts[r.file] = await res.text(); return; }
      } catch (e) { /* fall through to the bundle */ }
      if (bundle && bundle[r.file] != null) texts[r.file] = bundle[r.file];
    }));
    // A saved Bench patch overrides files for this browser only.
    try {
      const patch = JSON.parse(localStorage.getItem('bbb-content-patch') || '{}');
      for (const f of Object.keys(patch)) texts[f] = patch[f];
    } catch (e) { /* no storage */ }
    return installAll(texts);
  }

  G.Content = { REGISTRY, world, sources, installAll, validate, loadSync, load, applyRules };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
