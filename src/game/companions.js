/*
 * Companions (PROVISIONAL, the user's idea): a familiar (feat Familiar, magic) or an animal companion (feat Animal
 * Companion, perception). Each is a full character kept on its owner (c.companion), so its wounds carry from fight
 * to fight like anyone's. It joins every fight on the party's side, run by the AI, and rests when the party rests.
 *
 * What may follow whom is data (rules.yaml game.companions): for each kind, the monsters.yaml keys on offer by feat
 * rank (rank II offers stronger beasts). The owner picks one (c.companionChoice); otherwise the last on offer.
 *   familiar  prep time cut per Familiar rank while it lives (Magic.prepMinutes); its death costs the owner `death`
 *             attribute points (the bond tears)
 *   beast     a fighter at your side
 * A dead companion is gone until the party rests in town (a new one answers the call).
 * A hero may have their own (start.yaml `companions`, kept as c.bonds): `beast`, a monster key a rank, known by its own
 * name; and `familiar`, a watcher (rules.yaml game.companions.watchers) that never fights but lends its owner its
 * `effects`. The owner can send either off and call it back (c.sentOff). DOM-free.
 */
(function (G) {
  'use strict';
  const C = G.Character;

  const cfg = () => (G.CONFIG.game && G.CONFIG.game.companions) || {};

  // What this character's feats entitle them to: { kind, rank, options: [monster keys] } or null.
  function entitlement(c) {
    const fam = C.rank(c, 'familiar'), beast = C.rank(c, 'animal_companion');
    const own = beast && c.bonds && c.bonds.beast;
    if (own) return { kind: 'beast', rank: beast, own: true, options: [own[Math.min(beast, own.length) - 1]] };
    const pick = (kind, rank) => {
      const K = cfg()[kind] || {};
      const byRank = K.ranks || [];
      const options = [].concat(...byRank.slice(0, rank)).filter((k) => G.Enemies.MONSTERS[k]);
      return options.length ? { kind, rank, options } : null;
    };
    // A character with both keeps the beast: it is the bigger help in a fight (the familiar's points aside).
    return (beast && pick('beast', beast)) || (fam && pick('familiar', fam)) || null;
  }

  function make(c, ent) {
    const key = ent.options.includes(c.companionChoice) ? c.companionChoice : ent.options[ent.options.length - 1];
    const [b] = G.Enemies.makeMonster(key);
    b.name = ent.own ? G.Enemies.MONSTERS[key].name : `${c.name.split(' ')[0]}'s ${G.Enemies.MONSTERS[key].name.toLowerCase()}`;
    b.own = !!ent.own;
    b.side = 'party';
    b.control = 'auto';
    b.lootTable = null;
    b.xp = 0;
    b.faction = null;
    b.owner = c.id;
    b.familiar = ent.kind === 'familiar';
    b.companionKind = key;
    return b;
  }

  // Bring every member's companion in line with their feats. `town`: a dead one is replaced (it answers the call
  // in town). Returns lines for the log.
  function ensure(world, opts) {
    opts = opts || {};
    const lines = [];
    for (const c of G.World.party(world)) {
      const ent = entitlement(c);
      if (!ent) { if (c.companion) c.companion = null; continue; }
      const cur = c.companion;
      const wrong = cur && (!ent.options.includes(cur.companionKind) || (cur.familiar !== (ent.kind === 'familiar')) || (c.companionChoice && c.companionChoice !== cur.companionKind && ent.options.includes(c.companionChoice)));
      if (!cur || wrong || (cur.status.dead && opts.town)) {
        c.companion = make(c, ent);
        if (cur || opts.announce) lines.push(`${c.companion.name} answers ${c.name}'s call.`);
      } else C.normalize(cur);
    }
    return lines;
  }

  // Companions who come into a fight: those of members still on their feet, themselves alive.
  function fighting(world) {
    return G.World.active(world).filter((c) => !away(c, 'beast')).map((c) => c.companion).filter((b) => b && C.isActive(b));
  }

  // ---- Sent off and called back; the watcher ---------------------------------------------------------------------
  const away = (c, kind) => !!(c.sentOff && c.sentOff[kind]);
  // `kind`: 'beast' (whatever fights beside them) or 'familiar' (the watcher). True: it is with its owner now.
  function call(c, kind, here) { (c.sentOff = c.sentOff || {})[kind] = !here; return here; }
  // The watcher with this character: { id, name, art, effects }, or null (none, or sent off).
  function watcher(c, any) {
    const id = c && c.bonds && c.bonds.familiar, W = id && (cfg().watchers || {})[id];
    return W && (any || !away(c, 'familiar')) ? Object.assign({ id }, W) : null;
  }
  // Who goes about with the party, for the map: { owner, beast } (a character) or { owner, watcher }.
  function following(world) {
    const out = [];
    for (const c of G.World.active(world)) {
      if (c.companion && !away(c, 'beast') && !c.companion.status.dead) out.push({ owner: c, beast: c.companion });
      const w = watcher(c);
      if (w) out.push({ owner: c, watcher: w });
    }
    return out;
  }

  // After a fight: a familiar that died tears at its owner (once).
  function afterFight(world) {
    const lines = [];
    const D = (cfg().familiar || {}).death || { WIL: 2 };
    for (const c of G.World.party(world)) {
      const b = c.companion;
      if (!b || !b.status.dead || b.mourned) continue;
      b.mourned = true;
      // An attribute named in `death` is harm where wounds.attrPlace puts it (WIL: the head).
      if (b.familiar) for (const [a, n] of Object.entries(D)) { C.harm(c, n, G.CONFIG.wounds.attrPlace[a] || 'torso', 'bond'); C.updateCondition(c); }
      lines.push(b.own ? `${b.name} is down, and out of it until the party rests in town.` : b.familiar ? `${b.name} is dead; the torn bond costs ${c.name} ${Object.values(D).reduce((t, n) => t + n, 0)} harm.` : `${b.name} is dead.`);
    }
    return lines;
  }

  // Rest: the living get their stamina back and the day's heal, as their owners do.
  function rest(world, long) {
    for (const c of G.World.party(world)) {
      const b = c.companion;
      if (!b || b.status.dead) continue;
      if (long) {
        b.weary = 0;
        C.bindWounds(b);
        C.mendWounds(b, 1, 1);
        b.status = C.freshStatus();
        C.updateCondition(b);
      }
      b.stamina = C.maxStamina(b);
      b.status.unconscious = false;
      b.status.collapsed = null;
      C.updateCondition(b);
    }
  }

  G.Companions = { entitlement, ensure, fighting, afterFight, rest, make, away, call, watcher, following };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
