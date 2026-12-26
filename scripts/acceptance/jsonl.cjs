'use strict';
const fs = require('node:fs');
/** Reads a JSON-lines file; tolerates a UTF-8 BOM, blank lines and torn/garbled lines (counted, never thrown). */
function readJsonl(file) {
  if (!file || !fs.existsSync(file)) return { records: [], bad: 0, exists: false };
  const out = [];
  let bad = 0;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const l = raw.replace(/^\uFEFF/, '').trim();
    if (!l) continue;
    try { out.push(JSON.parse(l)); } catch { bad++; }
  }
  return { records: out, bad, exists: true };
}
module.exports = { readJsonl };
