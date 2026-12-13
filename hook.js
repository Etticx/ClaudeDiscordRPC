// Run by Claude Code hooks: node hook.js <start|working|idle|end>
// Writes state.json; the tray app's rpc.js turns it into the Discord status.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const STATE = path.join(__dirname, 'state.json');

// Made once, on first use; 'wx' never overwrites an existing one.
function secret() {
  const file = path.join(__dirname, 'secret.txt');
  try { fs.writeFileSync(file, crypto.randomBytes(32).toString('hex'), { flag: 'wx' }); } catch {}
  return fs.readFileSync(file, 'utf8');
}

// Hide the real project name: same folder always gives the same code, e.g. "4be9a1-0c7".
// Keyed with a secret that stays on this PC, so nobody can confirm a guessed path.
function maskFolder(dir, key = secret()) {
  const h = crypto.createHmac('sha256', key).update(path.resolve(dir).toLowerCase()).digest('hex');
  return h.slice(0, 6) + '-' + h.slice(6, 9);
}

// "claude-opus-5-5" -> "Opus 5.5"
function prettyModel(id) {
  const m = /claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-|$)/.exec(id || '');
  if (!m) return id || 'Claude';
  return m[1][0].toUpperCase() + m[1].slice(1) + ' ' + m[2] + (m[3] ? '.' + m[3] : '');
}

// Last model used + total tokens (input, output and cache) from the transcript JSONL.
function summarize(jsonl) {
  const seen = new Set();
  let model = null, tokens = 0;
  for (const line of jsonl.split('\n')) {
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    const msg = e.message;
    if (e.type !== 'assistant' || !msg || !msg.usage) continue;
    if (msg.model && msg.model !== '<synthetic>') model = msg.model;
    if (msg.id && seen.has(msg.id)) continue; // one message is split over several lines with the same usage
    if (msg.id) seen.add(msg.id);
    const u = msg.usage;
    tokens += (u.input_tokens || 0) + (u.output_tokens || 0) +
      (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0);
  }
  return { model, tokens };
}

function main(mode, input) {
  if (mode === 'end') return; // the desktop app ends quiet sessions by itself: keep showing the last one
  let prev = {};
  try { prev = JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch {}
  // shortcut: one shared state file, so with several Claude sessions open the last one to fire wins.
  const fresh = prev.sessionId !== input.session_id; // a resumed session keeps its timer and prompt count
  const state = {
    mode,
    sessionId: input.session_id,
    folder: maskFolder(input.cwd || process.cwd()),
    startedAt: fresh ? Date.now() : prev.startedAt,
    prompts: (fresh ? 0 : prev.prompts || 0) + (mode === 'working' ? 1 : 0),
    model: prev.model,
    tokens: fresh ? 0 : prev.tokens || 0,
  };
  try {
    // shortcut: re-reads the whole transcript each time; fine up to tens of MB.
    const s = summarize(fs.readFileSync(input.transcript_path, 'utf8'));
    if (s.model) state.model = prettyModel(s.model);
    state.tokens = s.tokens;
  } catch {}
  fs.writeFileSync(STATE, JSON.stringify(state)); // the tray app's background process picks this up
}

module.exports = { prettyModel, summarize, maskFolder };

if (require.main === module) {
  let raw = '';
  process.stdin.on('data', d => (raw += d));
  process.stdin.on('end', () => {
    let input = {};
    try { input = JSON.parse(raw); } catch {}
    try { main(process.argv[2] || 'idle', input); } catch {} // never break Claude Code over a status line
  });
}
