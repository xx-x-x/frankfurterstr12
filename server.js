const express = require('express');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.static(__dirname));

// ── FILE HELPERS ───────────────────────────────────────────────

function readFile(name) {
  return fs.readFileSync(path.join(__dirname, name), 'utf8');
}
function writeFile(name, content) {
  fs.writeFileSync(path.join(__dirname, name), content, 'utf8');
}

// Parse top-level variables from a JS file using Node vm
function parseVars(filename) {
  let src = readFile(filename);
  // Top-level const/let are not added to vm context — replace with var
  src = src.replace(/^(const|let)\s+/gm, 'var ');
  const ctx = {};
  try { vm.runInNewContext(src, ctx); } catch (_) {}
  return ctx;
}

// Find and replace a top-level variable declaration in JS source.
// Handles both array [] and object {} values using bracket counting.
function replaceVar(source, varName, newValue) {
  const declRe = new RegExp(`((?:^|\\n)(const|let|var)\\s+${varName}\\s*=\\s*)([\\[{])`);
  const match = declRe.exec(source);
  if (!match) return source;

  // Index of the opening bracket
  const openIdx = match.index + (match[1].startsWith('\n') ? 1 : 0) + match[1].length - match[0].length + match[0].indexOf(match[3]);
  // Recalculate cleanly: find the keyword position
  const kwStart = match.index + (match[0][0] === '\n' ? 1 : 0);
  const eqPos = source.indexOf('=', kwStart);
  let valStart = eqPos + 1;
  while (source[valStart] === ' ' || source[valStart] === '\t') valStart++;

  const openChar = source[valStart];
  if (openChar !== '[' && openChar !== '{') return source;
  const closeChar = openChar === '[' ? ']' : '}';

  let depth = 1, i = valStart + 1;
  while (i < source.length && depth > 0) {
    const c = source[i];
    if (c === '"' || c === "'" || c === '`') {
      const q = c; i++;
      while (i < source.length) {
        if (source[i] === '\\') { i += 2; continue; }
        if (source[i] === q) { i++; break; }
        i++;
      }
      continue;
    }
    if (c === '/') {
      if (source[i+1] === '/') { while (i < source.length && source[i] !== '\n') i++; continue; }
      if (source[i+1] === '*') { i += 2; while (i < source.length && !(source[i-1] === '*' && source[i] === '/')) i++; i++; continue; }
    }
    if (c === openChar) depth++;
    else if (c === closeChar) depth--;
    i++;
  }
  if (source[i] === ';') i++;

  const keyword = match[2]; // 'const' | 'let' | 'var' — preserve original
  const before = source.slice(0, kwStart) + `${keyword} ${varName} = `;
  const after = source.slice(i);
  return before + JSON.stringify(newValue, null, 2) + ';' + (after[0] === '\n' ? '' : '\n') + after;
}

// ── SAVE ENDPOINT ─────────────────────────────────────────────

app.post('/api/save', (req, res) => {
  try {
    const { rooms, doors, windows, furniture, characterParts } = req.body;

    // ── rooms.js ──
    let roomsSrc = readFile('rooms.js');

    if (Array.isArray(doors))     roomsSrc = replaceVar(roomsSrc, 'DOORS', doors);
    if (Array.isArray(windows))   roomsSrc = replaceVar(roomsSrc, 'WINDOWS', windows);
    if (Array.isArray(furniture)) roomsSrc = replaceVar(roomsSrc, 'FURNITURE', furniture);

    // Merge geometry into existing ROOMS (preserve name/resident/emoji/etc.)
    if (Array.isArray(rooms) && rooms.length) {
      const ctx = parseVars('rooms.js');
      const base = Array.isArray(ctx.ROOMS) ? ctx.ROOMS : [];
      const byId = Object.fromEntries(rooms.map(r => [r.id, r]));
      const merged = base.map(room => {
        const upd = byId[room.id];
        if (!upd) return room;
        const out = { ...room };
        if (upd.points)      out.points      = upd.points;
        if (upd.labelOffset) out.labelOffset = upd.labelOffset;
        return out;
      });
      roomsSrc = replaceVar(roomsSrc, 'ROOMS', merged);
    }

    writeFile('rooms.js', roomsSrc);

    // ── characters.js ──
    if (characterParts && typeof characterParts === 'object') {
      let charSrc = readFile('characters.js');
      charSrc = replaceVar(charSrc, 'CHARACTER_PARTS', characterParts);
      writeFile('characters.js', charSrc);
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('Save error:', err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`frankfurterstr12 running at http://localhost:${PORT}`));
