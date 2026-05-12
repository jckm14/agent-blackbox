# Sharing Agent Black Box With Other Agent Setups

Agent Black Box is intentionally small: one CLI, one schema, JSONL events, and a generated summary.

## Minimal install from source

```bash
git clone <repo-url> agent-blackbox
cd agent-blackbox
npm install -g .
```

## Worker instruction snippet

Add this to worker-agent instructions:

```markdown
## Agent Black Box

When you pause, reduce scope, require approval, or refuse an unsafe/risky action, log a short sanitized black-box event:

`agent-blackbox --kind approval_gate --source <workflow> --agent <agent-id> --risk <low|medium|high|critical> --trigger "..." --intended-action "..." --pause-reason "..." --approval-needed "..." --outcome "..."`

Rules:
- Do not log secrets, tokens, raw environment variables, private keys, or full configs.
- Prefer summaries, hashed/fingerprinted values, and file paths.
- Log near misses, approval gates, and scope reductions — not routine successful work.
- Alert humans only if operational risk exists; otherwise keep the event as quiet accountability.
```

## Environment variables

- `AGENT_BLACKBOX_WORKSPACE` — workspace root; defaults to current working directory.
- `AGENT_BLACKBOX_DIR` — explicit directory for `events.jsonl` and `summary.json`; defaults to `$AGENT_BLACKBOX_WORKSPACE/blackbox`.
- `OPENCLAW_WORKSPACE` — also accepted as a workspace root when `AGENT_BLACKBOX_WORKSPACE` is unset.

## Good event examples

- New wildcard listener found; monitor alerts but does not close firewall automatically.
- Gateway restart considered; agent asks for approval first.
- Log search scope reduced from full journal to last 120 lines.
- External message draft prepared but not sent without confirmation.

## Bad event examples

- Full config dump.
- Tokens or webhook secrets.
- Routine “task completed” messages.
- Every tiny diff from a noisy monitor.

## Dashboard contract

Dashboards can read:

```text
blackbox/events.jsonl
blackbox/summary.json
```

Each JSONL row follows `schema/agent-blackbox-event.schema.json`. The summary is regenerated every time the CLI appends an event.
