const L = require('./lib.js');
const { C, Combat, Enemies, CONFIG } = L;
const B = L.B;
function mk(arch, o) { const c = L.build(arch, o); c.side = o && o.side || 'a'; return c; }
function mon(id){ const m = Enemies.makeMonster(id)[0]; m.side='b'; m.stamina=C.maxStamina(m); return m; }
function opts(c){ return C.attackOptions(c).filter(o=>!o.spell); }
function summary(a, t, o, kind) {
  const n = Combat.defenseNumbersBase ? null : null;
  const enc = null;
  let pdef = 0, margins;
  if (kind === 'none') { margins = Combat.marginsUndefended(a, t, o, null); }
  else {
    // emulate: defenseNumbers is internal; use defenseOdds and marginDist via a fake 'n'
    pdef = Combat.defenseOdds(t, kind, o.motion, a, o, 0, null);
  }
  const ms = kind==='none'? margins : null;
  const h = Combat.computeHit(a, t, o, ms ? { margins: ms } : {});
  return { pdef: +pdef.toFixed(2), dmg: o.damage.join('/'), sev: h.sev.toFixed(2), sevP: h.sevP.map(x=>x.toFixed(2)).join(' '), vital: h.vitalP.toFixed(2), down: h.downP.toFixed(2), through: h.throughP==null?'-':h.throughP.toFixed(2), wind: h.winding.toFixed(1), ticks: o.ticks };
}
module.exports = { L, C, Combat, Enemies, CONFIG, mk, mon, opts, summary };
if (require.main === module) {
  const targets = {
    bare: mk('duelist',{level:1}), padded: mk('militia',{level:1}), mail: mk('sellsword',{level:1}), plate: mk('knight',{level:1}), plate10: mk('knight',{level:10}),
  };
  const atk = { duelist: mk('duelist',{level:1}), sellsword: mk('sellsword',{level:1}), knight10: mk('knight',{level:10}), heavy: mk('heavy',{level:5}), brute: mk('brute',{level:5}), giant: mon('hillGiant') };
  for (const [an, a] of Object.entries(atk)) for (const o of opts(a)) {
    if (o.unarmed && an!=='giant') continue;
    for (const [tn, t] of Object.entries(targets)) {
      const s = summary(a, t, o, 'none');
      console.log(an.padEnd(9), (o.label||o.motion).slice(0,24).padEnd(24), 'vs', tn.padEnd(7), JSON.stringify(s));
    }
  }
}
