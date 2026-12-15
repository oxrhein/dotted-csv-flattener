// Fastest nested JSON flattener to dotted CSV.
//
// Design: one JSON.parse, then two walks over a null-prototype path
// trie. Each trie node interns one dotted column name, so a repeated
// path costs one dictionary hit per key segment instead of building
// "a.b.c" strings for every cell. A key that itself contains a dot is
// just another trie segment; its node name ("a.b") is registered in a
// flat name -> column map, so {"a.b":1} and {"a":{"b":2}} resolve to
// the same column. Pass one only discovers columns; the names are
// sorted once (default UTF-16 order) and every leaf node is stamped
// with its final column position. Pass two writes each cell straight
// into a reused dense row array at that position and joins it, which
// turns sparse rows into comma runs with no per-cell string work and
// no intermediate pair lists. The code lives in main.mjs behind a
// one-line main.ts because Node's type stripping costs more CPU than
// the flattening itself on these inputs.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

// Quote exactly when a field holds a comma, quote, LF or CR.
const NEEDS_QUOTE = /[",\n\r]/;

function quote(s) {
  return NEEDS_QUOTE.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function cellText(v) {
  const t = typeof v;
  if (t === 'string') return quote(v);
  if (t === 'object') {
    // null is an empty cell; an array is its compact JSON text.
    return v === null ? '' : quote(JSON.stringify(v));
  }
  // number / boolean: String() matches JSON.stringify exactly
  // (1e+21, 1e-7, 0.000001, -2.5, true, false).
  return '' + v;
}

function newNode(name) {
  return { c: Object.create(null), col: -1, pos: -1, name };
}

function flatten(rows) {
  const colNames = [];                  // discovery index -> dotted name
  const flatCols = Object.create(null); // dotted name -> discovery index
  const leafNodes = [];                 // discovery index -> [trie nodes]
  const root = newNode('');

  function childOf(node, key) {
    let child = node.c[key];
    if (child === undefined) {
      child = newNode(node.name ? node.name + '.' + key : key);
      node.c[key] = child;
    }
    return child;
  }

  function discover(obj, node) {
    for (const key in obj) {
      const v = obj[key];
      const child = childOf(node, key);
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
        discover(v, child);
      } else if (child.col === -1) {
        let idx = flatCols[child.name];
        if (idx === undefined) {
          idx = colNames.length;
          flatCols[child.name] = idx;
          colNames.push(child.name);
          leafNodes.push([]);
        }
        child.col = idx;
        leafNodes[idx].push(child);
      }
    }
  }

  for (let i = 0; i < rows.length; i++) discover(rows[i], root);

  const sorted = colNames.slice().sort();
  const n = sorted.length;
  for (let i = 0; i < n; i++) {
    const nodes = leafNodes[flatCols[sorted[i]]];
    for (let j = 0; j < nodes.length; j++) nodes[j].pos = i;
  }

  const lines = new Array(rows.length + 1);
  const header = new Array(n);
  for (let i = 0; i < n; i++) header[i] = quote(sorted[i]);
  lines[0] = header.join(',');

  const cells = new Array(n).fill('');
  const filled = [];

  function fill(obj, node) {
    for (const key in obj) {
      const v = obj[key];
      const child = node.c[key];
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
        fill(v, child);
      } else {
        cells[child.pos] = cellText(v);
        filled.push(child.pos);
      }
    }
  }

  for (let r = 0; r < rows.length; r++) {
    fill(rows[r], root);
    lines[r + 1] = cells.join(',');
    for (let j = 0; j < filled.length; j++) cells[filled[j]] = '';
    filled.length = 0;
  }
  return lines.join('\n') + '\n';
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
let inputName = null;
try {
  for (const name of readdirSync(inDir)) {
    if (name.endsWith('.in')) { inputName = name; break; }
  }
} catch { /* no input mount: fall through to stdin */ }

if (inputName !== null) {
  const text = readFileSync(inDir + '/' + inputName, 'utf8');
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  mkdirSync(outDir, { recursive: true });
  const outName = inputName.slice(0, -3) + '.out';
  writeFileSync(outDir + '/' + outName, flatten(JSON.parse(text)));
} else {
  const text = readFileSync(0, 'utf8');
  process.stdout.write(flatten(JSON.parse(text)));
}
