/* Pieces shared by the game screens: the top bar, the party strip, roll text. */
(function (G) {
  'use strict';
  const UI = G.UI;
  const { h, bar } = UI;
  const C = G.Character;
  const World = G.World;

  function checkText(r) {
    const skill = (G.Skills.defs()[r.skill] || {}).name || r.skill;
    return `${r.name} · ${skill}: d10 ${r.roll} ${r.mod >= 0 ? '+' : '−'} ${Math.abs(r.mod)}${r.bonus ? (r.bonus > 0 ? ' + ' : ' − ') + Math.abs(r.bonus) : ''} = ${r.total} vs ${r.tn}: ${r.ok ? 'success' : 'failure'}${r.fumble ? ' (fumble)' : r.crit ? ' (a clean 10)' : ''}`;
  }

  // A region's own word beside its shown name (assets/world/w1-layout.yaml `slots`): the native and its short form, or,
  // where the native is the name, what it means. `sub` for a line, `title` for a hover.
  function placeWords(p) {
    if (!p || (!p.native && !p.means)) return { sub: '', title: '' };
    const own = p.native && p.native !== p.name;
    const sub = own ? p.native + (p.short ? ` (${p.short})` : '') : p.means ? `"${p.means}"` : '';
    const title = [p.native ? `${p.people ? p.people[0].toUpperCase() + p.people.slice(1) + ': ' : ''}${p.native}` : null,
      p.short ? `short ${p.short}` : null, p.means ? `literally "${p.means}"` : null].filter(Boolean).join(', ');
    return { sub, title };
  }

  // The slim bar over every game screen: where and when, gold, and icon buttons for the pop-ups.
  function topBar(game, opts) {
    opts = opts || {};
    const w = game.world;
    const p = G.Content.world.places[w.place];
    const ib = UI.ibtn;
    return h('header', { class: 'gamebar' },
      h('div', { class: 'gamebar-title' },
        h('h2', { title: opts.title ? null : placeWords(p).title || null }, opts.title || (p && p.name) || ''),
        !opts.title && placeWords(p).sub ? h('span', { class: 'label', title: placeWords(p).title }, placeWords(p).sub) : null,
        h('span', { class: 'label', title: G.Calendar.describe(w) }, `${G.World.clockText(w)} · ${G.Calendar.dateText(w)}`),
        // The lead hero's square (the user, 2026-12-07: for screenshots in testing): place id and x,y as the map's rows
        // count them, so a shot names the exact square.
        w.explore && w.place ? h('span', { class: 'label tilecode num', title: 'Where the lead stands: place, x, y' }, `${w.place} ${w.explore.x},${w.explore.y}`) : null),
      h('div', { class: 'row gamebar-actions' },
        opts.extra || null,
        opts.mapToggle ? ib('layers', UI.cleanMap ? 'Show the map\'s overlays (V)' : 'Hide the map\'s overlays: portraits, buttons, bars (V)', () => toggleCleanMap(game), { on: UI.cleanMap }) : null,
        h('span', { class: 'gold num', title: 'Gold' }, UI.icon('coin', 14), ` ${w.gold}`),
        ib('pack', 'Pack: gear, goods and supplies', () => game.openOverlay('pack')),
        ib('book', 'Journal: quests, what you know, the log', () => game.openOverlay('journal')),
        ib('banner', 'Standing with the factions', () => game.openOverlay('factions')),
        ib('menu', 'Menu: save, export, options', () => game.openOverlay('menu'))));
  }

  // The map's overlays (the party dock, the buttons, bars and icons over figures) hide and come back with one button;
  // the choice is kept in this browser.
  try { UI.cleanMap = localStorage.getItem('bbb.cleanMap') === '1'; } catch (e) { UI.cleanMap = false; }
  function toggleCleanMap(game) {
    UI.cleanMap = !UI.cleanMap;
    try { localStorage.setItem('bbb.cleanMap', UI.cleanMap ? '1' : '0'); } catch (e) { /* private window */ }
    game.render();
  }

  function partyStrip(game, opts) {
    opts = opts || {};
    const w = game.world;
    return h('div', { class: 'party-strip' }, World.party(w).map((c) => {
      const max = C.maxStamina(c);
      const down = c.status.dead || c.status.unconscious;
      return h('button', { class: `member ${down ? 'down' : ''} ${opts.pick === c.id ? 'selected' : ''}`, onclick: () => (opts.onPick ? opts.onPick(c) : game.openOverlay('sheet', { id: c.id })), title: `${c.name}: open sheet` },
        UI.Art.portrait(c, 48),
        h('span', { class: 'stack tight grow' },
          h('b', { class: 'nm' }, c.name),
          h('span', { class: 'small muted num' }, `L${c.level} · ${c.stamina}/${max}${C.woundLoad(c) ? ` · wounds ${C.woundLoad(c)}/${C.boxes(c)}` : ''}`),
          bar(c.stamina, max),
          UI.Cards.statusChips(c).length ? h('span', { class: 'row chips', style: { gap: '3px' } }, UI.Cards.statusChips(c)) : null));
    }));
  }

  function logPanel(game, n) {
    const lines = game.world.log.slice(-(n || 6));
    return h('div', { class: 'gamelog', role: 'log', 'aria-live': 'polite' }, lines.map((l) => h('p', { class: `l ${l.cls}` }, l.text)));
  }

  // An item on one line: its name and the first two parts of its stat line; the whole line on hover.
  function itemLine(item, who) {
    const full = G.Equip.describe(item);
    const tag = full.split(' · ').filter(Boolean).slice(0, 2).join(' · ');
    return h('span', { class: 'item-line', title: (who ? who + ' · ' : '') + full }, UI.itemIcon(item), h('b', null, G.Items.itemName(item)), h('span', { class: 'small muted' }, (who ? who + ' · ' : '') + tag));
  }
  // Goods: the name, their kind, the description on hover.
  const goodLine = (name, g) => h('span', { class: 'item-line', title: g.blurb }, UI.itemIcon(g.id || g) || UI.itemIcon(name), h('b', null, name));

  // Identical loot lines as one, with a count: "Warhammer ×2". A line that starts with a number ("5 gold") is summed.
  function tally(lines) {
    const out = [], at = {};
    for (const l of lines) {
      const m = /^(\d+) (.+)$/.exec(l);
      const key = m ? '#' + m[2] : l;
      if (key in at) { out[at[key]].n += m ? +m[1] : 1; continue; }
      at[key] = out.length; out.push({ text: m ? m[2] : l, n: m ? +m[1] : 1, sum: !!m });
    }
    return out.map((e) => e.sum ? `${e.n} ${e.text}` : e.n > 1 ? `${e.text} ×${e.n}` : e.text);
  }

  // ---- Taps on a phone (the user, 2026-12-26: quick taps on the pad zoomed the page) ----------------------------------
  // A pad's tap is taken when the finger lifts, so the browser never sees the two quick taps it zooms on. A finger slid
  // off the button before lifting is no tap.
  function padTap(e) {
    e.preventDefault();
    const t = e.changedTouches && e.changedTouches[0], b = e.target.closest && e.target.closest('button');
    if (!b || b.disabled) return;
    const under = t && document.elementFromPoint ? document.elementFromPoint(t.clientX, t.clientY) : b;
    const at = under && under.closest && under.closest('button');
    // A step may have redrawn the pad under the finger: the same button, drawn again, is the one tapped.
    if (at && at.getAttribute('aria-label') === b.getAttribute('aria-label')) at.click();
  }
  // Two thumbs on the map are no pinch either, while walking or fighting (Safari's gesture event; css `touch-action` does
  // the rest). A page already zoomed may still be pinched back; so may any menu.
  if (typeof document !== 'undefined' && document.addEventListener && !UI._noPinch) {
    UI._noPinch = true;
    document.addEventListener('gesturestart', (e) => {
      const g = UI.Game, v = typeof window !== 'undefined' && window.visualViewport;
      if (g && !g.overlay && (g.screen === 'explore' || g.screen === 'battle') && !(v && v.scale > 1.01)) e.preventDefault();
    }, { passive: false });
  }

  UI.Bits = { padTap, checkText, placeWords, topBar, partyStrip, logPanel, itemLine, goodLine, tally, toggleCleanMap };
})(globalThis.BBB);
