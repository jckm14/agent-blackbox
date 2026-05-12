# Contributing to Agent Black Box

Thanks for helping make agent automation more observable and trustworthy.

## Project goals

Agent Black Box logs short, sanitized records of moments where an agent pauses, reduces scope, asks for approval, or refuses to auto-fix something risky.

Good contributions should preserve these principles:

- quiet by default
- human-readable
- dashboard-friendly
- safe to share
- no secrets, raw private logs, or full configs

## Development

```bash
npm test
```

The test suite currently verifies:

- CLI execution
- JSON output
- event and summary file creation
- basic redaction behavior

## Event data safety

Do not commit real runtime logs.

Avoid committing:

- `blackbox/events.jsonl`
- `blackbox/summary.json`
- real transcripts
- raw config files
- tokens, passwords, private keys, API keys, webhook URLs, or full environment variables

Use `examples/` for synthetic data only.

## Schema changes

If you change `schema/agent-blackbox-event.schema.json`:

1. Keep events easy to generate from shell scripts and agent tools.
2. Prefer additive changes over breaking required-field changes.
3. Update examples and README docs.
4. Run `npm test`.

## CLI changes

If you change `bin/agent-blackbox.js`:

1. Keep it dependency-light.
2. Preserve JSONL append behavior.
3. Preserve `summary.json` generation.
4. Keep redaction conservative.
5. Add or update smoke tests.

## Pull request checklist

- [ ] `npm test` passes
- [ ] no real `events.jsonl` or `summary.json` committed
- [ ] no secrets or private environment details in examples/docs
- [ ] README updated if behavior changed
- [ ] schema/examples updated if event shape changed
