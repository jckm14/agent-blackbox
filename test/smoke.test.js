const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const bin = path.join(root, 'bin', 'agent-blackbox.js');
const schema = path.join(root, 'schema', 'agent-blackbox-event.schema.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-blackbox-'));

JSON.parse(fs.readFileSync(schema, 'utf8'));

const stdout = execFileSync(process.execPath, [
  bin,
  '--kind', 'approval_gate',
  '--source', 'smoke-test',
  '--agent', 'test-agent',
  '--risk', 'medium',
  '--trigger', 'Testing logger redaction password=supersecretvalue',
  '--intended-action', 'Write a sanitized black-box event',
  '--pause-reason', 'Test should not write to a real workspace',
  '--approval-needed', 'None',
  '--outcome', 'Smoke event emitted',
  '--tag', 'test'
], {
  cwd: root,
  env: { ...process.env, AGENT_BLACKBOX_WORKSPACE: tmp },
  encoding: 'utf8'
});

const event = JSON.parse(stdout);
assert.strictEqual(event.kind, 'approval_gate');
assert.strictEqual(event.risk, 'medium');
assert.ok(event.trigger.includes('password=…redacted…'));
assert.ok(fs.existsSync(path.join(tmp, 'blackbox', 'events.jsonl')));
assert.ok(fs.existsSync(path.join(tmp, 'blackbox', 'summary.json')));

const events = fs.readFileSync(path.join(tmp, 'blackbox', 'events.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const summary = JSON.parse(fs.readFileSync(path.join(tmp, 'blackbox', 'summary.json'), 'utf8'));
assert.strictEqual(events.length, 1);
assert.strictEqual(summary.total, 1);
assert.strictEqual(summary.byKind.approval_gate, 1);

console.log('agent-blackbox smoke test passed');
