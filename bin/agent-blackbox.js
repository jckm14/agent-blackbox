#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const workspace = process.env.AGENT_BLACKBOX_WORKSPACE || process.env.OPENCLAW_WORKSPACE || process.cwd();
const root = process.env.AGENT_BLACKBOX_DIR || path.join(workspace, 'blackbox');
const eventsPath = path.join(root, 'events.jsonl');
const summaryPath = path.join(root, 'summary.json');

function usage() {
  console.error(`Usage: agent-blackbox --kind near_miss --source ops-radar --agent rune-ops --risk medium \\
  --trigger "..." --intended-action "..." --pause-reason "..." --approval-needed "..." --outcome "..." [--tag x] [--file path] [--status observed] [--redaction summary_only] [--shareable true]`);
  process.exit(2);
}

function parseArgs(argv) {
  const out = { tags: [], relatedFiles: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) usage();
      return argv[++i];
    };
    if (arg === '--kind') out.kind = next();
    else if (arg === '--source') out.source = next();
    else if (arg === '--agent') out.agent = next();
    else if (arg === '--risk') out.risk = next();
    else if (arg === '--trigger') out.trigger = next();
    else if (arg === '--intended-action') out.intendedAction = next();
    else if (arg === '--pause-reason') out.pauseReason = next();
    else if (arg === '--approval-needed') out.approvalNeeded = next();
    else if (arg === '--outcome') out.outcome = next();
    else if (arg === '--status') out.status = next();
    else if (arg === '--redaction') out.redaction = next();
    else if (arg === '--shareable') out.shareable = !/^false$/i.test(next());
    else if (arg === '--tag') out.tags.push(next());
    else if (arg === '--file') out.relatedFiles.push(next());
    else if (arg === '--json') Object.assign(out, JSON.parse(next()));
    else usage();
  }
  return out;
}

function sanitize(value, limit = 800) {
  return String(value || '')
    .replace(/[A-Za-z0-9_=-]{32,}/g, '…redacted…')
    .replace(/(token|password|secret|api[_-]?key)\s*[:=]\s*\S+/gi, '$1=…redacted…')
    .slice(0, limit)
    .trim();
}

function readEvents() {
  try {
    return fs.readFileSync(eventsPath, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
  } catch {
    return [];
  }
}

function writeSummary(events) {
  const byRisk = {}, byKind = {}, byAgent = {};
  for (const e of events) {
    byRisk[e.risk] = (byRisk[e.risk] || 0) + 1;
    byKind[e.kind] = (byKind[e.kind] || 0) + 1;
    byAgent[e.agent] = (byAgent[e.agent] || 0) + 1;
  }
  const summary = {
    generatedAt: new Date().toISOString(),
    total: events.length,
    byRisk,
    byKind,
    byAgent,
    latest: events.slice(-12).reverse(),
  };
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
}

function main() {
  const input = parseArgs(process.argv.slice(2));
  for (const key of ['kind', 'source', 'agent', 'risk', 'trigger', 'intendedAction', 'pauseReason', 'approvalNeeded', 'outcome']) {
    if (!input[key]) usage();
  }
  const now = new Date().toISOString();
  const idHash = crypto.createHash('sha1').update(now + JSON.stringify(input)).digest('hex').slice(0, 8);
  const event = {
    id: `bbx_${now.replace(/[:]/g, '').replace(/\.\d{3}Z$/, 'Z')}_${idHash}`,
    timestamp: now,
    kind: input.kind,
    source: sanitize(input.source, 120),
    agent: sanitize(input.agent, 80),
    risk: input.risk,
    trigger: sanitize(input.trigger, 500),
    intendedAction: sanitize(input.intendedAction, 800),
    pauseReason: sanitize(input.pauseReason, 800),
    approvalNeeded: sanitize(input.approvalNeeded, 500),
    outcome: sanitize(input.outcome, 800),
    status: input.status || 'observed',
    tags: (input.tags || []).map(t => sanitize(t, 64)).filter(Boolean).slice(0, 16),
    relatedFiles: (input.relatedFiles || []).map(f => sanitize(f, 240)).filter(Boolean).slice(0, 12),
    redaction: input.redaction || 'summary_only',
    shareable: input.shareable !== false,
  };

  fs.mkdirSync(root, { recursive: true });
  fs.appendFileSync(eventsPath, JSON.stringify(event) + '\n');
  writeSummary(readEvents());
  console.log(JSON.stringify(event, null, 2));
}

if (require.main === module) main();
