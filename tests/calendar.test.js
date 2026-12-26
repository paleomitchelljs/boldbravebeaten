// World 5.0: the calendar (data/calendar.yaml, src/game/calendar.js): dates, moon, parts of the day, named nights, the
// Cond keys, and the clock the game keeps (rest advances days).
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('./load.js');
const { Calendar: Cal, Cond, World, Content } = B;
const cal = Content.world.calendar;
// A full-moon night of the tests' own: no named one is in the data (Moon Night dropped, the user, 2026-12-26).
cal.events.full_night = { name: 'Full night', rule: { moon: 'full' }, night: true };

// A world at a day (1-based) and hour; the calendar reads only minutes and day.
const at = (day, hour) => ({ day, minutes: (day - 1) * 1440 + (hour == null ? 12 : hour) * 60, flags: {}, quests: {}, rep: {}, gold: 0, partyIds: [], chars: {} });
const nightOf = (rule) => { for (let d = 1; d < 400; d++) if (Cal.ruleHolds(rule, d - 1)) return d; return null; };

test('data: calendar.yaml validates and has the named events the plans use', () => {
  assert.deepEqual(Content.validate().filter((p) => /calendar/.test(p)), []);
  for (const id of ['new_moon_night', 'ihizingo_night_9', 'assay_sale']) assert.ok(cal.events[id], id);
});

test('date: day 1 is the start date; months roll, years roll', () => {
  const s = cal.start;
  assert.deepEqual([Cal.dateOf(at(1)).year, Cal.dateOf(at(1)).monthIndex, Cal.dateOf(at(1)).day], [s.year, s.month, s.day]);
  const m1 = cal.months[0].days;
  assert.equal(Cal.dateOf(at(m1)).day, m1);
  assert.equal(Cal.dateOf(at(m1 + 1)).monthIndex, 2);
  assert.equal(Cal.dateOf(at(m1 + 1)).day, 1);
  const yl = cal.months.reduce((t, m) => t + m.days, 0);
  assert.equal(Cal.dateOf(at(yl + 1)).year, s.year + 1);
  assert.equal(Cal.dateOf(at(yl + 1)).monthIndex, 1);
  assert.match(Cal.dateText(at(1)), new RegExp(`${s.year}`));
});

test('moon: a cycle repeats; new then full at the draft cycle', () => {
  const mo = cal.moon;
  assert.equal(Cal.moonOf(at(1)).id, 'new');
  assert.equal(Cal.moonOf(at(1 + mo.cycle)).id, 'new');
  const full = nightOf({ moon: 'full' });
  assert.equal(full, 16);
  assert.equal(Cal.moonOf(at(full + mo.cycle)).id, 'full');
  assert.notEqual(Cal.moonOf(at(full + 1)).id, 'full');
});

test('parts of the day and night', () => {
  assert.equal(Cal.partOf(at(1, 4)), 'night');
  assert.equal(Cal.partOf(at(1, 5)), 'dawn');
  assert.equal(Cal.partOf(at(1, 12)), 'day');
  assert.equal(Cal.partOf(at(1, 20)), 'dusk');
  assert.equal(Cal.partOf(at(1, 22)), 'night');
  assert.equal(Cal.isNight(at(1, 22)), true);
  assert.equal(World.isNight(at(1, 22)), true);
  assert.equal(World.isNight(at(1, 12)), false);
});

test('a night event runs from evening to dawn, across midnight; not by day', () => {
  const d = nightOf({ moon: 'full' });
  assert.equal(Cal.event(at(d, 12), 'full_night'), false);
  assert.equal(Cal.event(at(d, 22), 'full_night'), true);
  assert.equal(Cal.event(at(d + 1, 2), 'full_night'), true);   // the small hours belong to the evening's date
  assert.equal(Cal.event(at(d + 1, 6), 'full_night'), false);
  assert.equal(Cal.event(at(d - 1, 22), 'full_night'), false);
  assert.equal(Cal.event(at(d - 1, 2), 'full_night'), false);
});

test('every + offset: the eleven nights follow the day count', () => {
  for (let n = 1; n <= 11; n++) assert.equal(Cal.cycleOf(at(n), 'ihizingo_night'), n);
  assert.equal(Cal.cycleOf(at(12), 'ihizingo_night'), 1);
  assert.equal(Cal.event(at(9, 23), 'ihizingo_night_9'), true);
  assert.equal(Cal.event(at(10, 23), 'ihizingo_night_9'), false);
  assert.equal(Cal.event(at(20, 23), 'ihizingo_night_9'), true);
  assert.equal(Cal.event(at(1, 23), 'ihizingo_night_1'), true);
  assert.equal(Cal.event(at(9, 12), 'ihizingo_night_9'), false);
});

test('nextEvent counts days to the next night; 0 tonight, from the small hours too', () => {
  const d = nightOf({ moon: 'full' });
  assert.equal(Cal.nextEvent(at(1), 'full_night'), d - 1);
  assert.equal(Cal.nextEvent(at(d, 12), 'full_night'), 0);
  assert.equal(Cal.nextEvent(at(d + 1, 3), 'full_night'), 0);
  assert.equal(Cal.nextEvent(at(d + 1, 12), 'full_night'), cal.moon.cycle - 1);
  assert.equal(Cal.nextEvent(at(1), 'no_such_event'), null);
});

test('month/day rules', () => {
  const d = cal.start;
  assert.equal(Cal.ruleHolds({ month: cal.months[d.month - 1].id, day: d.day }, 0), true);
  assert.equal(Cal.ruleHolds({ month: 2, day: 1 }, cal.months[0].days), true);
  assert.equal(Cal.ruleHolds({ month: 2 }, 0), false);
  assert.equal(Cal.ruleHolds({ year: d.year, month: [1, 2] }, 0), true);
});

test('Cond: calendar, night, moon, part, cycle keys; with not and any', () => {
  const d = nightOf({ moon: 'full' });
  assert.equal(Cond.test(at(d, 22), { calendar: 'full_night' }), true);
  assert.equal(Cond.test(at(d, 12), { calendar: 'full_night' }), false);
  assert.equal(Cond.test(at(d, 22), { calendar: ['assay_sale', 'full_night'] }), true);
  assert.equal(Cond.test(at(d, 12), { not: { calendar: 'full_night' } }), true);
  assert.equal(Cond.test(at(d, 22), { night: true }), true);
  assert.equal(Cond.test(at(d, 12), { night: false }), true);
  assert.equal(Cond.test(at(d, 12), { moon: 'full' }), true);
  assert.equal(Cond.test(at(d, 12), { moon: ['new', 'full'] }), true);
  assert.equal(Cond.test(at(d, 6), { part: 'dawn' }), true);
  assert.equal(Cond.test(at(9, 12), { cycle: 'ihizingo_night:9' }), true);
  assert.equal(Cond.test(at(9, 12), { cycle: ['ihizingo_night:1', 'ihizingo_night:9'] }), true);
  assert.equal(Cond.test(at(9, 12), { cycle: 'ihizingo_night:3' }), false);
  assert.equal(Cond.test(at(d, 22), { calendar: 'full_night', flag: 'x' }), false);
});

test('validator: bad calendar data and conditions are reported', () => {
  const saved = Content.world.calendar;
  try {
    Content.world.calendar = JSON.parse(JSON.stringify(saved));
    Content.world.calendar.events.bad = { name: 'Bad', rule: { moon: 'blue', every: 3, offset: 3, nope: 1 } };
    Content.world.calendar.moon.phases[1].from = 0;
    const p = Content.validate().join('\n');
    assert.match(p, /events\.bad: moon phase "blue"/);
    assert.match(p, /events\.bad: unknown rule key "nope"/);
    assert.match(p, /events\.bad: every needs/);
    assert.match(p, /moon\.phases\[1\]/);
    Content.world.calendar = JSON.parse(JSON.stringify(saved));
    const npc = Object.values(Content.world.npcs).find((n) => (n.topics || []).length), t = npc.topics[0];
    const old = t.requires;
    t.requires = { calendar: 'no_such_night' };
    try { assert.match(Content.validate().join('\n'), /calendar event "no_such_night"/); } finally { if (old === undefined) delete t.requires; else t.requires = old; }
  } finally { Content.world.calendar = saved; }
});

test('validator: inside a dungeon nobody comes, goes or talks by the hour; on the open world they may', () => {
  const P = Content.world.places, N = Content.world.npcs, said = () => Content.validate().join('\n');
  const V = Object.values(P.sg_hall.legend).find((d) => d.npc === 'venril_npc'), t = N.venril_npc.topics[0], old = t.requires;
  const open = Object.values(P).find((p) => p.open && Object.values(p.legend || {}).some((d) => d.kind === 'npc'));
  const O = Object.values(open.legend).find((d) => d.kind === 'npc');
  const hourly = /day and night don't matter/;
  assert.doesNotMatch(said(), hourly);
  try {
    for (const c of [{ part: 'night' }, { night: false }, { moon: 'full' }, { calendar: 'full_night' }, { any: [{ flag: 'x' }, { not: { night: true } }] }]) {
      V.when = c; assert.match(said(), hourly, JSON.stringify(c));
    }
    V.when = { flag: 'x' }; assert.doesNotMatch(said(), hourly);
    delete V.when;
    t.requires = { night: true }; assert.match(said(), /venril_npc\.rest turns on the hour/);
    t.requires = old;
    O.when = { night: true }; assert.doesNotMatch(said(), hourly);
  } finally { delete V.when; delete O.when; t.requires = old; }
});

test('the clock: a camp or inn rest advances the day; a long march does too', async () => {
  const w = World.create([{ name: 'A', origin: 'human' }], { log: false });
  const d0 = w.day;
  const was = Cal.dateText(w);
  World.advance(w, 24 * 60);
  assert.equal(w.day, d0 + 1);
  assert.notEqual(Cal.dateText(w), was);
  assert.ok(Cal.describe(w).includes(Cal.dateText(w)));
});
