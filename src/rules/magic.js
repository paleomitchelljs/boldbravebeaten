/*
 * Magic (PROVISIONAL; docs/magic/OVERHAUL.md, the user 2026-12-10).
 *
 * A spell is a named, fixed entry in spells.yaml `spells`: a school, a tier, a shape the engine knows (bolt, area,
 * ground, wall, terrain, rune, bane, boon, mind, restore, revive, drain, give, ward, blink, raise, summon, dispel,
 * banish, channel, see) and its own numbers. `elem` names what it is made of (spells.yaml `elements`: its damage
 * keyword and what its blow leaves). A caster knows spells (c.spells); monsters list theirs (monsters.yaml `spells`).
 * Every number lives in spells.yaml or CONFIG.magic.
 *
 * Bolts are declared like attacks ('strike' with a spell option) and resolve through the combat engine (guards,
 * armor). Everything else is a 'cast' declaration aimed at a square or a character, resolved here (resolveCast).
 * School feats (feats.yaml `spell`) strengthen the spells they match (spellBonus).
 */
(function (G) {
  'use strict';
  const CONFIG = G.CONFIG;

  const C = () => G.Character;
  const Items = () => G.Items;
  const BOOK = () => CONFIG.magic.book;
  const SHAPES = () => BOOK().shapes || {};
  const EL = () => BOOK().elements || {};
  const SPELLS = () => BOOK().spells || {};
  const BOLT = ['bolt'];
  // What a shape is aimed at when its spell doesn't say.
  const SQUARE = ['area', 'ground', 'wall', 'terrain', 'rune', 'raise', 'summon', 'see', 'blink', 'dispel'];

  // A spell by id, with its aim filled in.
  function spellDef(id) {
    const D = SPELLS()[id];
    if (!D) return null;
    return Object.assign({ aim: SQUARE.includes(D.shape) ? 'ground' : 'foe' }, D, { id });
  }

  // The spells a caster knows (c.spells).
  function known(c) {
    return (c.spells || []).filter((id) => SPELLS()[id]);
  }
  function knows(c, id) {
    return known(c).includes(id);
  }
  // The elements a caster works in: those of the spells they know (rituals that take an element).
  function elemsKnown(c) {
    return [...new Set(known(c).map((id) => SPELLS()[id].elem).filter(Boolean))];
  }

  // A spell aimed by name reaches anyone whose name the caster knows: companions (and themself), or a foe whose name
  // they've learned (c.knownNames, matched without case).
  function knowsName(c, t) {
    if (!t) return false;
    if (t.id === c.id || t.side === c.side || (t.charmed && t.charmed.side === c.side)) return true;
    return (c.knownNames || []).some((n) => String(n).trim().toLowerCase() === String(t.name).trim().toLowerCase());
  }

  // Kinds a spell may be limited to (its `only`).
  function undead(t) { return !!(t && G.Effects.has(t, 'undead')); }
  function outsider(t) { return !!(t && (G.Effects.has(t, 'outsider') || (t.conjured && t.conjured.summoned && !undead(t)))); }
  function fits(t, only) {
    if (!only) return true;
    if (only === 'undead') return undead(t);
    if (only === 'outsider') return outsider(t);
    if (only === 'living') return !C().tireless(t) && !outsider(t);
    return true;
  }

  // The conditions an element inflicts (its blow's, and its spells' curses), which a ward of it keeps off and lifts.
  function curesOf(el) {
    const E = EL()[el];
    if (!E) return [];
    const out = [E.onHit && E.onHit.cond];
    for (const D of Object.values(SPELLS())) {
      if (D.elem !== el) continue;
      if (D.cond && D.aim !== 'ally' && D.shape !== 'boon') out.push(D.cond);
      for (const k of D.cures || []) out.push(k);
    }
    return [...new Set(out.filter((k) => k && CONFIG.conditions[k]))];
  }

  // School feats (feats.yaml `spell`: { match: [{spell, school, shape, aim, elem}], mag, quick, thrift, radius,
  // beatsMult, contest, bound }): what the caster's feats add to a spell. A rule matches when every field it names
  // agrees (a list: any of it). `quick` and `thrift` count ranks (prepMinutes, prepPlan).
  function spellBonus(c, sp) {
    const out = { mag: 0, quick: 0, thrift: 0, radius: 0, beatsMult: 1, contest: 0, bound: false };
    const F = G.DATA && G.DATA.FEATS;
    if (!F) return out;
    const is = (want, have) => want == null || [].concat(want).includes(have);
    const agrees = (r) => is(r.spell, sp.id) && is(r.school, sp.school) && is(r.shape, sp.shape) && is(r.aim, sp.aim) && is(r.elem, sp.elem);
    for (const id in c.feats || {}) {
      const f = F[id];
      if (!f || !f.spell || !(c.feats[id] > 0)) continue;
      const S = f.spell;
      if (!S.match || ![].concat(S.match).some(agrees)) continue;
      const k = c.feats[id];
      out.mag += (S.mag || 0) * k;
      out.quick += (S.quick || 0) * k;
      out.thrift += (S.thrift || 0) * k;
      out.radius += S.radius || 0;
      out.contest += (S.contest || 0) * k;
      if (S.beatsMult) out.beatsMult *= S.beatsMult;
      if (S.bound) out.bound = true;
    }
    return out;
  }

  // ---- Preps (OVERHAUL.md M3, the user 2026-12-10) --------------------------------------------------------------
  // No slots, no pool: a prep is one casting made ready out of a fight from components, carried by its maker
  // (c.preps: { key: count }, key `id` or `id+boost`) and cast only by them, who must know the spell. A finer component
  // standing in for a lesser one adds its boost (Items.componentServes) to the prep: + magnitude, + beats.
  const PREP = () => CONFIG.magic.prep;
  // A key: `id`, `id+boost`, or a general prep's `form:id[+boost]` (potion, scroll, talisman: OVERHAUL.md M6).
  // `with`: the trait-bearing reagents it was made with (`~a.b`, sorted): their traits ride on the prep (reagentTraits).
  const prepKey = (id, boost, form, w) => (form ? `${form}:` : '') + (boost ? `${id}+${boost}` : id) + (w && w.length ? '~' + w.join('.') : '');
  function parseKey(key) {
    const m = /^(?:([a-z]+):)?(.*?)(?:\+(\d+))?(?:~([A-Za-z0-9_.]+))?$/.exec(key);
    return { id: m[2], boost: m[3] ? +m[3] : 0, form: m[1] || null, with: m[4] ? m[4].split('.') : [] };
  }
  // The reagents' traits (the user, 2026-12-12; items.yaml components.traits), each counted once, summed:
  // { mag, beatsMult, range, ticksMult, contest, backlash, mend, afflicts: [{cond, beats, mag}] }.
  function reagentTraits(goods) {
    const out = { mag: 0, beatsMult: 1, range: 0, ticksMult: 1, contest: 0, backlash: 0, mend: 0, afflicts: [] };
    const seen = new Set();
    for (const g of goods || []) for (const t of Items().traitsOf(g)) {
      if (seen.has(t.id)) continue;
      seen.add(t.id);
      out.mag += t.mag || 0; out.range += t.range || 0; out.contest += t.contest || 0; out.backlash += t.backlash || 0; out.mend += t.mend || 0;
      if (t.beatsMult) out.beatsMult *= t.beatsMult;
      if (t.ticksMult) out.ticksMult *= t.ticksMult;
      if (t.afflict) out.afflicts.push(Object.assign({}, t.afflict));
    }
    return out;
  }
  // General preps (OVERHAUL.md M6; CONFIG.magic.forms): a potion (drunk: a boon, a heal, a ward), a scroll (read: any
  // spell) or a talisman (held: a ward or a boon), made by a feat holder who knows the spell, at `cost` times the
  // time and components; anyone who carries one uses it, with no backlash. Why `c` can't make `form` of `id`, or null.
  const FORMS = () => CONFIG.magic.forms || {};
  function formFits(form, id) {
    const F = FORMS()[form], D = SPELLS()[id];
    return !!(F && D && (!F.shapes || F.shapes.includes(D.shape)));
  }
  function cannotForm(c, id, form) {
    const F = FORMS()[form];
    if (!F) return 'No such form.';
    if (!C().rank(c, F.feat)) return `${c.name} lacks ${(G.DATA.FEATS[F.feat] || {}).name || F.feat}.`;
    if (!formFits(form, id)) return `${SPELLS()[id].name} doesn't come as a ${form}.`;
    return null;
  }
  // A spell's components: [{kind, grade}].
  function unitsOf(id, form) {
    const D = SPELLS()[id];
    const one = parseUnits(D && D.components);
    const k = form ? (FORMS()[form] || {}).cost || 1 : 1;
    return [].concat(...Array.from({ length: k }, () => one.map((u) => Object.assign({}, u))));
  }
  const bonusOf = (c, D) => spellBonus(c, { id: D.id, school: D.school, shape: D.shape, aim: D.aim, elem: D.elem });
  // Minutes to prep: by tier, less worn gear's cut (effect prepCut) and a living familiar's (floor minFrac), halved for
  // each rank of Quick Prep (school feats' `quick`); never under a minute.
  function prepMinutes(c, id, form) {
    const D = spellDef(id);
    if (!D) return null;
    const base = PREP().minutes[D.tier || 1] || PREP().minutes[1];
    const fam = C().rank(c, 'familiar') && ((c.companion && c.companion.familiar && !c.companion.status.dead) || (G.Companions && G.Companions.watcher(c))) ? PREP().familiar * C().rank(c, 'familiar') : 0;
    const cut = G.Effects.sum(c, 'prepCut') + fam;
    const k = form ? (FORMS()[form] || {}).cost || 1 : 1;
    return Math.max(1, Math.round(k * base * Math.max(PREP().minFrac, 1 - cut) * Math.pow(PREP().quick, bonusOf(c, D).quick)));
  }
  // Units Thrift waives (OVERHAUL.md M4): at rank k, one unit of each grade in CONFIG.magic.prep.thrift[k] (rank 1: a
  // common; rank 2: a common and a moderate). Of a grade, the unit the stock can't serve goes first, then the last.
  function waived(c, id, stock, form) {
    const D = spellDef(id);
    const k = Math.min(bonusOf(c, D).thrift, PREP().thrift.length - 1);
    const units = unitsOf(id, form);
    const out = new Set();
    for (const g of PREP().thrift[k] || []) {
      const of = units.map((u, i) => i).filter((i) => units[i].grade === g && !out.has(i));
      if (!of.length) continue;
      const lack = of.find((i) => !Object.keys(stock || {}).some((x) => (stock[x] || 0) > 0 && Items().componentServes(x, units[i].kind, g) != null));
      out.add(lack != null ? lack : of[of.length - 1]);
    }
    return out;
  }
  // What a prep would take from `stock` ({goodId: n}): each unit the asked choice (choice[i], a good id) if it serves,
  // else the least good that does (lowest grade, then cheapest); a unit Thrift waives takes nothing. Returns { units,
  // use: [goodId, or 'waived'], boost, minutes, short: ['blood (moderate)', ...] }.
  function prepPlan(c, id, stock, choice, form) {
    const units = unitsOf(id, form);
    const left = Object.assign({}, stock || {});
    const goods = ((G.Content && G.Content.world.items) || {}).goods || {};
    const grades = (((G.Content && G.Content.world.items) || {}).components || {}).grades || {};
    const use = [], short = [];
    let boost = 0;
    const free = waived(c, id, stock, form);
    units.forEach((u, i) => {
      if (free.has(i)) { use.push('waived'); return; }
      const fits = (g) => (left[g] || 0) > 0 && Items().componentServes(g, u.kind, u.grade) != null;
      let pick = choice && choice[i] && fits(choice[i]) ? choice[i] : null;
      if (!pick) {
        const cands = Object.keys(left).filter(fits).sort((x, y) => Items().componentOf(x).grade - Items().componentOf(y).grade || ((goods[x] || {}).value || 0) - ((goods[y] || {}).value || 0));
        pick = cands[0] || null;
      }
      if (!pick) { short.push(`${u.kind}${u.grade > 1 ? ` (${grades[u.grade] || u.grade})` : ''}`); use.push(null); return; }
      left[pick]--;
      use.push(pick);
      boost += Items().componentServes(pick, u.kind, u.grade);
    });
    const w = [...new Set(use.filter((g) => g && g !== 'waived' && Items().traitOf(g)))].sort();
    return { units, use, boost, with: w, minutes: prepMinutes(c, id, form), short };
  }
  function addPrep(c, id, boost, n, form, w) {
    c.preps = c.preps || {};
    const k = prepKey(id, boost, form, w);
    c.preps[k] = (c.preps[k] || 0) + (n == null ? 1 : n);
    return k;
  }
  function prepCount(c, key) { return (c.preps && c.preps[key]) || 0; }
  function spendPrep(c, key) {
    if (!prepCount(c, key)) return false;
    if (--c.preps[key] <= 0) delete c.preps[key];
    return true;
  }
  // [{key, id, boost, n}], known spells only, by spell order.
  function prepsOf(c) {
    const order = Object.keys(SPELLS());
    return Object.entries(c.preps || {}).filter(([, n]) => n > 0).map(([key, n]) => Object.assign({ key, n }, parseKey(key)))
      .filter((p) => SPELLS()[p.id]).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id) || a.boost - b.boost);
  }
  // Stock preps for every spell the caster knows (a monster's carried casts; tests): n each, or by tier
  // (CONFIG.magic.prep.monster).
  function stockPreps(c, n) {
    for (const id of known(c)) addPrep(c, id, 0, n == null ? PREP().monster[SPELLS()[id].tier || 1] || 1 : n);
  }
  // Units as `kind` or `kind/grade` strings (spells.yaml, CONFIG.magic.lay, CONFIG.ritual) to [{kind, grade}].
  function parseUnits(list) {
    return (list || []).map((u) => { const [kind, g] = String(u).split('/'); return { kind, grade: g ? +g : 1 }; });
  }
  // Goods from `stock` ({goodId: n}) for each unit, the least that serves (an exact grade first). Returns { use: [goodId],
  // short: [kind] }; `stock` untouched.
  function pickUnits(stock, units) {
    const left = Object.assign({}, stock || {});
    const use = [], short = [];
    for (const u of units) {
      const ok = (x, exact) => left[x] > 0 && (exact ? Items().componentServes(x, u.kind, u.grade) === 0 : Items().componentServes(x, u.kind, u.grade) != null);
      const g = Object.keys(left).find((x) => ok(x, true)) || Object.keys(left).find((x) => ok(x, false));
      if (!g) { const grades = (((G.Content && G.Content.world.items) || {}).components || {}).grades || {}; short.push(`${u.kind}${u.grade > 1 ? ` (${grades[u.grade] || u.grade})` : ''}`); continue; }
      left[g]--; use.push(g);
    }
    return { use, short };
  }
  // A good that serves a component unit at its asked grade, the least (lowest grade, then cheapest): a pouch's find.
  function leastGood(u) {
    const goods = ((G.Content && G.Content.world.items) || {}).goods || {};
    const ids = Object.keys(goods).filter((g) => Items().componentServes(g, u.kind, u.grade) === 0);
    ids.sort((x, y) => (goods[x].value || 0) - (goods[y].value || 0));
    return ids[0] || null;
  }
  // Can `c` learn spell `id`? null, or why not: a signature needs its school's feat (feats.yaml `school`).
  function schoolFeat(school) {
    const F = (G.DATA && G.DATA.FEATS) || {};
    return Object.keys(F).find((f) => F[f].school === school) || null;
  }
  function cannotLearn(c, id) {
    const D = SPELLS()[id];
    if (!D) return 'No such spell.';
    if (knows(c, id)) return `${c.name} already knows ${D.name}.`;
    if (!D.signature) return null;
    const f = schoolFeat(D.school);
    if (f && C().rank(c, f) > 0) return null;
    return `${D.name} is a signature of ${BOOK().schools[D.school] || D.school}: it needs the ${f ? G.DATA.FEATS[f].name : 'school\'s'} feat.`;
  }
  // Charge Item (OVERHAUL.md M6): how many charges `c` can put in an item (CONFIG.magic.charge.per[rank]), or 0.
  function chargeRoom(c) {
    const r = C().rank(c, 'charge_item');
    return r ? (CONFIG.magic.charge.per[r] || 0) : 0;
  }
  // Does this character cast at all (knows a spell)?
  function isCaster(c) { return known(c).length > 0; }

  // Overchannel (feat): a known spell cast with no prep, paid as harm at the head (Character.harm, a strain wound):
  // up to what would make that wound severity 3, and none with a box or less left.
  function overchannelRoom(c) {
    if (!C().rank(c, 'overchannel') || C().woundLoad(c) >= C().boxes(c) - 1) return 0;
    const strain = C().wounds(c).find((w) => w.kind === 'strain' && w.ongoing);
    return Math.max(0, Math.floor(CONFIG.wounds.severity[2] * C().sizeOf(c)) - (strain ? strain.pts : 0));
  }
  const overchannelCost = (tier) => (tier || 1) * PREP().overchannel;

  function spellOptions(c) {
    return castableOptions(c).concat(powerOptions(c));
  }

  // Powers of worn and wielded things (a circlet that veils at will, a staff with charges of a dread gaze) and a
  // monster's own (monsters.yaml `powers`: a ghost's chill touch): item.power or an enchantment's power =
  // { spell, charges (a day; null = at will), name }. A power needs no prep, no free hand and no backlash;
  // the wielder's own INT and Arcane still set the contest.
  function powerSources(c) {
    const out = [];
    for (const p of c.powers || []) out.push({ item: c, power: p });
    for (const t of c.trinkets || []) if (t.power) out.push({ item: t, power: t.power });
    const held = C().armorPieces(c).filter((p) => p.durability > 0).concat([c.shield && c.shield.durability > 0 ? c.shield : null, C().wieldedWeapon(c), C().offhandWeapon(c)]);
    for (const it of held) if (it) for (const e of Items().enchantsOf(it)) if (e.power) out.push({ item: it, power: e.power });
    // A bound item (OVERHAUL.md M8, Bind Item): a spell not a boon or ward is a power, CONFIG.magic.bind.charges a rest.
    for (const it of held.concat(c.trinkets || [])) {
      if (!it || !it.bound || boundConstant(it)) continue;
      out.push({ item: it, power: { spell: it.bound.spell, charges: CONFIG.magic.bind.charges, name: `${(SPELLS()[it.bound.spell] || {}).name} (bound)` } });
    }
    // A charged item (OVERHAUL.md M6, Charge Item): its charges, used as an item action; a weapon's on-hit charge isn't.
    for (const it of held.concat(c.trinkets || [])) {
      if (!it || !it.charged || !(it.charged.n > 0) || chargeOnHit(it)) continue;
      out.push({ item: it, power: { spell: it.charged.spell, charges: it.charged.n, name: `${(SPELLS()[it.charged.spell] || {}).name} charge`, charged: true, boost: it.charged.boost || 0 } });
    }
    return out;
  }
  // A bound boon or ward is always on while its item is worn or held (applyBound at a fight's start).
  function boundConstant(it) {
    return !!(it && it.bound && (CONFIG.magic.bind.constant || []).includes((SPELLS()[it.bound.spell] || {}).shape));
  }
  // As a fight starts, each bound boon or ward worn or held takes hold for the whole fight. Returns log lines.
  function applyBound(enc, chars) {
    const lines = [];
    for (const id of enc.ids) {
      const c = chars[id];
      if (!c || !C().isActive(c)) continue;
      const held = C().armorPieces(c).filter((p) => p.durability > 0).concat([c.shield && c.shield.durability > 0 ? c.shield : null, C().wieldedWeapon(c), C().offhandWeapon(c)], c.trinkets || []);
      for (const it of held) {
        if (!boundConstant(it)) continue;
        const o = makeOption(c, it.bound.spell);
        if (!o) continue;
        const s = o.spell;
        if (s.shape === 'ward') G.Conditions.add(c, 'warded', { beats: 999, mag: s.condMag, kind: s.ward, pool: s.ward === 'magic' ? s.magnitude * 3 : null, src: c.id });
        else if (s.cond) G.Conditions.add(c, s.cond, { beats: 999, mag: s.condMag, src: c.id });
        lines.push(`${c.name}'s ${Items().itemName(it)} holds ${s.name} about them.`);
      }
    }
    return lines;
  }
  // Bind Item: the gem grade a spell's tier asks (CONFIG.magic.bind.gem by tier).
  const bindGem = (id) => CONFIG.magic.bind.gem[(SPELLS()[id] || {}).tier || 1];
  // A weapon charged with a bolt or a bane fires it on a hit (CONFIG.magic.charge.onHit shapes).
  function chargeOnHit(it) {
    return !!(it && it.kind === 'weapon' && it.charged && (CONFIG.magic.charge.onHit || []).includes((SPELLS()[it.charged.spell] || {}).shape));
  }
  // A charged weapon's blow lands: its spell goes into the target, a charge gone.
  async function chargedHit(enc, chars, a, t, blade, roller, pos) {
    if (!chargeOnHit(blade) || !(blade.charged.n > 0) || !C().isActive(t)) return; // a body down takes no charge
    const o = makeOption(a, blade.charged.spell, { boost: blade.charged.boost || 0 });
    if (!o) return;
    const s = o.spell;
    const label = `${Items().itemName(blade)}: ${s.name}`;
    if (--blade.charged.n <= 0) delete blade.charged;
    if (s.shape === 'bolt') await elementBlow(enc, chars, a, t, s.elem, s.magnitude, roller, label, { from: pos && pos[a.id] });
    else if (s.cond) await afflict(enc, a, t, s.cond, { beats: s.beats || 1, mag: s.condMag || 1 }, roller);
    if (!blade.charged) logger(enc)(`The charge in ${a.name}'s ${Items().itemName(blade)} is spent.`, 'info');
  }

  function chargesLeft(item, p) {
    if (p.charged) return (item.charged && item.charged.n) || 0;
    if (p.charges == null) return Infinity;
    const used = (item.used || {})[p.name] || 0;
    return Math.max(0, p.charges - used);
  }

  function powerOptions(c) {
    const out = [];
    for (const { item, power: p } of powerSources(c)) {
      const o = makeOption(c, p.spell, { boost: p.boost || 0 });
      if (!o) continue;
      const left = chargesLeft(item, p);
      Object.assign(o, { power: { item: item.id, name: p.name, left: left === Infinity ? null : left }, label: `${p.name} (${o.label}${left === Infinity ? '' : `, ${left} left`})`, spellKey: `power:${item.id}:${p.name}` });
      out.push(o);
    }
    return out;
  }

  // A power is used: one charge gone (charges come back with a long rest: Magic.rechargeAll).
  function usePower(c, o) {
    const src = powerSources(c).find((s) => s.item.id === o.power.item && s.power.name === o.power.name);
    if (!src || chargesLeft(src.item, src.power) <= 0) return false;
    if (src.power.charged) { if (--src.item.charged.n <= 0) delete src.item.charged; return true; }
    if (src.power.charges != null) { src.item.used = src.item.used || {}; src.item.used[src.power.name] = (src.item.used[src.power.name] || 0) + 1; }
    return true;
  }

  function rechargeAll(c) {
    for (const it of [c, c.armor, c.shield].concat(c.pieces || [], c.weapons || [], c.trinkets || [])) if (it && it.used) delete it.used;
  }

  // Kinds of outsider the caster can call by name: a known name that is a summonable monster's (monsters.yaml traits
  // outsider), as [monster key, its name].
  function namedOutsiders(c) {
    const M = (G.Enemies && G.Enemies.MONSTERS) || {};
    const out = [];
    for (const n of c.knownNames || []) {
      const want = String(n).trim().toLowerCase();
      const k = Object.keys(M).find((key) => !M[key].group && (M[key].traits || {}).outsider && String(M[key].name).toLowerCase() === want);
      if (k && !out.some((x) => x[0] === k)) out.push([k, M[k].name]);
    }
    return out;
  }

  // The spells the caster can cast now: one option per prep they carry of a spell they know (a named summons: one
  // for each kind whose name they know; a name-bound spell only once they know a name); with Overchannel, also each
  // known spell they carry no prep of.
  function castableOptions(c) {
    const out = [];
    const build = (id, opts) => {
      const D = SPELLS()[id];
      if (D.named && D.shape === 'summon') { for (const [k, nm] of namedOutsiders(c)) out.push(makeOption(c, id, Object.assign({ monster: k, monsterName: nm }, opts))); return; }
      if (D.named && !(c.knownNames || []).length) return;
      out.push(makeOption(c, id, opts));
    };
    const prepped = new Set();
    for (const p of prepsOf(c)) {
      if (p.form) { build(p.id, { prep: p.key, boost: p.boost, n: p.n, form: p.form, with: p.with }); continue; }
      if (!knows(c, p.id)) continue;
      prepped.add(p.id);
      build(p.id, { prep: p.key, boost: p.boost, n: p.n, with: p.with });
    }
    if (C().rank(c, 'overchannel')) for (const id of known(c)) if (!prepped.has(id)) build(id, { unprepped: true });
    return out.filter(Boolean);
  }

  // A raise calls back the dead still in the window, and so does life given to them.
  function callsBack(s) {
    return !!s && (s.shape === 'revive' || s.shape === 'give');
  }

  // Magnitude: the spell's, + affinity with its element, + gear.
  function magnitude(c, base, el) {
    let mag = base || 0;
    const aff = el && (CONFIG.magic.affinity || {})[el];
    if (aff) mag += C().rank(c, aff);
    // Worn gear: a skullcap that strengthens every spell, an amulet that strengthens one element.
    if (el) mag += G.Effects.sum(c, 'mag', el);
    mag += G.Effects.sum(c, 'mag', '*');
    return mag;
  }

  // The damage vector an element's blow carries (energies — fire, frost, lightning, decay, spirit, life — are worked
  // out by Combat.computeHit from spell.element and magnitude instead).
  function damageVector(el, mag) {
    const kind = el && (EL()[el] || {}).hurt;
    if (kind === 'blunt') return [0, 0, mag];
    if (kind === 'halfBlunt') return [0, 0, Math.ceil(mag / 2)];
    if (kind === 'thorns') return [0, Math.ceil(mag / 2), 0];
    return [0, 0, 0];
  }

  // One spell as an option. opts: { monster, monsterName (a summons called by name), prep (the prep key it spends),
  // boost (its stand-ins'), n (preps of it carried), unprepped (Overchannel) }.
  function makeOption(c, id, opts) {
    opts = opts || {};
    const D = spellDef(id);
    if (!D) return null;
    const shape = D.shape;
    const S = SHAPES()[shape] || {};
    const E = D.elem ? EL()[D.elem] : null;
    // A raise's tier: the best of `better` whose feat the caster has.
    let raiseKind = D.raise || null;
    for (const b of D.better || []) if (C().rank(c, b.feat)) raiseKind = b.raise;
    const sp = { id, school: D.school || null, tier: D.tier || 1, aim: D.aim, shape, elem: D.elem || null };
    const fb = spellBonus(c, sp);
    const boost = opts.boost || 0;
    const tr = reagentTraits(opts.with);
    const mag = magnitude(c, D.mag != null ? D.mag : S.mag, D.elem) + fb.mag + boost + (D.mag != null || S.mag != null ? tr.mag : 0);
    const bolt = BOLT.includes(shape);
    // A gathered spell has a long lead in which the caster is committed and can't block or parry
    // (CONFIG.clock.exposes.strongSpells); any other cast has a short one (CONFIG.magic.lead).
    const gathered = !!D.gather;
    const ticks = C().ticksFor(c, ((D.ticks || S.ticks || CONFIG.magic.castTicks) + (gathered ? CONFIG.magic.gather.ticks : 0)) * tr.ticksMult, { quick: 'quick_casting' });
    const lead = C().leadOf(ticks, gathered ? CONFIG.magic.gather.lead : CONFIG.magic.lead);
    const exposes = gathered && !!(CONFIG.clock.exposes || {}).strongSpells;
    const range = (D.range || S.range || [1, 1]).slice();
    if (tr.range && range[1] > 1) range[1] += tr.range;
    const beats = D.beats != null ? D.beats : S.beats;
    const named = !!D.named;
    const F = opts.form ? FORMS()[opts.form] : null;
    // Made with a reagent of note: named after it (what it does is for the caster to learn: never said).
    const goods = ((G.Content && G.Content.world.items) || {}).goods || {};
    const withNames = (opts.with || []).map((g) => (goods[g] || {}).name || g).join(', ').toLowerCase();
    const label = (F ? `${F.name} of ` : '') + (opts.monsterName ? `${D.name}: ${opts.monsterName}` : D.name) + (boost ? ` +${boost}` : '') + (withNames ? ` (${withNames})` : '');
    const spell = Object.assign(sp, {
      name: D.name, element: E ? E.element : null, magnitude: mag, boost,
      radius: (D.radius != null ? D.radius : S.radius || 0) + (fb.radius || 0),
      length: D.length || S.length || 1,
      beats: beats == null ? null : Math.round(beats * fb.beatsMult * tr.beatsMult) + boost,
      delayed: !!D.delayed,
      condMag: D.condMag || 1,
      named, contest: fb.contest + tr.contest + (named ? CONFIG.magic.nameBonus || 0 : 0),
      afflicts: tr.afflicts, backlash: tr.backlash, mend: tr.mend,
      cond: D.cond || null, ground: D.ground || null, wall: D.wall || null, terrain: D.terrain || null, ward: D.ward || null,
      raise: raiseKind, monster: opts.monster || D.monster || null, stack: !!D.stack, only: D.only || null, undeadMend: D.undead === 'mend',
      bound: !!D.bound || fb.bound, heals: !!D.heals, cures: D.cures || [], what: D.what || null,
    });
    const base = {
      spellKey: (opts.prep || id) + (opts.monster ? ':' + opts.monster : ''), label, spell, ticks, lead, exposes, stamina: 0,
      prep: opts.prep || null, preps: opts.n == null ? null : opts.n, unprepped: !!opts.unprepped,
      minRange: range[0], maxRange: range[1], reach: range[1], closePenalty: false,
    };
    // A potion or a talisman works on its user alone, in its own time; a talisman needs no free hand.
    if (F) {
      base.form = opts.form;
      if (F.self) Object.assign(base, { minRange: 0, maxRange: 0, reach: 0 });
      if (F.ticks) { base.ticks = C().ticksFor(c, F.ticks); base.lead = C().leadOf(base.ticks, CONFIG.magic.lead); }
      if (F.held) base.held = true;
    }
    if (bolt) {
      return Object.assign(base, {
        kind: 'strike', motion: 'spell', ranged: range[0] > 1,
        damage: damageVector(D.elem, mag),
      });
    }
    // target: what the caster aims at — a square, a foe, an ally or themself, or anyone.
    const target = SQUARE.includes(shape) && !(shape === 'dispel' && D.aim === 'any') ? 'square' : shape === 'drain' ? (spell.radius ? 'square' : 'foe') : D.aim === 'ground' ? 'square' : D.aim;
    return Object.assign(base, { kind: 'cast', target, ranged: true });
  }

  // Backlash: d10 + Control vs the spell's tier × CONFIG.magic.backlashPerTier; stamina lost per point short.
  const backlashTN = (tier) => (tier || 1) * (CONFIG.magic.backlashPerTier || 2);
  async function backlash(c, tier, roller, mod) {
    const cost = backlashTN(tier) + (mod || 0);
    const control = C().rank(c, 'control');
    const r = (await roller({ actorId: c.id, sides: 10, count: 1, label: `${c.name}: backlash`, detail: `d10 + ${control} ≥ ${cost} to cast safely` }))[0];
    const short = cost - (r + control);
    if (short <= 0) return 0;
    return short * CONFIG.magic.backlashPerPoint;
  }

  // ---- Resolution ----------------------------------------------------------------------

  // Caster's d10 + ⌊INT/2⌋ + Arcane (+ bonus: a known name, a tradition feat) against the target's d10 + its resisting
  // attribute ('avoid' = ⌊(DEX + SPD)/4⌋, like a dodge; otherwise ⌊attribute/2⌋). Ties: the target.
  async function contest(roller, caster, target, attr, what, bonus) {
    const cb = Math.floor(C().attr(caster, 'INT') / 2) + C().skill(caster, 'arcane') + (bonus || 0);
    const tb = attr === 'avoid'
      ? Math.floor((C().combatAttr(target, 'DEX') + C().combatAttr(target, 'SPD')) / 4) + C().skill(target, 'evasion')
      : Math.floor(C().attr(target, attr) / 2);
    const rc = (await roller({ actorId: caster.id, sides: 10, count: 1, label: `${caster.name}: ${what}`, detail: `d10 + ${cb}` }))[0];
    const rt = (await roller({ actorId: target.id, sides: 10, count: 1, label: `${target.name}: resist ${what}`, detail: `d10 + ${tb} (${attr === 'avoid' ? 'DEX/SPD, Evasion' : attr})` }))[0];
    return { resisted: rt + tb >= rc + cb, a: rc + cb, b: rt + tb };
  }

  function logger(enc) {
    return (t, cls) => G.Combat.log(enc, t, cls);
  }

  // Put a condition on a target, who may resist (CONFIG.conditions[key].resistedBy).
  async function afflict(enc, caster, target, key, opts, roller) {
    if (!G.Conditions || !CONFIG.conditions[key] || !G.Character.isActive(target)) return false;
    if (caster && C().damageMult(target, 'magic') === 0) { logger(enc)(`The magic washes off ${target.name}.`, 'defend'); return false; }
    if (C().tireless(target) && CONFIG.conditions[key].living) return false;
    if (C().damageMult(target, G.Conditions.typeOf(key)) === 0) { logger(enc)(`${target.name} shrugs it off.`, 'defend'); return false; }
    const ward = G.Conditions.get(target, 'warded');
    const mindish = CONFIG.conditions[key].resistedBy === 'WIL';
    if (mindish && ((ward && ward.kind === 'mind') || G.Effects.has(target, 'mindWard'))) {
      logger(enc)(`${target.name}'s mind is shut against it.`, 'defend');
      return false;
    }
    if (CONFIG.conditions[key].fearOf && G.Effects.has(target, 'noFear')) return false;
    if (G.Conditions.list(target).some((x) => ((CONFIG.conditions[x.key] || {}).immune || []).includes(key))) {
      logger(enc)(`${target.name} shrugs it off.`, 'defend');
      return false;
    }
    if (ward && ward.kind && curesOf(ward.kind).includes(key)) {
      logger(enc)(`${target.name}'s ward keeps it off.`, 'defend');
      return false;
    }
    const resist = CONFIG.conditions[key].resistedBy;
    const name = CONFIG.conditions[key].name;
    if (resist && caster && caster !== target) {
      const k = await contest(roller, caster, target, resist, name.toLowerCase(), opts.contest);
      if (k.resisted) {
        logger(enc)(`${target.name} resists being ${name.toLowerCase()} (${k.b} vs ${k.a}).`, 'defend');
        return false;
      }
    }
    const had = opts.stack && G.Conditions.get(target, key);
    const before = had ? had.mag : 0;
    const n = G.Conditions.add(target, key, Object.assign({ src: caster ? caster.id : null }, opts));
    // A curse cast again (stack) adds to the one already there.
    if (had && n) n.mag = before + (opts.mag || 1);
    logger(enc)(`${target.name} is ${name.toLowerCase()} (${opts.beats} beat${opts.beats > 1 ? 's' : ''}${n && n.mag > 1 && opts.stack ? `, ×${n.mag}` : ''}).`, 'hit');
    // Stunned: ticks on the clock at once (CONFIG.conditions stagger).
    const stagger = CONFIG.conditions[key].stagger;
    if (stagger && enc.clock && enc.clock[target.id] != null && G.Combat) G.Combat.pushClock(enc, target.id, Math.round(stagger * (opts.mag || 1)));
    // Controlled: fights for the caster while it lasts; the caster must hold it (unless it is free: a charm).
    if (CONFIG.conditions[key].control && caster) {
      if (!target.charmed) target.charmed = { side: target.side, control: target.control };
      target.side = caster.side;
      target.control = caster.control || 'auto';
      if (!CONFIG.conditions[key].free) G.Conditions.add(caster, 'concentrating', { beats: opts.beats, src: caster.id });
    }
    return true;
  }

  // What an element does after its blow lands: conditions, a push, a knockdown.
  async function onHit(enc, chars, caster, target, n, roller, opts) {
    const N = EL()[n] || {};
    const H = N.onHit;
    if (!H || !G.Character.isActive(target)) return;
    const ward = G.Conditions && G.Conditions.get(target, 'warded');
    if (ward && ward.kind === n) return; // warded against this element
    const condMag = (opts && opts.condMag) || 1;
    if (H.cond) await afflict(enc, caster, target, H.cond, { beats: H.beats || 1, mag: condMag }, roller);
    if (H.corrode && opts && opts.mag) corrode(enc, target, opts.mag);
    if (H.push && opts && opts.from) await push(enc, chars, target, opts.from, H.push, roller);
    if (H.knockdown && !target.status.prone) {
      const k = await contest(roller, caster, target, 'STR', 'knockdown');
      if (!k.resisted) {
        target.status.prone = true;
        logger(enc)(`${target.name} falls flat (${k.a} vs ${k.b}).`, 'hit');
      }
    }
  }

  // Decay eats what it touches: armor, the shield and the weapon in hand (CONFIG.magic.corrode).
  function corrode(enc, t, mag) {
    const K = CONFIG.magic.corrode || { armor: 1, gear: 0.5 };
    const bits = [];
    const eat = (it, n, label) => {
      if (!it || !(it.durability > 0) || n <= 0) return;
      it.durability = Math.max(0, it.durability - n);
      bits.push(`${label} −${n}${it.durability ? '' : ', ruined'}`);
    };
    eat(t.armor, Math.round(mag * K.armor), 'armor');
    eat(t.shield, Math.round(mag * K.gear), 'shield');
    const w = C().wieldedWeapon(t);
    if (w && Items().weaponMaxDurability(w)) { if (w.durability == null) w.durability = Items().weaponMaxDurability(w); eat(w, Math.round(mag * K.gear), Items().itemName(w).toLowerCase()); }
    if (bits.length) logger(enc)(`Decay eats at ${t.name}'s gear (${bits.join(', ')}).`, 'hit');
  }

  // Lightning leaps on from where a bolt struck (CONFIG.magic.chain): to the nearest other creature within
  // range, friend or foe, at a share of the magnitude, while the d10 allows.
  async function chainOn(enc, chars, caster, first, n, mag, roller) {
    const K = CONFIG.magic.chain;
    if (!K) return;
    const struck = new Set([first.id, caster.id]);
    let from = first, m = mag;
    for (let hop = 0; hop < 6; hop++) {
      m = Math.floor(m * K.share);
      if (m < 1 || !enc.pos[from.id]) return;
      const r = (await roller({ actorId: caster.id, sides: 10, count: 1, label: `${caster.name}: the lightning leaps`, detail: `d10 ≤ ${Math.round(K.chance * 10)} jumps to the nearest within ${K.range}` }))[0];
      if (r > Math.round(K.chance * 10)) return;
      const next = enc.ids.map((id) => chars[id]).filter((x) => x && !struck.has(x.id) && C().isActive(x) && enc.pos[x.id] && G.Combat.dist(enc.pos[x.id], enc.pos[from.id]) <= K.range)
        .sort((a, b) => G.Combat.dist(enc.pos[a.id], enc.pos[from.id]) - G.Combat.dist(enc.pos[b.id], enc.pos[from.id]))[0];
      if (!next) return;
      struck.add(next.id);
      logger(enc)(`The lightning leaps from ${from.name} to ${next.name}.`, 'hit');
      await elementBlow(enc, chars, caster, next, n, m, roller, 'Leaping lightning', { from: enc.pos[from.id], noChain: true });
      from = next;
    }
  }

  // Shove a character `n` squares directly away from a point (stopped by walls and bodies). Each square it is
  // driven into counts as entered: pits take it, runes spring, fire burns (Terrain.enter). Returns the squares moved.
  async function push(enc, chars, t, from, n, roller, verb) {
    const at = enc.pos[t.id];
    const dx = Math.sign(at.x - from.x), dy = Math.sign(at.y - from.y);
    if (!dx && !dy) return 0;
    let moved = 0, stop = false;
    for (let k = 0; k < n && !stop; k++) {
      const nx = enc.pos[t.id].x + dx, ny = enc.pos[t.id].y + dy;
      const free = G.Terrain.passable(enc, nx, ny) && !enc.ids.some((o) => o !== t.id && G.Character.isActive(chars[o]) && enc.pos[o] && enc.pos[o].x === nx && enc.pos[o].y === ny);
      if (!free) break;
      enc.pos[t.id] = { x: nx, y: ny };
      moved++;
      if (enc.tiles && roller) stop = await G.Terrain.enter(enc, chars, t, nx, ny, roller, logger(enc), 'driven');
    }
    if (moved && verb !== false) logger(enc)(`The blast hurls ${t.name} back ${moved} square${moved > 1 ? 's' : ''}.`, 'hit');
    return moved;
  }

  // An element's blow of some magnitude against one character: damage through the combat engine,
  // then its after-effects. Used by bursts, runes, hazards and walls.
  async function elementBlow(enc, chars, caster, target, n, mag, roller, label, opts) {
    if (!G.Character.isActive(target) && !target.status.unconscious) return;
    if (target.status.dead) return;
    opts = opts || {};
    // An element, or a bare damage keyword a hazard names (radiance: light) with no entry of its own.
    const N = EL()[n] || { element: n, name: n };
    let m = mag;
    if (opts.half) m = Math.floor(m / 2);
    const w = wardAgainst(enc, target, { spell: { element: N.element, elem: n, magnitude: m } }, false);
    if (w.blocked) return;
    m = w.magnitude;
    const option = { kind: 'strike', motion: 'spell', label, spell: { elem: n, element: N.element, magnitude: m }, damage: damageVector(n, m) };
    const r = await G.Combat.applyHit(enc, chars, caster, target, option, roller, {});
    logger(enc)(`${label} hits ${target.name}${opts.half ? ' (half: dodged aside)' : ''}: ${r.text}`, 'hit');
    if (m > 0) await onHit(enc, chars, caster, target, n, roller, { from: opts.from || enc.pos[caster.id], condMag: opts.condMag, mag: m });
    if (m > 0) await reagentAfflicts(enc, caster, target, opts.afflicts, roller);
  }

  // After a bolt lands (combat engine): its element's after-effects.
  // A prep's reagent traits that afflict whoever its blow hits (burning, poison...).
  async function reagentAfflicts(enc, a, t, list, roller) {
    for (const x of list || []) if (G.Conditions && G.Character.isActive(t) && !t.status.dead) await afflict(enc, a, t, x.cond, { beats: x.beats, mag: x.mag }, roller);
  }
  async function afterHit(enc, chars, a, t, option, hit, roller) {
    const s = option.spell;
    if (s.elem) await onHit(enc, chars, a, t, s.elem, roller, { from: enc.pos[a.id], condMag: s.condMag, mag: s.magnitude });
    await reagentAfflicts(enc, a, t, s.afflicts, roller);
    // Kindling: a fire spell that lands sets its target burning.
    if (s.element === 'fire' && C().rank(a, 'kindling') && G.Conditions && G.Character.isActive(t)) await afflict(enc, a, t, 'burning', { beats: 2, mag: 1 }, roller);
    if (s.elem && ((EL()[s.elem] || {}).onHit || {}).chain) await chainOn(enc, chars, a, t, s.elem, s.magnitude, roller);
  }

  // A ward meets a spell or a missile. Returns { blocked, magnitude, damage } for the blow to
  // go ahead with (missile weapons: damage vector; spells: magnitude). `missile`: an arrow or a
  // ranged bolt. Logs what the ward does.
  function wardAgainst(enc, target, option, missile) {
    const out = { blocked: false, magnitude: option.spell ? option.spell.magnitude : 0, damage: option.damage ? option.damage.slice() : null };
    const ward = G.Conditions && G.Conditions.get(target, 'warded');
    if (!ward) return out;
    const log = logger(enc);
    const spell = option.spell;
    if (ward.kind === 'magic' && (spell || missile)) {
      let pool = ward.pool || 0;
      if (spell && out.magnitude > 0) { const take = Math.min(pool, out.magnitude); out.magnitude -= take; pool -= take; }
      else if (out.damage) for (let i = 0; i < 3 && pool > 0; i++) { const take = Math.min(pool, out.damage[i]); out.damage[i] -= take; pool -= take; }
      log(`${target.name}'s ward of force takes ${(ward.pool || 0) - pool} of it${pool <= 0 ? ' and breaks' : ''}.`, 'defend');
      ward.pool = pool;
      if (pool <= 0) G.Conditions.remove(target, 'warded');
      if ((spell && out.magnitude <= 0) || (!spell && out.damage && out.damage.every((v) => v <= 0))) out.blocked = true;
    } else if (ward.kind === 'missiles' && missile) {
      // Half the missiles are turned aside (rolled where a die is at hand: the caller decides).
      out.deflect = 0.5;
    } else if (spell && ward.kind === spell.elem) {
      // A ward of Death keeps a ghost's touch off altogether; the others halve their element.
      if ((EL()[ward.kind] || {}).wardBlocks) {
        out.magnitude = 0;
        out.blocked = true;
        log(`${target.name}'s ward against ${(EL()[ward.kind] || {}).name || ward.kind} turns it aside.`, 'defend');
      } else {
        out.magnitude = Math.floor(out.magnitude / 2);
        log(`${target.name}'s ward against ${(EL()[ward.kind] || {}).name || ward.kind} halves it.`, 'defend');
      }
    }
    return out;
  }

  // The squares within `r` of a square (Combat.dist: a radius-2 area leaves out its far corners).
  function area(at, r) {
    const out = [];
    for (let y = at.y - r; y <= at.y + r; y++) for (let x = at.x - r; x <= at.x + r; x++) if (G.Combat.dist(at, { x, y }) <= r) out.push({ x, y });
    return out;
  }

  // Characters within `r` squares of (x, y).
  function within(enc, chars, x, y, r) {
    return enc.ids.filter((id) => chars[id] && !chars[id].status.dead && enc.pos[id] && G.Combat.dist(enc.pos[id], { x, y }) <= r);
  }

  function occupied(enc, chars, x, y) {
    return enc.ids.some((id) => chars[id] && !chars[id].status.dead && enc.pos[id] && enc.pos[id].x === x && enc.pos[id].y === y);
  }

  // Squares of a wall or trench: `length` squares centred on (x, y), across the line from the
  // caster.
  function lineAcross(from, x, y, length) {
    let dx = Math.sign(x - from.x), dy = Math.sign(y - from.y);
    if (!dx && !dy) dx = 1;
    const px = -dy, py = dx; // perpendicular
    const h = Math.floor(length / 2);
    const out = [];
    for (let k = -h; k <= h; k++) out.push({ x: x + k * px, y: y + k * py });
    if (length % 2 === 0) out.pop();
    return out;
  }

  // A rune springs on whoever stepped on it (Terrain.enter calls this).
  // A glyph: its element's blow on whoever is on it (or within its radius), a pit opening, the ground it lays
  // (fire: hot ground) round the square.
  async function springRune(enc, chars, f, x, y, roller) {
    const caster = chars[f.owner] || null;
    const N = EL()[f.elem] || { name: f.elem || 'magic' };
    const r = f.radius || 0;
    for (const id of within(enc, chars, x, y, r)) {
      const t = chars[id];
      if (f.terrain === 'pit' && enc.pos[id].x === x && enc.pos[id].y === y) {
        G.Terrain.add(enc, x, y, 'pit', { side: f.side, owner: f.owner });
        t.status.prone = true;
        logger(enc)(`The ground opens under ${t.name}!`, 'hit');
      }
      await elementBlow(enc, chars, caster || t, t, f.elem, f.mag, roller, `The rune of ${N.name.toLowerCase()}`, { from: { x, y }, condMag: f.condMag });
    }
    if (f.ground && CONFIG.terrain[f.ground]) for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) {
      if (G.Terrain.passable(enc, xx, yy)) G.Terrain.add(enc, xx, yy, f.ground, { beats: 3, mag: Math.max(0, (f.mag || 1) - 4), elem: f.elem, owner: f.owner, side: f.side });
    }
  }

  // Life mends a living body (CONFIG.magic.heal): every wound stops bleeding, the worst wounds condMag severity steps
  // better (condMag: 1; 2 for a stronger heal), and stamina back by the spell's magnitude (share < 1 for a burst). The collapsed come
  // round; the down come to once their wounds are under their boxes. Returns a line.
  function mend(t, s, share) {
    const H = CONFIG.magic.heal;
    const was = !C().isActive(t);
    const stopped = C().bindWounds(t) > 0;
    const before = t.stamina;
    t.stamina = Math.min(C().maxStamina(t), t.stamina + Math.round((H.stamina + H.staminaPerMag * s.magnitude) * share));
    const steps = C().mendWounds(t, 1, s.condMag);
    if (C().collapsed(t) && t.stamina > 0) C().comeRound(t);
    const woke = was && C().isActive(t);
    const bits = [stopped ? 'bleeding stops' : null, steps ? `wounds ${steps} better` : null, t.stamina > before ? `+${t.stamina - before} stamina` : null].filter(Boolean);
    return `${t.name}: ${bits.length ? bits.join(', ') : 'nothing to mend'}${woke ? `; ${t.name} comes to` : ''}.`;
  }

  // What a given Transfer does: bleeding stopped, then each point a severity step of the worst wound better, or with
  // none left, stamina.
  function giveLife(t, pts) {
    const was = !C().isActive(t);
    const stopped = C().bindWounds(t) > 0;
    const steps = C().mendWounds(t, 1, pts);
    const before = t.stamina;
    t.stamina = Math.min(C().maxStamina(t), t.stamina + (pts - steps) * CONFIG.magic.transfer.staminaPerCON);
    if (C().collapsed(t) && t.stamina > 0) C().comeRound(t);
    C().updateCondition(t);
    const woke = was && C().isActive(t);
    const bits = [stopped ? 'bleeding stops' : null, steps ? `wounds ${steps} better` : null, t.stamina > before ? `+${t.stamina - before} stamina` : null].filter(Boolean);
    return `${t.name}: ${bits.length ? bits.join(', ') : 'nothing to mend'}${woke ? `; ${t.name} comes to` : ''}.`;
  }

  // Dead, but still within reach of a Life restore (CONFIG.magic.revive): the fight stamps the beat they died in.
  function revivable(enc, c) {
    const R = CONFIG.magic.revive;
    return !!(R && c && c.status.dead && !c.vanished && !c.raised && !c.conjured && !C().tireless(c) && c.status.diedBeat != null && enc && enc.beat - c.status.diedBeat <= R.beats);
  }

  // Called back from death: bleeding stopped, the worst wounds revive.mend steps better, alive but down at 0 stamina.
  function revive(t) {
    C().bindWounds(t);
    t.status.dead = false;
    t.status.down = true;
    t.status.unconscious = true;
    t.status.collapsed = null;
    t.stamina = 0;
    delete t.status.diedBeat;
    C().mendWounds(t, 1, CONFIG.magic.revive.mend);
    if (!C().isActive(t)) t.stamina = 0;
    return `${t.name} comes back from death, breathing but ${C().isActive(t) ? 'weak' : 'down'}.`;
  }

  // A heal mends; a ward against an element first lifts the conditions it inflicts
  // (Decay also drains the poison from the blood). Returns log lines.
  function restore(t, s, share) {
    const lines = [];
    for (const n of s.elem ? [s.elem] : []) {
      const N = EL()[n] || {};
      if (s.heals && !C().tireless(t)) lines.push(mend(t, s, share));
      const lifted = (s.heals ? [] : curesOf(n)).concat(s.cures || []).filter((k) => G.Conditions.has(t, k));
      for (const k of lifted) G.Conditions.remove(t, k);
      if (N.curesPoison && G.Conditions.has(t, 'poisoned')) { G.Conditions.remove(t, 'poisoned'); lifted.push('poison'); }
      if (lifted.length) lines.push(`${t.name}: ${lifted.map((k) => (CONFIG.conditions[k] ? CONFIG.conditions[k].name : k).toLowerCase()).join(', ')} lifted.`);
    }
    return lines;
  }

  // Summon: an elemental of the spell's element, a ghost (Death), or a kind of outsider called by name. It is simply in
  // the world for its beats: unbound, it is frenzied (strikes the nearest body, friend or foe) until a Bind takes
  // hold of it; a bound summons comes bound to the caster. It stands with the caster's side either way, so the
  // caster's friends don't go for it unless it goes for them.
  function summon(enc, chars, caster, s, at) {
    if (!G.Enemies || !G.Enemies.makeConjured) return null;
    const kind = s.monster === 'elemental' ? 'elemental' : { monster: s.monster };
    const c = G.Enemies.makeConjured(kind, s.elem, s.magnitude);
    if (!c) return null;
    c.traits = Object.assign({}, c.traits, undead(c) ? {} : { outsider: true });
    join(enc, chars, caster, c, at, { by: caster.id, beats: s.beats || 4, summoned: true, bound: !!s.bound });
    if (!s.bound) frenzy(c, s.beats || 4);
    return c;
  }

  // An unbound summons: the frenzy lasts as long as it does (a Bind ends it).
  function frenzy(c, beats) {
    G.Conditions.add(c, 'enraged', { beats: beats + 1, src: null });
    c.conjured.bound = false;
  }

  // Raise Dead: the body nearest the aim (within a square) gets up on the caster's side, as the spell says
  // (CONFIG.magic.raise: a skeleton; with the feats, a zombie or a mummy). It lasts the fight and falls when its
  // caster does.
  function raise(enc, chars, caster, spell, at) {
    const body = enc.ids.map((id) => chars[id]).filter((d) => d && d.status.dead && !d.vanished && !d.raised && enc.pos[d.id] && G.Combat.dist(enc.pos[d.id], at) <= 1)
      .sort((x, y) => G.Combat.dist(enc.pos[x.id], at) - G.Combat.dist(enc.pos[y.id], at))[0];
    if (!body || !G.Enemies || !G.Enemies.makeRaised) return null;
    const c = G.Enemies.makeRaised(spell.raise, body);
    if (!c) return null;
    body.raised = true;
    body.vanished = true; // the body is up and walking: it no longer lies there
    return join(enc, chars, caster, c, enc.pos[body.id], { by: caster.id, beats: null, bound: true });
  }

  // Wither on the undead: as Life on the living (the tireless have no stamina: their wounds mend instead,
  // ⌈magnitude / 2⌉ + condMag − 1 severity steps).
  function mendUndead(t, s) {
    const steps = C().mendWounds(t, 1, Math.max(1, Math.ceil(s.magnitude / 2)) + s.condMag - 1);
    return `${t.name} drinks the death in: ${steps ? `wounds ${steps} better` : 'nothing to mend'}.`;
  }

  // Conditions a spell can lay (any spell's or element's), and wards: what a dispel lifts.
  function dispellable() {
    const out = new Set(['warded', 'controlled', 'enthralled', 'concentrating']);
    for (const D of Object.values(SPELLS())) if (D.cond) out.add(D.cond);
    for (const E of Object.values(EL())) if (E.onHit && E.onHit.cond) out.add(E.onHit.cond);
    return out;
  }

  // Lift every spell on a creature; one held by a charm comes back to themselves. Returns the names lifted.
  function dispelOn(t) {
    const set = dispellable();
    const gone = G.Conditions.list(t).filter((x) => set.has(x.key));
    for (const x of gone) G.Conditions.remove(t, x.key);
    if (t.charmed && !G.Conditions.list(t).some((x) => (CONFIG.conditions[x.key] || {}).control)) {
      t.side = t.charmed.side; t.control = t.charmed.control; delete t.charmed;
    }
    // A summons raging unbound stays unbound: its frenzy is what it is, not a spell on it.
    if (t.conjured && t.conjured.summoned && !t.conjured.bound && gone.some((x) => x.key === 'enraged')) G.Conditions.add(t, 'enraged', { beats: t.conjured.beats + 1 });
    return gone.map((x) => CONFIG.conditions[x.key].name.toLowerCase());
  }

  // A new fighter on the caster's side, acting a standard action's ticks from now.
  function join(enc, chars, caster, c, at, conjured) {
    c.side = caster.side;
    c.control = 'auto';
    c.conjured = conjured;
    chars[c.id] = c;
    (enc.extra || (enc.extra = {}))[c.id] = c;
    enc.ids.push(c.id);
    if (G.Combat) G.Combat.enter(enc, c.id, CONFIG.magic.joins);
    enc.pos[c.id] = { x: at.x, y: at.y };
    return c;
  }

  // Resolve a 'cast' declaration. posAtStart: where everyone stood when the pass began.
  async function resolveCast(enc, chars, d, roller, posAtStart) {
    const a = chars[d.actor];
    const o = d.option, s = o.spell;
    const log = logger(enc);
    const from = posAtStart[a.id];
    const at = d.target ? posAtStart[d.target] : d.at;
    if (!at) return;
    const distance = G.Combat.dist(from, at);
    // A name: only one whose name the caster knows.
    if (s.named && (!d.target || !knowsName(a, chars[d.target]))) return log(`${a.name}'s ${o.label} fizzles, because the name means nothing.`, 'fizzle');
    if (distance > o.maxRange || distance < (o.target === 'ally' || o.target === 'any' ? 0 : o.minRange)) return log(`${a.name}'s ${o.label} fizzles, because the target is out of range.`, 'fizzle');
    // Blink needs no line (it goes through); everything else does.
    if (distance >= 2 && s.shape !== 'blink' && G.Terrain.lineCheck(enc, from, at, 'missile').blocked) return log(`${a.name}'s ${o.label} fizzles with no clear line.`, 'fizzle');
    // Spells for one kind (Command Undead: the undead; Banish: outsiders) have no hold on others.
    const t0 = d.target ? chars[d.target] : null;
    if (t0 && s.only && !fits(t0, s.only)) return log(`${a.name}'s ${o.label} has no hold on ${t0.name}.`, 'fizzle');
    if (!(await G.Combat.castSpell(enc, a, o, roller))) return;
    const side = a.side;
    switch (s.shape) {
      case 'area': {
        if (s.delayed) {
          // Delayed: the area is marked for everyone to see and breaks at the next beat (Magic.breakDelayed).
          for (const { x, y } of area(at, s.radius)) G.Terrain.add(enc, x, y, 'gathering', { beats: 1, owner: a.id, side, elem: s.elem });
          (enc.delayed || (enc.delayed = [])).push({ caster: a.id, at: { x: at.x, y: at.y }, spell: s, label: o.label });
          return log(`${a.name} casts ${o.label}: the air over (${at.x + 1}, ${at.y + 1}) begins to gather; it breaks at the next beat.`, 'hit');
        }
        log(`${a.name} casts ${o.label} at (${at.x + 1}, ${at.y + 1}).`, 'hit');
        // Round the caster's own square (aimed at themself): the caster is spared.
        const centred = at.x === from.x && at.y === from.y;
        for (const id of within(enc, chars, at.x, at.y, s.radius)) {
          if (centred && id === a.id) continue;
          const t = chars[id];
          const k = await contest(roller, a, t, 'avoid', o.label);
          await elementBlow(enc, chars, a, t, s.elem, s.magnitude, roller, o.label, { half: k.resisted, from: at, condMag: s.condMag, afflicts: s.afflicts });
        }
        return;
      }
      case 'ground': {
        let n = 0;
        const grounds = [s.ground];
        for (const { x, y } of area(at, s.radius)) {
          if (!G.Terrain.passable(enc, x, y)) continue;
          let any = false;
          for (const g of grounds) if (G.Terrain.add(enc, x, y, g, { beats: s.beats, mag: s.magnitude - 1, elem: s.elem, owner: a.id, side })) any = true;
          if (any) n++;
        }
        return log(`${a.name} casts ${o.label}: ${grounds.map((g) => CONFIG.terrain[g].name.toLowerCase()).join(' and ')} cover${grounds.length > 1 ? '' : 's'} ${n} squares.`, 'hit');
      }
      case 'wall': {
        const solid = !!CONFIG.terrain[s.wall].wall;
        const squares = lineAcross(from, at.x, at.y, s.length).filter((q) => G.Terrain.inGrid(enc, q.x, q.y) && !(solid && occupied(enc, chars, q.x, q.y)));
        for (const q of squares) G.Terrain.add(enc, q.x, q.y, s.wall, { beats: s.beats, mag: Math.max(0, s.magnitude - 1), elem: s.elem, owner: a.id, side });
        return log(`${a.name} casts ${o.label}: a ${CONFIG.terrain[s.wall].name.toLowerCase()} rises across ${squares.length} square${squares.length === 1 ? '' : 's'}.`, 'hit');
      }
      case 'terrain': {
        const squares = lineAcross(from, at.x, at.y, s.length).filter((q) => G.Terrain.passable(enc, q.x, q.y));
        for (const q of squares) {
          G.Terrain.add(enc, q.x, q.y, s.terrain, { beats: s.beats, elem: s.elem, owner: a.id, side });
          const who = enc.ids.find((id) => chars[id] && C().isActive(chars[id]) && enc.pos[id].x === q.x && enc.pos[id].y === q.y);
          if (who) {
            const t = chars[who];
            const k = await contest(roller, a, t, 'avoid', 'the opening pit');
            if (k.resisted) log(`${t.name} keeps to the edge of the pit (${k.b} vs ${k.a}).`, 'defend');
            else {
              t.status.prone = true;
              t.stamina = Math.max(0, t.stamina - CONFIG.terrain.pitDamage);
              log(`${t.name} drops into the pit.`, 'hit');
            }
          }
        }
        return log(`${a.name} casts ${o.label}: the ground opens across ${squares.length} square${squares.length === 1 ? '' : 's'}.`, 'hit');
      }
      case 'rune': {
        const f = G.Terrain.add(enc, at.x, at.y, 'rune', { elem: s.elem, mag: s.magnitude, owner: a.id, side, hidden: true });
        if (f) { f.radius = s.radius; f.condMag = s.condMag; f.terrain = s.terrain; f.ground = s.ground; }
        return log(`${a.name} traces a rune on the ground.`, 'pass');
      }
      case 'bane':
      case 'mind': {
        const t = chars[d.target];
        if (!t || !C().isActive(t)) return log(`${a.name}'s ${o.label} fizzles.`, 'fizzle');
        log(`${a.name} casts ${o.label} on ${t.name}.`, 'hit');
        // Wither mends the undead it would wither in the living.
        if (s.undeadMend && undead(t)) return log(mendUndead(t, s), 'defend');
        // A Bind on a summons of the caster's own, raging unbound: it is bound now.
        if (s.cond === 'controlled' && t.side === a.side && t.conjured && t.conjured.summoned && !t.conjured.bound) {
          const k = await contest(roller, a, t, 'WIL', 'binding', s.contest);
          if (k.resisted) return log(`${t.name} slips the binding (${k.b} vs ${k.a}).`, 'defend');
          G.Conditions.remove(t, 'enraged');
          t.conjured.bound = true;
          return log(`${a.name} binds ${t.name} to their will (${k.a} vs ${k.b}).`, 'hit');
        }
        if (t.side === a.side) return log(`${a.name}'s ${o.label} finds no foe in ${t.name}.`, 'fizzle');
        await afflict(enc, a, t, s.cond, { beats: s.beats, mag: s.condMag, stack: s.stack, contest: s.contest }, roller);
        return;
      }
      case 'boon': {
        const t = chars[d.target];
        if (!t || t.status.dead) return log(`${a.name}'s ${o.label} fizzles.`, 'fizzle');
        log(`${a.name} casts ${o.label} on ${t === a ? 'themself' : t.name}.`, 'defend');
        G.Conditions.add(t, s.cond, { beats: s.beats, mag: s.condMag, src: a.id });
        return log(`${t.name} is ${CONFIG.conditions[s.cond].name.toLowerCase()} (${s.beats} beats).`, 'defend');
      }
      case 'drain': {
        // Transfer: what each one hit loses of the element (Life: CON), the caster gains (CONFIG.magic.transfer).
        const who = s.radius ? within(enc, chars, at.x, at.y, s.radius).filter((id) => id !== a.id) : d.target ? [d.target] : [];
        if (!who.length) return log(`${a.name}'s ${o.label} finds no one.`, 'fizzle');
        if (s.radius) log(`${a.name} casts ${o.label} at (${at.x + 1}, ${at.y + 1}).`, 'hit');
        let taken = 0;
        for (const id of who) {
          const t = chars[id];
          if (!t || t.status.dead) continue;
          const k = await contest(roller, a, t, 'avoid', o.label);
          const before = C().woundLoad(t);
          await elementBlow(enc, chars, a, t, s.elem, s.magnitude, roller, o.label, { half: k.resisted, from: at, condMag: s.condMag, afflicts: s.afflicts });
          taken += Math.max(0, C().woundLoad(t) - before);
        }
        if (!taken) return log(`${a.name} draws nothing back.`, 'fizzle');
        const mend = C().mendWounds(a, 1, taken);
        const st = (taken - mend) * CONFIG.magic.transfer.staminaPerCON;
        const was = a.stamina;
        if (st) a.stamina = Math.min(C().maxStamina(a), a.stamina + st);
        const bits = [mend ? `wounds ${mend} better` : null, a.stamina > was ? `+${a.stamina - was} stamina` : null].filter(Boolean);
        return log(`${a.name} draws in what the spell took${bits.length ? ': ' + bits.join(', ') : ''}.`, 'defend');
      }
      case 'give': {
        // Transfer to an ally: points of the caster's own life, each a lost CON mended (else stamina), each paid in
        // the caster's stamina (CONFIG.magic.transfer). The caster keeps enough to stay on their feet.
        const t = chars[d.target];
        const per = CONFIG.magic.transfer.staminaPerCON;
        const can = Math.min(Math.ceil(s.magnitude / 2), Math.floor((a.stamina - 1) / per));
        if (!t || t === a || !enc.pos[t.id] || (t.status.dead && !revivable(enc, t))) return log(`${a.name}'s ${o.label} fizzles.`, 'fizzle');
        if (!can) return log(`${a.name} has no life left to give.`, 'fizzle');
        a.stamina -= can * per;
        C().updateCondition(a);
        log(`${a.name} gives ${t.name} of their life (−${can * per} stamina).`, 'defend');
        if (t.status.dead) return log(revive(t), 'defend');
        return log(giveLife(t, can), 'defend');
      }
      case 'restore': {
        const t = chars[d.target];
        if (!t || t.status.dead || !enc.pos[t.id]) return log(`${a.name}'s ${o.label} fizzles.`, 'fizzle');
        log(`${a.name} casts ${o.label} on ${t === a ? 'themself' : t.name}${s.radius ? ' and all around' : ''}.`, 'defend');
        // With a radius: everyone living within it, friend or foe, at a share of the stamina.
        const who = s.radius ? within(enc, chars, enc.pos[t.id].x, enc.pos[t.id].y, s.radius).map((id) => chars[id]) : [t];
        const share = s.radius ? CONFIG.magic.heal.areaShare : 1;
        for (const x of who) for (const line of restore(x, s, share)) log(line, 'defend');
        return;
      }
      case 'revive': {
        // Call Back: one who died in this fight, still in the window, is called back.
        const t = chars[d.target];
        if (!t || !revivable(enc, t) || !enc.pos[t.id]) return log(`${a.name}'s ${o.label} fizzles with no one to call back.`, 'fizzle');
        log(`${a.name} casts ${o.label} on the body of ${t.name}.`, 'defend');
        return log(revive(t), 'defend');
      }
      case 'ward': {
        const t = chars[d.target];
        if (!t || t.status.dead) return log(`${a.name}'s ${o.label} fizzles.`, 'fizzle');
        // A ward of an element on an ally: what that element left on them is lifted, then it is kept off.
        if (s.elem && s.ward !== 'magic') for (const line of restore(t, Object.assign({}, s, { heals: false }), 1)) log(line, 'defend');
        const kind = s.ward;
        const pool = kind === 'magic' ? s.magnitude * 3 : null;
        G.Conditions.add(t, 'warded', { beats: s.beats, mag: s.condMag, kind, pool, src: a.id });
        const wname = ((EL()[kind] || {}).name || kind).toLowerCase();
        const what = { magic: `a shell of force (${pool} points against spells and missiles)` }[kind] || `a ward against ${wname}`;
        return log(`${a.name} casts ${o.label}: ${what} wraps ${t === a ? 'them' : t.name} (${s.beats} beats).`, 'defend');
      }
      case 'blink': {
        if (!G.Terrain.passable(enc, at.x, at.y) || occupied(enc, chars, at.x, at.y)) return log(`${a.name}'s ${o.label} fizzles for lack of room there.`, 'fizzle');
        // A step through space: walls, pits and grips don't hold you.
        if (G.Combat.releaseAll) G.Combat.releaseAll(chars, a);
        if (G.Conditions) for (const x of G.Conditions.list(a).slice()) if ((CONFIG.conditions[x.key] || {}).noMove) G.Conditions.remove(a, x.key);
        a.status.webbed = 0;
        enc.pos[a.id] = { x: at.x, y: at.y };
        return log(`${a.name} blinks to (${at.x + 1}, ${at.y + 1}).`, 'defend');
      }
      case 'summon': {
        if (!G.Terrain.passable(enc, at.x, at.y) || occupied(enc, chars, at.x, at.y)) return log(`${a.name}'s ${o.label} fizzles for lack of room.`, 'fizzle');
        // Called from inside the caster's own summoning circle (OVERHAUL.md M7): bound, and twice as long.
        const circle = (enc.circles || []).find((q) => q.kind === 'summoning' && q.owner === a.id && enc.pos[a.id] && G.Combat.dist(enc.pos[a.id], q) <= q.r);
        const ss = circle ? Object.assign({}, s, { bound: true, beats: (s.beats || 4) * 2 }) : s;
        const c = summon(enc, chars, a, ss, at);
        if (!c) return log(`${a.name}'s ${o.label} fizzles.`, 'fizzle');
        const p = enc.pos[c.id];
        return log(`${a.name} casts ${o.label}${circle ? ' from the circle' : ''}: ${c.name} appears at (${p.x + 1}, ${p.y + 1}) for ${c.conjured.beats} beats${ss.bound ? ', bound' : ', unbound and raging'}.`, 'hit');
      }
      case 'dispel': {
        // Dispel: every spell on a creature (curses, charms, boons, wards), or every spell laid on the squares
        // round the one aimed at (walls, hazards, runes).
        if (d.target) {
          const t = chars[d.target];
          if (!t || t.status.dead) return log(`${a.name}'s ${o.label} fizzles.`, 'fizzle');
          const gone = dispelOn(t);
          return log(`${a.name} casts ${o.label} on ${t.name}: ${gone.length ? gone.join(', ') + ' lifted' : 'nothing there to lift'}.`, gone.length ? 'hit' : 'fizzle');
        }
        let n = 0;
        for (const { x, y } of area(at, s.radius)) {
          const before = G.Terrain.at(enc, x, y).length;
          G.Terrain.remove(enc, x, y, (f) => !!f.owner && !(CONFIG.terrain[f.kind] || {}).permanent);
          n += before - G.Terrain.at(enc, x, y).length;
        }
        return log(`${a.name} casts ${o.label}: ${n ? `${n} spell${n > 1 ? 's' : ''} on the ground unmade` : 'nothing laid there'}.`, n ? 'hit' : 'fizzle');
      }
      case 'banish': {
        const t = chars[d.target];
        if (!t || !C().isActive(t)) return log(`${a.name}'s ${o.label} fizzles.`, 'fizzle');
        const k = await contest(roller, a, t, 'WIL', 'banishing', s.contest);
        if (k.resisted) return log(`${t.name} holds to the world (${k.b} vs ${k.a}).`, 'defend');
        t.status.dead = true;
        t.vanished = true;
        return log(`${a.name} casts ${o.label}: ${t.name} is sent out of the world (${k.a} vs ${k.b}).`, 'hit');
      }
      case 'channel': {
        // Channel (OVERHAUL.md M3 D: no pools left to fill): the caster's stamina poured into an ally, up to
        // magnitude × CONFIG.magic.channel.staminaPerPoint, never the caster's last point.
        const t = chars[d.target];
        if (!t || !C().isActive(t) || t === a) return log(`${a.name}'s ${o.label} fizzles.`, 'fizzle');
        const per = (CONFIG.magic.channel || {}).staminaPerPoint || 3;
        const n = Math.min(s.magnitude * per, C().maxStamina(t) - t.stamina, a.stamina - 1);
        if (n <= 0) return log(`${a.name}'s ${o.label} finds nothing to fill.`, 'fizzle');
        a.stamina -= n;
        t.stamina += n;
        C().updateCondition(a);
        C().updateCondition(t);
        return log(`${a.name} casts ${o.label}: ${n} stamina from ${a.name} to ${t.name}.`, 'defend');
      }
      case 'see': {
        // See: hidden runes and traps round the square come to light for everyone, and the unseen are picked out;
        // See + Magic also names the spells on everyone there, See + Outsider the outsiders.
        let found = 0;
        for (const { x, y } of area(at, s.radius)) {
          for (const f of G.Terrain.at(enc, x, y)) if (f.hidden) { f.hidden = false; found++; }
        }
        const near = within(enc, chars, at.x, at.y, s.radius).map((id) => chars[id]).filter((t) => C().isActive(t));
        for (const t of near) if (G.Conditions.has(t, 'unseen') && t.side !== side) { G.Conditions.remove(t, 'unseen'); found++; }
        const bits = [found ? `${found} hidden thing${found > 1 ? 's' : ''} brought to light` : 'nothing hidden'];
        if (s.what === 'magic') {
          const on = near.map((t) => [t, G.Conditions.list(t).filter((x) => dispellable().has(x.key))]).filter(([, l]) => l.length);
          bits.push(on.length ? on.map(([t, l]) => `${t.name}: ${l.map((x) => CONFIG.conditions[x.key].name.toLowerCase()).join(', ')}`).join('; ') : 'no spells on anyone');
        }
        if (s.what === 'outsider') {
          const os = near.filter(outsider);
          bits.push(os.length ? `outsiders: ${os.map((t) => t.name).join(', ')}` : 'no outsiders');
        }
        return log(`${a.name} casts ${o.label}: ${bits.join('; ')}.`, 'pass');
      }
      case 'raise': {
        const c = raise(enc, chars, a, s, at);
        if (!c) return log(`${a.name}'s ${o.label} fizzles with no body to raise there.`, 'fizzle');
        const p = enc.pos[c.id];
        return log(`${a.name} casts ${o.label}: ${c.name} rises at (${p.x + 1}, ${p.y + 1}).`, 'hit');
      }
      default:
        return log(`${a.name}'s ${o.label} does nothing.`, 'fizzle');
    }
  }

  // At a beat, before wounds and conditions: Delayed spells break.
  async function breakDelayed(enc, chars, roller) {
    const due = enc.delayed || [];
    enc.delayed = [];
    for (const d of due) {
      const a = chars[d.caster];
      if (!a) continue;
      const s = d.spell;
      logger(enc)(`${a.name}'s ${d.label} breaks over (${d.at.x + 1}, ${d.at.y + 1}).`, 'hit');
      for (const id of within(enc, chars, d.at.x, d.at.y, s.radius)) {
        const t = chars[id];
        if (!C().isActive(t)) continue;
        await elementBlow(enc, chars, a, t, s.elem, s.magnitude, roller, d.label, { from: d.at, condMag: s.condMag, afflicts: s.afflicts });
      }
    }
  }

  // At a beat: conjured creatures fade; the raised fall when the one who raised them does.
  function beat(enc, chars) {
    const lines = [];
    for (const id of enc.ids) {
      const c = chars[id];
      if (!c || !c.conjured || c.status.dead) continue;
      if (c.conjured.beats == null) {
        const by = chars[c.conjured.by];
        if (c.conjured.bound && (!by || !C().isActive(by))) { c.status.dead = true; c.vanished = true; lines.push(`${c.name} falls, its maker gone.`); }
        continue;
      }
      c.conjured.beats -= 1;
      if (c.conjured.beats <= 0) {
        c.status.dead = true;
        c.vanished = true;
        lines.push(`${c.name} fades away.`);
      }
    }
    return lines;
  }

  G.Magic = { reagentTraits, spellDef, known, elemsKnown, spellBonus, fits, undead, outsider, summon, dispelOn, dispellable, namedOutsiders, revivable, revive, callsBack, giveLife, breakDelayed, raise, join, corrode, chainOn, powerOptions, castableOptions, usePower, rechargeAll, chargesLeft, mend, restore, curesOf, knowsName, wardAgainst, prepKey, parseKey, unitsOf, parseUnits, pickUnits, prepMinutes, prepPlan, addPrep, prepCount, spendPrep, prepsOf, stockPreps, leastGood, formFits, cannotForm, chargeOnHit, chargedHit, chargeRoom, boundConstant, applyBound, bindGem, schoolFeat, cannotLearn, isCaster, overchannelRoom, overchannelCost, backlashTN, spellOptions, knows, backlash, makeOption, contest, afflict, onHit, elementBlow, afterHit, springRune, resolveCast, lineAcross, beat, push };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
