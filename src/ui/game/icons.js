/*
 * Icons: small pixel bitmaps drawn as inline SVG in the current text colour, so every button can be an icon
 * with a tooltip. '#' is ink, '+' is ink at half strength. UI.icon(name, px) returns an <svg>.
 */
(function (G) {
  'use strict';
  const UI = G.UI;
  const NS = 'http://www.w3.org/2000/svg';

  const BITS = {
    hand: ['....#.#.#...', '....#.#.#.#.', '....#.#.#.#.', '.##.#######.', '.###########', '..##########', '...#########', '....########', '.....#######', '......#####.', '......####..', '......####..'],
    search: ['..#####.....', '.#+++++#....', '#+++++++#...', '#+++++++#...', '#+++++++#...', '.#+++++#....', '..#####.#...', '........##..', '.........##.', '..........##', '...........#', '............'],
    eye: ['............', '............', '...######...', '..#......#..', '.#...##...#.', '#...####...#', '#...####...#', '.#...##...#.', '..#......#..', '...######...', '............', '............'],
    tent: ['.....##.....', '....####....', '....####....', '...######...', '...######...', '..###..###..', '..###..###..', '.####..####.', '.####..####.', '############', '............', '............'],
    pack: ['....####....', '...#....#...', '...######...', '..########..', '.##########.', '.##########.', '.###.##.###.', '.###.##.###.', '.##########.', '.##########.', '..########..', '............'],
    book: ['.#########..', '##+++++++##.', '#+#######+#.', '#+#+++++#+#.', '#+#######+#.', '#+#+++++#+#.', '#+#######+#.', '#+++++++++#.', '###########.', '............'],
    banner: ['############', '#++++++++++#', '#++++++++++#', '#++++++++++#', '#++++##++++#', '#+++####+++#', '#++++++++++#', '.#++++++++#.', '..#++++++#..', '...#++++#...', '....#++#....', '.....##.....'],
    menu: ['............', '............', '############', '............', '............', '############', '............', '............', '############', '............'],
    info: ['...######...', '..#++++++#..', '.#++++#++++#', '.#++++++++#.', '.#+++##+++#.', '.#+++##+++#.', '.#+++##+++#.', '.#+++##+++#.', '..#++++++#..', '...######...'],
    shield: ['############', '#++++++++++#', '#++++++++++#', '#++++++++++#', '#++++++++++#', '.#++++++++#.', '.#++++++++#.', '..#++++++#..', '...#++++#...', '....#++#....', '.....##.....'],
    sword: ['..........##', '.........###', '........###.', '.......###..', '......###...', '.#...###....', '.##.###.....', '..####......', '...###......', '..###.##....', '.###...#....', '##..........'],
    star: ['.....##.....', '.....##.....', '....####....', '############', '.##########.', '..########..', '...######...', '..###..###..', '.###....###.', '.##......##.'],
    boot: ['............', '.....#......', '.....##.....', '..#######...', '..########..', '..#######...', '.....##.....', '.....#......'],
    dots: ['............', '............', '............', '.##..##..##.', '.##..##..##.', '............', '............', '............'],
    hourglass: ['############', '.##########.', '..########..', '...######...', '....####....', '.....##.....', '.....##.....', '....####....', '...######...', '..########..', '.##########.', '############'],
    flee: ['..#.........', '.##.........', '###########.', '.##.........', '..#.........', '............'],
    scroll: ['.##########.', '#..........#', '.#.######.#.', '..#......#..', '..#.####.#..', '..#......#..', '.#.######.#.', '#..........#', '.##########.'],
    play: ['.#..........', '.###........', '.#####......', '.#######....', '.#########..', '.#######....', '.#####......', '.###........', '.#..........'],
    close: ['#..........#', '##........##', '.##......##.', '..##....##..', '...##..##...', '....####....', '....####....', '...##..##...', '..##....##..', '.##......##.', '##........##', '#..........#'],
    plus: ['....##....', '....##....', '....##....', '##########', '##########', '....##....', '....##....', '....##....'],
    minus: ['..........', '..........', '..........', '##########', '##########', '..........', '..........', '..........'],
    check: ['..........#.', '.........##.', '........##..', '#......##...', '##....##....', '.##..##.....', '..####......', '...##.......'],
    skull: ['..########..', '.##########.', '##########..', '#..##..##..#', '#..##..##..#', '.##########.', '..###..###..', '...######...', '...#.##.#...', '...######...'],
    heart: ['.###..###.', '#####.####', '##########', '##########', '.########.', '..######..', '...####...', '....##....'],
    coin: ['...####...', '..#++++#..', '.#++##++#.', '.#+#++#+#.', '.#+#++#+#.', '.#++##++#.', '..#++++#..', '...####...'],
    door: ['..######..', '.#++++++#.', '.#++++++#.', '.#++++++#.', '.#++++#+#.', '.#++++++#.', '.#++++++#.', '.#++++++#.', '##########'],
    up: ['....##....', '...####...', '..######..', '.########.', '....##....', '....##....'],
    layers: ['.....##.....', '...######...', '.##########.', '############', '.##########.', '...######...', '.##..##..##.', '####....####', '.##########.', '...######...', '.....##.....'],
    log: ['##########', '..........', '##########', '..........', '######....', '..........', '##########'],
    // Spell shape marks (5 x 5; data/icons.yaml shapes): a spell's corner badge.
    sh_bolt: ['..#..', '...#.', '#####', '...#.', '..#..'],
    sh_bane: ['#...#', '.#.#.', '..#..', '.....', '.....'],
    sh_boon: ['.....', '.....', '..#..', '.#.#.', '#...#'],
    sh_mind: ['.###.', '#...#', '#.#.#', '#..#.', '.##..'],
    sh_ward: ['#####', '#...#', '#...#', '.#.#.', '..#..'],
    sh_summon: ['.###.', '#...#', '#...#', '#...#', '.###.'],
    sh_ground: ['.....', '.....', '#.#.#', '.#.#.', '#####'],
    sh_wall: ['#####', '..#..', '#####', '#...#', '#####'],
    sh_area: ['#.#.#', '.###.', '##.##', '.###.', '#.#.#'],
    sh_rune: ['##...', '#.#..', '##...', '#.#..', '#..#.'],
    sh_see: ['.....', '.###.', '#.#.#', '.###.', '.....'],
    sh_restore: ['..#..', '..#..', '#####', '..#..', '..#..'],
    sh_dispel: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
    sh_terrain: ['.....', '.#...', '#.#.#', '...#.', '.....'],
    sh_drain: ['..#..', '..#..', '#.#.#', '.###.', '..#..'],
    sh_give: ['..#..', '.###.', '#.#.#', '..#..', '..#..'],
    sh_raise: ['..#..', '.###.', '..#..', '..#..', '#####'],
    sh_revive: ['.#.#.', '#####', '#####', '.###.', '..#..'],
    sh_banish: ['..###', '...##', '..#.#', '.#...', '#....'],
    sh_blink: ['##...', '.....', '..##.', '.....', '...##'],
    sh_channel: ['.###.', '..#..', '..#..', '..#..', '.###.'],
    // Action bar symbols (docs/melee/ACTION-BAR.md; which ref takes which: data/icons.yaml actions), spell elements.
    ab_thrust: ['.........###','........####','.......####.','......###...','.....###....','....###.....','...###......','..###.......','.###........','###.........','##..........','#...........'],
    ab_swing: ['..######....','.#......##..','#.........#.','..........#.','...........#','...........#','..........##','.........###','........####','.....+......','...+........','.+..........'],
    ab_power: ['.#######....','##.....###..','#.......###.','.........##.','..........##','..........##','.........###','........####','.......#####','.+.+..++....','..+.+.......','............'],
    ab_twohand: ['..####..####','.#....##....','#....#......','....#.......','...#........','...#....##..','...#...#..#.','....#.#....#','.....#.....#','....#.#...#.','...#...###..','............'],
    ab_shoot: ['.##.........','#..#........','#...#.......','#....#......','#.....#.....','#############','#.....#....#','#....#......','#...#.......','#..#........','.##.........','............'],
    ab_punch: ['............','...######...','..#++#++#+#.','..#++#++#+#.','..#########.','..#+++++++#.','..#+++++++#.','..##+++++#..','...#######..','....#+++#...','....#####...','............'],
    ab_kick: ['..........+.','....##...+..','....##..+...','.....#......','.....##.....','......##....','.......#....','.......##...','.###...###..','###########.','###########.','............'],
    ab_shove: ['............','............','..#.....#...','.##.....##..','########.##.','#########.##','########.##.','.##.....##..','..#.....#...','............','............','............'],
    ab_trip: ['......##....','......##....','.......#....','......###...','.....#.#....','.......#....','......#.#...','.....#...#..','....#.....#.','..+#########','..+.........','............'],
    ab_grapple: ['............','.##......##.','#..#....#..#','#...#..#...#','.#..####..#.','..##.##.##..','....####....','...######...','..##....##..','.#........#.','............','............'],
    ab_disarm: ['#..........#','.#........#.','..#..##..#..','...##..##...','...#....#...','..#......#..','.#........#.','#..........#','.....#......','....###.....','.....#......','............'],
    ab_bash: ['#########...','#+++++++#..#','#+++++++#.#.','#+++++++##..','#+++++++#...','.#+++++#.##.','.#+++++#....','..#+++#..#..','...#+#....#.','....#.......','............','............'],
    ab_breakfree: ['.###....###.','#...#..#...#','#...#..#...#','.###....###.','............','...#....#...','..#......#..','.#........#.','............','............','............','............'],
    ab_bait: ['............','.##########.','#++++++++++#','#+#++++++#+#','#+##++++##+#','#++++++++++#','#++++++++++#','.#++####++#.','..#++++++#..','...######...','............','............'],
    ab_read: ['............','............','...######...','..#......#..','.#...##...#.','#...####...#','#...####...#','.#...##...#.','..#......#..','...######...','............','............'],
    ab_demoralize: ['..########..','.##########.','############','#..##..##..#','#..##..##..#','.##########.','..###..###..','...######...','...#.##.#...','...######...','............','............'],
    ab_weakness: ['.....##.....','...######...','..#..##..#..','.#...##...#.','.#..####..#.','#####..#####','#####..#####','.#..####..#.','.#...##...#.','..#..##..#..','...######...','.....##.....'],
    ab_feign: ['............','............','............','............','............','.##.........','####........','#############','.###########','............','.+.+.+.+.+..','............'],
    ab_vanish: ['....####....','...#++++#...','...#++++#...','....####....','..+######+..','.+..####..+.','....+##+....','....#..#....','...+....+...','...#....#...','..+......+..','............'],
    ab_rally: ['#...........','#######.....','#+++++##....','#++++++#####','#++++++++++#','#++++++++++#','#######++++#','#.....######','#...........','#...........','#...........','###.........'],
    ab_command: ['............','............','.......#....','.......##...','###########.','############','###########.','.......##...','.......#....','............','............','............'],
    ab_rouse: ['.....##.....','....####....','...######...','..########..','.....##.....','.....##.....','.....##.....','..#..##..#..','.#...##...#.','#....##....#','............','............'],
    ab_move: ['............','.....#......','.....##.....','..#######...','..########..','..#######...','.....##.....','.....#......','............','............','............','............'],
    ab_boot: ['....####....','....#++#....','....#++#....','....#++#....','....#++#....','....#++#....','....#++####.','...#+++++++#','..#++++++++#','..##########','............','............'],
    ab_stand: ['.....##.....','.....##.....','....####....','...#.##.#...','.....##.....','.....##.....','....#..#....','...#....#...','.....##.....','....####....','...######...','............'],
    ab_draw: ['.........#..','........###.','.......###..','......###...','.....###....','..#.###.....','..####......','...##.......','..#.##......','.#..........','#...........','............'],
    ab_readymain: ['......#.....','.....###....','.....###....','.....###....','.....###....','.....###....','.....###....','...#######..','......#.....','......#.....','.....###....','............'],
    ab_pickup: ['....#.#.#...','....#.#.#.#.','.##.#######.','.###########','..##########','...#########','............','.....#......','.....#......','...#####....','....###.....','.....#......'],
    ab_drop: ['.....#......','....###.....','...#####....','.....#......','.....#......','............','....#.#.#...','....#.#.#.#.','.##.#######.','.###########','..##########','...#########'],
    ab_drink: ['....####....','.....##.....','.....##.....','....#..#....','...#....#...','..#......#..','..#++++++#..','..#++++++#..','..#++++++#..','...######...','............','............'],
    ab_bandage: ['....####....','....#++#....','....#++#....','#####++#####','#++++++++++#','#++++++++++#','#####++#####','....#++#....','....#++#....','....####....','............','............'],
    ab_cauterize: ['.....#......','....##......','....###.....','...####.#...','...#####....','..######.#..','..##+++###..','..#+++++##..','..#++++++#..','...######...','............','............'],
    ab_wait: ['############','.##########.','..########..','...######...','....####....','.....##.....','.....##.....','....#..#....','...#....#...','..#......#..','.#........#.','############'],
    ab_cast: ['.....##.....','.....##.....','....####....','############','.##########.','..########..','...######...','..###..###..','.###....###.','.##......##.','............','............'],
    ab_maneuver: ['....#.#.#...','....#.#.#.#.','....#.#.#.#.','.##.#######.','.###########','..##########','...#########','....########','.....#######','......#####.','......####..','......####..'],
    ab_gear: ['....####....','...#....#...','...######...','..########..','.##########.','.##########.','.###.##.###.','.###.##.###.','.##########.','.##########.','..########..','............'],
    el_fire: ['.....#......','....##......','....###.....','...####.#...','...#####....','..######.#..','..##+++###..','..#+++++##..','..#++++++#..','...######...','............','............'],
    el_frost: ['.....##.....','..#..##..#..','...#.##.#...','....####....','############','############','....####....','...#.##.#...','..#..##..#..','.....##.....','............','............'],
    el_storm: ['......####..','.....####...','....####....','...####.....','..########..','......###...','.....###....','....###.....','...##.......','..#.........','............','............'],
    el_earth: ['............','.....##.....','....####....','...######...','..###++###..','.###++++###.','#####++#####','############','............','............','............','............'],
    el_force: ['#....#....#.','.#...#...#..','..#..#..#...','...#####....','#####+######','...#####....','..#..#..#...','.#...#...#..','#....#....#.','............','............','............'],
    el_death: ['..########..','.##########.','############','#..##..##..#','#..##..##..#','.##########.','..###..###..','...######...','...#.##.#...','...######...','............','............'],
    el_decay: ['.##########.','.#++++++++#.','..#++++++#..','...#++++#...','....#++#....','.....##.....','.....##.....','....#..#....','.....##.....','............','...#....#...','..##....##..'],
    el_life: ['.###..###.','#####.####','##########','##########','.########.','..######..','...####...','....##....'],
    el_mind: ['....####....','..##....##..','.#...##...#.','#...#..#...#','#..#.##.#..#','#..#.#..#..#','#...#..#...#','.#...##...#.','..##....##..','....####....','............','............'],
    el_fear: ['..########..','.#........#.','#..##..##..#','#..##..##..#','#..........#','#...####...#','#..#....#..#','.#........#.','..########..','............','............','............'],
    el_shadow: ['....####....','..###.......','.##.........','##..........','##..........','##..........','##..........','.##.........','..###.......','....####....','............','............'],
    el_magic: ['.....##.....','.....##.....','....####....','############','.##########.','..########..','...######...','..###..###..','.###....###.','.##......##.','............','............'],
    el_might: ['............','...######...','..#++#++#+#.','..#++#++#+#.','..#########.','..#+++++++#.','..#+++++++#.','..##+++++#..','...#######..','............','............','............'],
    el_speed: ['............','#...#...#...','.#...#...#..','..#...#...#.','...#...#...#','..#...#...#.','.#...#...#..','#...#...#...','............','............','............','............'],
    el_grace: ['..........##','........###.','......####..','.....####...','....####....','...####.....','..####......','..###.......','.##.........','.#..........','#...........','............'],
    el_outsider: ['....####....','..##....##..','.#...##...#.','#...#..#...#','#..#....#..#','#..#..#.#..#','#...#.#...#.','.#...#...#..','..##....##..','....####....','............','............'],
    el_name: ['....##......', '....##..##..', '....##.##...', '....####....', '....###.....', '....####....', '....##.##...', '....##..##..', '....##......', '....##......', '............', '............'],
  };

  const cache = {};
  function pathFor(name) {
    if (cache[name]) return cache[name];
    const rows = BITS[name] || BITS.dots;
    const solid = [], soft = [];
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch !== '#' && ch !== '+') continue;
        let e = x;
        while (e < row.length && row[e] === ch) e++;
        (ch === '#' ? solid : soft).push(`M${x} ${y}h${e - x}v1h${x - e}z`);
        x = e - 1;
      }
    });
    return (cache[name] = { solid: solid.join(''), soft: soft.join(''), w: Math.max(...rows.map((r) => r.length)), h: rows.length });
  }

  function icon(name, px) {
    const p = pathFor(name);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${p.w} ${p.h}`);
    svg.setAttribute('width', px || 18);
    svg.setAttribute('height', Math.round((px || 18) * p.h / p.w));
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('shape-rendering', 'crispEdges');
    if (p.soft) { const s = document.createElementNS(NS, 'path'); s.setAttribute('d', p.soft); s.setAttribute('fill', 'currentColor'); s.setAttribute('opacity', '0.5'); svg.appendChild(s); }
    if (p.solid) { const s = document.createElementNS(NS, 'path'); s.setAttribute('d', p.solid); s.setAttribute('fill', 'currentColor'); svg.appendChild(s); }
    return svg;
  }

  // An icon-only button with a tooltip and accessible name: ibtn('pack', 'Pack (P)', onclick, {on: true})
  function ibtn(name, label, onclick, opts) {
    opts = opts || {};
    const b = document.createElement('button');
    b.setAttribute('class', 'ibtn' + (opts.on ? ' on' : '') + (opts.cls ? ' ' + opts.cls : ''));
    b.setAttribute('type', 'button');
    b.setAttribute('title', label);
    b.setAttribute('aria-label', label);
    if (opts.disabled) b.disabled = true;
    b.addEventListener('click', (e) => { e.stopPropagation(); if (onclick) onclick(e); });
    b.appendChild(icon(name, opts.size || 18));
    if (opts.text) { const t = document.createElement('span'); t.setAttribute('class', 'ibtn-text'); t.appendChild(document.createTextNode(opts.text)); b.appendChild(t); }
    return b;
  }

  // One floating card for every (i) and hover explanation. It lives on the page body, so no scrolling pane clips it.
  // content: a string, a node or array of nodes, or a function returning one (called when the card opens).
  let card = null, cardFor = null, pinned = false;
  function hideHover() {
    if (card) card.setAttribute('class', 'hovercard');
    cardFor = null; pinned = false;
  }
  function showHover(anchor, content, at) {
    if (typeof document === 'undefined' || !document.body) return;
    if (!card) { card = document.createElement('div'); card.setAttribute('role', 'tooltip'); document.body.appendChild(card); }
    const body = typeof content === 'function' ? content() : content;
    if (body == null || body === '') { hideHover(); return; }
    card.innerHTML = '';
    card.appendChild(UI.h('div', null, body));
    card.setAttribute('class', 'hovercard show');
    cardFor = anchor;
    const r = at ? { left: at.x, top: at.y, width: 0, height: 0 } : anchor.getBoundingClientRect();
    const vw = typeof innerWidth !== 'undefined' ? innerWidth : 1000;
    const w = card.offsetWidth || 0, hh = card.offsetHeight || 0;
    const x = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8));
    let y = r.top - hh - 8;
    if (y < 8) y = r.top + r.height + (at ? 24 : 8);
    card.style.left = Math.round(x) + 'px';
    card.style.top = Math.round(y) + 'px';
  }
  // A card that gone-from-the-page anchors don't leave behind (call after a render).
  function sweepHover() { if (cardFor && !cardFor.isConnected) hideHover(); }
  // Hover or focus `el` for the card; a tap or click pins it open (touch screens), another closes it.
  function hover(el, content) {
    el.addEventListener('mouseenter', () => { if (!pinned) showHover(el, content); });
    el.addEventListener('mouseleave', () => { if (!pinned) hideHover(); });
    el.addEventListener('focus', () => showHover(el, content));
    el.addEventListener('blur', hideHover);
    return el;
  }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cardFor) hideHover(); });
  // A click closes a hover card (a pinned one stays: its (i) stops the click). On a touch screen a tap shows the card
  // with no leave after it, so the toolbar's own label stayed over the menu the tap opened.
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', () => { if (cardFor && !pinned) hideHover(); });
  // In the game every `title` shows as this card (at once, styled, wrapped) instead of the browser's slow tooltip.
  // The title moves to data-hint on first hover so the browser's own does not show as well.
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('mouseover', (e) => {
    if (pinned || !document.documentElement.dataset || document.documentElement.dataset.mode !== 'game') return;
    let el = e.target;
    while (el && el.nodeType === 1 && !(el.getAttribute('title') || (el.dataset && el.dataset.hint))) el = el.parentNode;
    if (!el || el.nodeType !== 1 || el.tagName === 'CANVAS') return;
    if (el.getAttribute('title')) { el.dataset.hint = el.getAttribute('title'); el.removeAttribute('title'); }
    if (cardFor === el) return;
    showHover(el, el.dataset.hint);
    const leave = () => { el.removeEventListener('mouseleave', leave); if (cardFor === el && !pinned) hideHover(); };
    el.addEventListener('mouseleave', leave);
  });

  // The small (i): hover or focus it for the explanation. text may be a string, nodes, or a function returning them.
  function tip(text, label) {
    const el = document.createElement('span');
    el.setAttribute('class', 'tip');
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'note');
    if (typeof text === 'string') el.setAttribute('aria-label', (label ? label + ': ' : '') + text);
    else if (label) el.setAttribute('aria-label', label);
    el.appendChild(document.createTextNode('i'));
    el.addEventListener('click', (e) => { e.stopPropagation(); if (pinned && cardFor === el) hideHover(); else { showHover(el, text); pinned = true; } });
    return hover(el, text);
  }

  // ---- Item icons (data/icons.yaml) -------------------------------------------------------------------------
  // The cell of an item (a weapon, armor or shield object), a good (its id, or its definition with `kind`), a worn
  // trinket ({id, at}), or a line of loot text ("5 gold", "Poor goblin warhammer": the longest known name in it).
  const ICONS = () => (G.Content && G.Content.world.icons) || null;
  let byName = null;
  function nameIndex() {
    if (byName) return byName;
    const d = ICONS(), D = G.DATA || {}, W = G.Content.world;
    const out = [];
    for (const [k, v] of Object.entries(D.WEAPONS || {})) if (d.weapons[k] != null) out.push([v.name.toLowerCase(), d.weapons[k]]);
    for (const [k, v] of Object.entries((W.items && W.items.goods) || {})) { const c = d.goods[k] != null ? d.goods[k] : d.kinds[v.kind]; if (c != null) out.push([v.name.toLowerCase(), c]); }
    for (const [k, c] of Object.entries(d.shields)) out.push([k + ' shield', c]);
    for (const [k, c] of Object.entries(d.armor)) out.push([k, c]);
    out.push(['buckler', d.shields.buckler], ['gold', d.gold]);
    byName = out.sort((a, b) => b[0].length - a[0].length);
    return byName;
  }
  // `loc`: the body part it is shown for (a character sheet's slot), so full plate shows a helm in the head slot.
  function iconCell(x, loc) {
    const d = ICONS();
    if (!d || !x) return null;
    const goods = (G.Content.world.items && G.Content.world.items.goods) || {};
    if (typeof x === 'string') {
      if (d.goods[x] != null) return d.goods[x];
      if (goods[x]) return d.kinds[goods[x].kind] != null ? d.kinds[goods[x].kind] : null;
      const t = x.toLowerCase();
      const hit = nameIndex().find(([n]) => t.includes(n));
      return hit ? hit[1] : null;
    }
    if (x.kind === 'weapon') return d.weapons[x.type] != null ? d.weapons[x.type] : null;
    if (x.kind === 'shield') return d.shields[x.size] != null ? d.shields[x.size] : null;
    if (x.kind === 'armor') {
      const cov = loc ? [loc] : G.Items.coversOf(x);
      if (cov.length === 1 && cov[0] === 'head') return ['mail', 'plate'].includes(x.type) ? d.pieces.headMetal : d.pieces.head;
      if (cov.length === 1 && d.pieces[cov[0]] != null) return d.pieces[cov[0]];
      return d.armor[x.type] != null ? d.armor[x.type] : null;
    }
    const id = x.id || x.good;
    if (id && d.goods[id] != null) return d.goods[id];
    const named = x.name ? iconCell(String(x.name)) : null;
    if (named != null) return named;
    return x.kind && d.kinds[x.kind] != null ? d.kinds[x.kind] : null;
  }
  // A span showing the icon at `px` screen pixels (default 24), or null when there is none.
  function itemIcon(x, px, loc) {
    const d = ICONS(), cell = iconCell(x, loc);
    if (cell == null) return null;
    const z = px || 24, k = z / d.size, sheet = d.size * d.cols * k;
    return UI.h('span', { class: 'itemicon', 'aria-hidden': 'true', style: { width: z + 'px', height: z + 'px', backgroundImage: `url(${d.sheet})`, backgroundSize: `${sheet}px auto`, backgroundPosition: `-${(cell % d.cols) * d.size * k}px -${Math.floor(cell / d.cols) * d.size * k}px` } });
  }

  // ---- Action bar symbols (docs/melee/ACTION-BAR.md; data/icons.yaml actions, elements, schools) -----------------
  // A ref's symbol at `px`: an action's bitmap in its tint's class (css .ab-blow ...), or a spell's element glyph in
  // its school's frame, in the element's colour. Unknown refs take `dots`.
  const FRAMES = {
    square: (a) => a('rect', { x: 1.5, y: 1.5, width: 17, height: 17 }),
    round: (a) => a('circle', { cx: 10, cy: 10, r: 8.5 }),
    pointed: (a) => a('path', { d: 'M10 0.8 L18.5 6 L18.5 18.5 L1.5 18.5 L1.5 6 Z' }),
    octagon: (a) => a('path', { d: 'M6 1.5 H14 L18.5 6 V14 L14 18.5 H6 L1.5 14 V6 Z' }),
    ring: (a) => { a('circle', { cx: 10, cy: 10, r: 9 }); a('circle', { cx: 10, cy: 10, r: 7.6, 'stroke-opacity': 0.4 }); },
    diamond: (a) => a('path', { d: 'M10 0.6 L19.4 10 L10 19.4 L0.6 10 Z' }),
  };
  function spellIcon(def, px) {
    const d = ICONS() || {}, el = (d.elements || {})[(def && def.elem) || 'magic'] || (d.elements || {}).magic || ['el_magic', '#7ad8c8'];
    const fr = FRAMES[(d.schools || {})[(def && def.school) || ''] || 'round'];
    // `glyph` (spells.yaml): another element's glyph, where school, element, shape and tier alike would show two spells
    // the same (goad beside calm: fire, the rage).
    const gl = def && def.glyph && (d.elements || {})[def.glyph] ? d.elements[def.glyph][0] : el[0];
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20'); svg.setAttribute('width', px || 18); svg.setAttribute('height', px || 18);
    svg.setAttribute('class', 'icon spell-icon'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('shape-rendering', 'crispEdges');
    fr((tag, at) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(Object.assign({ fill: 'none', stroke: el[1], 'stroke-width': 1, 'stroke-opacity': 0.85 }, at))) e.setAttribute(k, v); svg.appendChild(e); });
    const p = pathFor(gl), g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', `translate(${4 + (12 - p.w) / 2} ${4 + (12 - p.h) / 2})`);
    for (const [path, a] of [[p.soft, 0.45], [p.solid, 1]]) { if (!path) continue; const e = document.createElementNS(NS, 'path'); e.setAttribute('d', path); e.setAttribute('fill', el[1]); e.setAttribute('fill-opacity', a); g.appendChild(e); }
    svg.appendChild(g);
    // The shape's mark in the lower right on a dark backing; the tier as pips under the glyph (I one, IV four).
    const sh = def && (d.shapes || {})[def.shape];
    if (sh) {
      const m = pathFor(sh), bk = document.createElementNS(NS, 'rect');
      for (const [k, v] of Object.entries({ x: 13.5, y: 13.5, width: 6.5, height: 6.5, fill: '#0a0f13' })) bk.setAttribute(k, v);
      svg.appendChild(bk);
      const e = document.createElementNS(NS, 'path'); e.setAttribute('d', m.solid); e.setAttribute('fill', el[1]); e.setAttribute('transform', 'translate(14.5 14.5)'); svg.appendChild(e);
    }
    const tier = (def && def.tier) || 0;
    for (let i = 0; i < tier; i++) { const r = document.createElementNS(NS, 'rect'); for (const [k, v] of Object.entries({ x: 1 + i * 1.6, y: 1, width: 1, height: 1, fill: el[1] })) r.setAttribute(k, v); svg.appendChild(r); }
    return svg;
  }
  // [bitmap, tint] of a ref; a drink takes the flask.
  function actionSymbol(ref) {
    const d = (ICONS() || {}).actions || {};
    if (d[ref]) return d[ref];
    if (/^item:/.test(ref || '')) return d['action:drink'] || ['ab_drink', 'self'];
    return ['dots', 'self'];
  }
  function actionIcon(ref, px) {
    if (/^spell:/.test(ref || '')) return spellIcon(G.Magic && G.Magic.spellDef ? G.Magic.spellDef(ref.slice(6)) : null, px);
    const [bits, tint] = actionSymbol(ref);
    const svg = icon(bits, px);
    svg.setAttribute('class', 'icon ab-' + tint);
    return svg;
  }

  UI.itemIcon = itemIcon;
  UI.actionIcon = actionIcon;
  UI.actionSymbol = actionSymbol;
  UI.iconCell = iconCell;
  UI.tip = tip;
  UI.hover = hover;
  UI.showHover = showHover;
  UI.hideHover = hideHover;
  UI.sweepHover = sweepHover;
  UI.icon = icon;
  UI.ibtn = ibtn;
  UI.Icons = { BITS, icon, ibtn };
})(globalThis.BBB);
