const assert = require('assert');
const { prettyModel, summarize, maskFolder } = require('./hook');

const m = maskFolder('D:/Projects/MyProject', 'k1');
assert.match(m, /^[0-9a-f]{6}-[0-9a-f]{3}$/);
assert.ok(!m.includes('MyProj'));
assert.strictEqual(maskFolder('d:\\projects\\myproject', 'k1'), m); // same folder, any spelling -> same code
assert.notStrictEqual(maskFolder('D:/Projects/OtherProject', 'k1'), m);
assert.notStrictEqual(maskFolder('D:/Projects/MyProject', 'k2'), m); // another PC's secret -> another code

assert.strictEqual(prettyModel('claude-opus-5-5'), 'Opus 5.5');
assert.strictEqual(prettyModel('claude-sonnet-5-5-20261001'), 'Sonnet 5.5');
assert.strictEqual(prettyModel('claude-fable-5-2'), 'Fable 5.2');

const line = (id, model, u) => JSON.stringify({ type: 'assistant', message: { id, model, usage: u } });
const t = [
  line('a', 'claude-sonnet-5-5', { input_tokens: 10, output_tokens: 5 }),
  line('a', 'claude-sonnet-5-5', { input_tokens: 10, output_tokens: 5 }), // duplicate split line
  JSON.stringify({ type: 'user', message: { content: 'hi' } }),
  'not json',
  line('b', 'claude-opus-5-5', { input_tokens: 1, output_tokens: 2, cache_read_input_tokens: 100, cache_creation_input_tokens: 3 }),
].join('\n');
assert.deepStrictEqual(summarize(t), { model: 'claude-opus-5-5', tokens: 121 });

// Run a copy of the hook in a temp folder so the real state.json is not touched.
const fs = require('fs'), path = require('path');
const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'rpc-test-'));
fs.copyFileSync(path.join(__dirname, 'hook.js'), path.join(dir, 'hook.js'));
const run = (mode, id) => {
  require('child_process').execFileSync(process.execPath, [path.join(dir, 'hook.js'), mode], { input: JSON.stringify({ session_id: id, cwd: dir }) });
  return JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8'));
};
run('start', 'A');
const before = run('working', 'A');
assert.deepStrictEqual(run('end', 'A'), before); // ending keeps the last session
assert.match(fs.readFileSync(path.join(dir, 'secret.txt'), 'utf8'), /^[0-9a-f]{64}$/);
assert.strictEqual(run('idle', 'A').folder, before.folder); // secret is reused, so the code is stable
const resumed = run('start', 'A');
assert.deepStrictEqual([resumed.startedAt, resumed.prompts], [before.startedAt, 1]); // resuming keeps timer and count
assert.strictEqual(run('start', 'B').prompts, 0); // a different session starts over
fs.rmSync(dir, { recursive: true });
console.log('ok');
