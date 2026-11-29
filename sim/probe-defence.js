const { C, Combat, mk, mon, opts } = require('./probe-blows.js');
const L = require('./lib.js');
const ppl = { duelist1: mk('duelist',{level:1}), duelist10: mk('duelist',{level:10}), sell1: mk('sellsword',{level:1}), knight1: mk('knight',{level:1}), knight10: mk('knight',{level:10}), heavy5: mk('heavy',{level:5}), giant: mon('hillGiant'), goblin: mon('goblin'), orc: mon('orcLegionnaire') };
for (const [n,c] of Object.entries(ppl)) {
  const regen = C.regenOf ? C.regenOf(c) : null;
  console.log(n, 'maxSt', C.maxStamina(c), 'regen?', typeof C.regen==='function'?C.regen(c):'', 'opts', opts(c).map(o=>`${o.label}:${o.ticks}t/${o.stamina}st`).join(', '));
}
const pairs = [['duelist1','sell1'],['sell1','duelist1'],['sell1','knight1'],['knight1','sell1'],['duelist10','duelist1'],['duelist1','duelist10'],['knight10','knight1'],['giant','knight10'],['giant','duelist10'],['heavy5','knight1']];
for (const [an,tn] of pairs) { const a=ppl[an], t=ppl[tn];
  for (const o of opts(a).filter(o=>!o.unarmed)) {
    const row = ['block','parry','dodge'].map(k => { try { return k+':'+Combat.defenseOdds(t,k,o.motion,a,o,0,null).toFixed(2);} catch(e){return k+':x';} }).join(' ');
    console.log(an,'->',tn, o.label.padEnd(22), row);
  }
}
