/*
 * The calendar (data/calendar.yaml, docs/world/CALENDAR.md): dates, moon, parts of the day, named days and nights, read
 * off the clock the world already keeps (world.minutes, world.day). No state of its own. Pure; no DOM.
 */
(function (G) {
  'use strict';

  const cal = () => (G.Content && G.Content.world && G.Content.world.calendar) || null;
  const mod = (a, n) => ((a % n) + n) % n;
  const hourOf = (world) => Math.floor(mod(world.minutes, 1440) / 60);
  const daysInYear = (c) => c.months.reduce((t, m) => t + m.days, 0);

  // Absolute day number of the start date (the calendar's day 0 is world day 1).
  function startIndex(c) {
    const s = c.start || { year: 1, month: 1, day: 1 };
    let n = (s.year || 0) * daysInYear(c);
    for (let i = 0; i < (s.month || 1) - 1; i++) n += c.months[i].days;
    return n + (s.day || 1) - 1;
  }
  const dayIndex = (world) => world.day - 1;

  // The date of a day index (0 = world day 1).
  function dateOfIndex(i) {
    const c = cal();
    let n = startIndex(c) + i;
    const yl = daysInYear(c);
    const year = Math.floor(n / yl);
    n -= year * yl;
    let mi = 0;
    while (n >= c.months[mi].days) { n -= c.months[mi].days; mi++; }
    const m = c.months[mi];
    return { year, month: m.id, monthIndex: mi + 1, monthName: m.name, day: n + 1, era: c.era };
  }

  function moonOfIndex(i) {
    const c = cal(), mo = c.moon;
    const d = mod(startIndex(c) + i + (mo.offset || 0), mo.cycle);
    let ph = mo.phases[0];
    for (const p of mo.phases) if (p.from <= d) ph = p;
    return { id: ph.id, name: ph.name || ph.id, cycleDay: d };
  }

  function partOf(world) {
    const ps = cal().parts, h = hourOf(world);
    let p = ps[ps.length - 1];
    for (const x of ps) if (x.from <= h) p = x;
    return p.id;
  }
  const isNight = (world) => partOf(world) === 'night';
  // The open world's light now: [r, g, b, strength, lr, lg, lb, lift], the part's `tint` and `lift` eased from the part
  // before over its first hour.
  function tint(world) {
    const ps = cal().parts || [], m = mod(world.minutes, 1440);
    if (!ps.length || !ps.some((p) => p.tint)) return null;
    let i = ps.length - 1;
    ps.forEach((p, j) => { if (p.from * 60 <= m) i = j; });
    const at = (p) => (p.tint || [255, 255, 255, 0]).concat(p.lift || [0, 0, 0, 0]);
    const cur = at(ps[i]), prev = at(ps[(i + ps.length - 1) % ps.length]);
    const k = Math.min(1, mod(m - ps[i].from * 60, 1440) / 60);
    return cur.map((v, j) => prev[j] + (v - prev[j]) * k);
  }
  // The night runs past midnight: its date is the evening's.
  const nightIndex = (world) => (hourOf(world) < cal().parts[0].from ? dayIndex(world) - 1 : dayIndex(world));

  const dateOf = (world) => dateOfIndex(dayIndex(world));
  const moonOf = (world) => moonOfIndex(dayIndex(world));
  const cycleOf = (world, id) => mod(dayIndex(world), cal().cycles[id]) + 1;

  const list = (v) => (Array.isArray(v) ? v : [v]);
  function ruleHolds(rule, i) {
    const d = dateOfIndex(i);
    for (const [k, v] of Object.entries(rule)) {
      switch (k) {
        case 'every': if (mod(i, v) !== (rule.offset || 0)) return false; break;
        case 'offset': break;
        case 'moon': if (!list(v).includes(moonOfIndex(i).id)) return false; break;
        case 'month': if (!list(v).some((m) => m === d.month || m === d.monthIndex)) return false; break;
        case 'day': if (!list(v).includes(d.day)) return false; break;
        case 'year': if (d.year !== v) return false; break;
        default: return false;
      }
    }
    return true;
  }

  // Is it that day (a night event: that night) now?
  function event(world, id) {
    const e = cal() && cal().events[id];
    if (!e) return false;
    if (e.night) return isNight(world) && ruleHolds(e.rule, nightIndex(world));
    return ruleHolds(e.rule, dayIndex(world));
  }
  // Days until the event next falls (0 = today, or tonight), null if none within three years.
  function nextEvent(world, id) {
    const e = cal() && cal().events[id];
    if (!e) return null;
    const from = e.night ? nightIndex(world) : dayIndex(world);
    for (let n = 0; n < 3 * daysInYear(cal()); n++) if (ruleHolds(e.rule, from + n)) return Math.max(0, from + n - dayIndex(world));
    return null;
  }
  const eventsNow = (world) => Object.keys(cal().events).filter((id) => event(world, id));

  const dateText = (world) => { const d = dateOf(world); return `${d.day} ${d.monthName}, ${d.year}`; };
  function describe(world) {
    const ev = eventsNow(world).map((id) => cal().events[id].name);
    return `${dateText(world)}, ${moonOf(world).name}${ev.length ? ' (' + ev.join(', ') + ')' : ''}`;
  }

  // The `calendar`, `night`, `moon`, `part`, `cycle` condition keys (game/conditions.js).
  function test(world, key, v) {
    if (!cal()) return true;
    switch (key) {
      case 'calendar': return list(v).some((id) => event(world, id));
      case 'night': return isNight(world) === !!v;
      case 'moon': return list(v).includes(moonOf(world).id);
      case 'part': return list(v).includes(partOf(world));
      case 'cycle': return list(v).some((s) => { const [id, n] = String(s).split(':'); return cycleOf(world, id) === Number(n); });
      default: return true;
    }
  }

  G.Calendar = { dateOf, dateOfIndex, moonOf, partOf, isNight, tint, cycleOf, event, nextEvent, eventsNow, dateText, describe, test, ruleHolds };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
