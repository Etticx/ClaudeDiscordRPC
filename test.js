const assert = require('assert');
const { prettyModel, summarize, maskFolder } = require('./hook');

const m = maskFolder('D:/Projects/MyProject');
assert.match(m, /^[0-9a-f]{6}-[0-9a-f]{3}$/);
assert.ok(!m.includes('MyProj'));
assert.strictEqual(maskFolder('d:\\projects\\myproject'), m); // same folder, any spelling -> same code
assert.notStrictEqual(maskFolder('D:/Projects/OtherProject'), m);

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
console.log('ok');
