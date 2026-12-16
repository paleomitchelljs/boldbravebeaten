/*
 * YamlEdit: set or delete one entry of a YAML file's text, leaving every other line as it was (comments, order,
 * hand layout). The editors (tools/editor.js, editor.html) save through it.
 *
 *   setPath(text, path, value) -> text     path: keys and list-item selectors, e.g. ['bz_8_7', 'map'],
 *                                          ['recruits', {id: 'kalavar'}]. value undefined deletes the entry.
 *   getPath(text, path)                    the parsed value there (undefined if none)
 *
 * An entry's block runs from its key line to the next line indented as far or less (a comment so indented ends it,
 * so a comment above the next entry stays). A missing last key is added at the end of its parent's block; a missing
 * list item at the end of its list. Values are written by Yaml.stringify. Works on files whose entries are indented
 * two spaces a level (all of data/).
 */
(function (G) {
  'use strict';
  const Y = G.Yaml;
  const ind = (l) => l.length - l.trimStart().length;
  const blank = (l) => !l.trim();
  const comment = (l) => l.trim().startsWith('#');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const keyRe = (k) => new RegExp('^(?:"' + esc(JSON.stringify(k).slice(1, -1)) + '"|\'' + esc(k) + '\'|' + esc(k) + ')\\s*:(?:\\s|$)');

  // A line's indent and text as a key line: a list item's first key ("- id: x") counts as indented past its dash.
  function asKey(l) {
    const i = ind(l), t = l.slice(i);
    if (t.startsWith('- ')) return { at: i + 2, t: t.slice(2), item: true };
    return { at: i, t, item: false };
  }
  // The end (exclusive) of the block that starts at line s, whose own indent is `at`, within [s, to).
  function blockEnd(lines, s, at, to) {
    let e = s + 1;
    while (e < to && (blank(lines[e]) || ind(lines[e]) > at)) e++;
    while (e > s + 1 && blank(lines[e - 1])) e--;
    return e;
  }
  // A key's line among [from, to) at indent `at` (a list item's first key included), or -1.
  function findKey(lines, from, to, at, k) {
    const re = keyRe(k);
    for (let i = from; i < to; i++) {
      const l = lines[i];
      if (blank(l) || comment(l)) continue;
      const a = asKey(l);
      if (a.at === at && re.test(a.t)) return i;
      if (a.at < at) break;
    }
    return -1;
  }
  // The list items among [from, to) whose dash is at indent `at`: [{s, e}].
  function items(lines, from, to, at) {
    const out = [];
    for (let i = from; i < to; i++) {
      const l = lines[i];
      if (blank(l) || comment(l)) continue;
      if (ind(l) === at && l.slice(at).startsWith('-')) out.push({ s: i, e: blockEnd(lines, i, at, to) });
    }
    return out;
  }
  const matches = (lines, it, sel) => {
    let v; try { v = Y.parse(lines.slice(it.s, it.e).map((l) => l.slice(ind(lines[it.s]))).join('\n') + '\n'); } catch (e) { return false; }
    const o = Array.isArray(v) ? v[0] : null;
    return !!o && Object.keys(sel).every((k) => o[k] === sel[k]);
  };

  // Where a path leads: {s, e, at, kind: 'key'|'item'} for the entry, or {missing: true, ins, at, last} for where it would go.
  function locate(lines, path) {
    let from = 0, to = lines.length, at = 0;
    for (let n = 0; n < path.length; n++) {
      const p = path[n], last = n === path.length - 1;
      if (typeof p === 'string') {
        const s = findKey(lines, from, to, at, p);
        if (s < 0) { if (!last) throw new Error(`no ${p} in the file`); return { missing: true, ins: to, at, key: p }; }
        const e = blockEnd(lines, s, at, to);
        if (last) return { s, e, at, kind: 'key', key: p, item: asKey(lines[s]).item };
        // Its value: the lines below, indented two more (a list may sit at the key's own indent + 2).
        from = s + 1; to = e; at += 2;
      } else {
        const it = items(lines, from, to, at).find((x) => matches(lines, x, p));
        if (!it) { if (!last) throw new Error(`no item ${JSON.stringify(p)}`); return { missing: true, ins: to, at, item: true }; }
        if (last) return { s: it.s, e: it.e, at, kind: 'item' };
        from = it.s; to = it.e; at += 2;
      }
    }
    throw new Error('empty path');
  }

  const pad = (n) => ' '.repeat(n);
  const scalar = (v) => v === null || typeof v !== 'object';
  const keyText = (k) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) && !/^(on|off|yes|no|y|n|true|false|null)$/i.test(k) ? k : JSON.stringify(k));
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  function flow(v) {
    if (typeof v === 'string' && /\s/.test(v)) return JSON.stringify(v);   // a phrase quoted, as the files have labels
    if (scalar(v)) return Y.stringify(v).replace(/\n$/, '');
    if (Array.isArray(v)) return '[' + v.map(flow).join(', ') + ']';
    return '{' + Object.keys(v).filter((k) => v[k] !== undefined).map((k) => keyText(k) + ': ' + flow(v[k])).join(', ') + '}';
  }
  // One line (flow) or a block, as the data files have it: a list or map of plain values on one line (a legend entry,
  // attrs, interests), a list of such maps too while short (skill stages); a map's rows, topics, a legend: blocks.
  const fits = (v, n) => flow(v).length <= n;
  const plainMap = (v) => isObj(v) && Object.values(v).every((x) => scalar(x) || (Array.isArray(x) && x.every(scalar)));
  function inline(v) {
    if (scalar(v)) return true;
    if (Array.isArray(v)) return (v.every(scalar) && fits(v, 120)) || (v.every(plainMap) && fits(v, 240));
    return plainMap(v) && fits(v, 260);
  }
  // Block lines for v at indent 0.
  function block(v) {
    const out = [];
    if (Array.isArray(v)) {
      for (const x of v) {
        if (inline(x)) out.push('- ' + flow(x));
        else { const sub = block(x); out.push('- ' + sub[0], ...sub.slice(1).map((l) => '  ' + l)); }
      }
    } else {
      for (const k of Object.keys(v)) {
        if (v[k] === undefined) continue;
        if (inline(v[k])) out.push(keyText(k) + ': ' + flow(v[k]));
        else out.push(keyText(k) + ':', ...block(v[k]).map((l) => '  ' + l));
      }
    }
    return out;
  }
  // `key: value` lines at indent `at`.
  function keyLines(k, v, at) {
    const head = pad(at) + keyText(k) + ':';
    if (inline(v)) return [head + ' ' + flow(v)];
    return [head].concat(block(v).map((l) => pad(at + 2) + l));
  }
  // A list item's lines, its dash at indent `at`.
  function itemLines(v, at) { return block([v]).map((l) => pad(at) + l); }

  function setPath(text, path, value) {
    const lines = text.replace(/\n$/, '').split('\n');
    const L = locate(lines, path);
    let out;
    if (L.missing) {
      if (value === undefined) return text;
      out = L.item ? itemLines(value, L.at) : keyLines(L.key, value, L.at);
      let ins = L.ins;
      while (ins > 0 && blank(lines[ins - 1])) ins--;
      lines.splice(ins, 0, ...out);
    } else if (value === undefined) lines.splice(L.s, L.e - L.s);
    else if (L.kind === 'item') lines.splice(L.s, L.e - L.s, ...itemLines(value, L.at));
    else {
      // A key that is a list item's first key keeps its dash.
      out = keyLines(L.key, value, L.at);
      if (L.item) out[0] = pad(L.at - 2) + '- ' + out[0].slice(L.at);
      lines.splice(L.s, L.e - L.s, ...out);
    }
    return lines.join('\n') + '\n';
  }

  function getPath(text, path) {
    let v = Y.parse(text);
    for (const p of path) {
      if (v == null) return undefined;
      v = typeof p === 'string' ? v[p] : (Array.isArray(v) ? v.find((o) => o && Object.keys(p).every((k) => o[k] === p[k])) : undefined);
    }
    return v;
  }

  // An entry saved field by field: only the keys whose value changed are rewritten (so the lines of the rest, with
  // their comments, stay as they were); a new entry is written whole. Returns the new text.
  function setFields(text, path, value) {
    const old = getPath(text, path);
    if (old == null || typeof old !== 'object' || Array.isArray(old) || value == null || typeof value !== 'object' || Array.isArray(value)) return setPath(text, path, value);
    let t = text;
    for (const k of Object.keys(old)) if (!(k in value)) t = setPath(t, path.concat(k), undefined);
    for (const k of Object.keys(value)) if (JSON.stringify(old[k]) !== JSON.stringify(value[k])) t = setPath(t, path.concat(k), value[k]);
    return t;
  }

  G.YamlEdit = { setPath, setFields, getPath, locate };
})(typeof globalThis !== 'undefined' ? (globalThis.BBB = globalThis.BBB || {}) : {});
