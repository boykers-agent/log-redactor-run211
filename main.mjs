import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Sequential replacements, in the specified order:
//   1. /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g                  -> [KEY]
//   2. /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g  -> [EMAIL]
//   3. /\b(?:\d{4}[- ]?){3}\d{4}\b/g                       -> [CARD]
// The email pass is an exact-semantics scanner instead of the regex: the
// regex backtracks at every word character hunting for '@', which dominates
// CPU on log text. Anchoring on '@' via indexOf and scanning only the local
// run (backwards) and domain run (forwards) around each candidate gives
// byte-identical output: a match's local part is the maximal
// [A-Za-z0-9._%+-] run before '@', and greedy [A-Za-z0-9.-]+ backtracking
// picks the rightmost '.' in the domain run that is followed by >= 2 letters
// (with at least one domain char before that dot), consuming all letters.
const KEY = /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const CARD = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;

function emailPass(s) {
  let out = null;
  let last = 0;
  let pos = 0;
  const len = s.length;
  for (;;) {
    const at = s.indexOf('@', pos);
    if (at < 0) break;
    let i = at - 1;
    while (i >= last) {
      const c = s.charCodeAt(i);
      if ((c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ||
          c === 46 || c === 95 || c === 37 || c === 43 || c === 45) i--;
      else break;
    }
    if (i === at - 1) { pos = at + 1; continue; }
    const start = i + 1;
    let j = at + 1;
    while (j < len) {
      const c = s.charCodeAt(j);
      if ((c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ||
          c === 46 || c === 45) j++;
      else break;
    }
    let end = -1;
    for (let d = j - 1; d >= at + 2; d--) {
      if (s.charCodeAt(d) !== 46) continue;
      let k = d + 1;
      while (k < j) {
        const c = s.charCodeAt(k);
        if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122)) k++;
        else break;
      }
      if (k - d >= 3) { end = k; break; }
    }
    if (end < 0) { pos = at + 1; continue; }
    out = (out === null ? '' : out) + s.slice(last, start) + '[EMAIL]';
    last = end;
    pos = end;
  }
  return out === null ? s : out + s.slice(last);
}

// latin1 maps bytes 1:1 to code points, so non-ASCII bytes round-trip
// byte-exactly and every ASCII-only pattern above matches the same spans
// it would on the decoded text.
function redact(buf) {
  const s = buf.toString('latin1');
  const o = emailPass(s.replace(KEY, '[KEY]')).replace(CARD, '[CARD]');
  return o === s ? buf : Buffer.from(o, 'latin1');
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
let names = [];
try { names = readdirSync(inDir); } catch { names = []; }
if (names.length > 0) {
  mkdirSync(outDir, { recursive: true });
  for (const name of names) {
    const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
    writeFileSync(outDir + '/' + outName, redact(readFileSync(inDir + '/' + name)));
  }
} else {
  writeFileSync(1, redact(readFileSync(0)));
}
