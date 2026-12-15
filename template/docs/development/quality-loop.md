# Development quality loop

This file owns commands, automated gates, and CI behavior. [AGENTS.md](../../AGENTS.md) owns handover requirements; the `review-change` skill owns code review judgment; the `qa` skill owns how a change looks and works for its user.

## Choose a command

| Command | Scope and effect |
| --- | --- |
| `[targeted test command] <file or suite>` | The check that covers what you changed; the default while you work |
| `[quality command]` | The whole gate: static checks, lint, typecheck, build, then all tests |
| `[e2e command] <spec>` | The changed journey's browser spec; the whole suite on request |

CI runs the whole gate on every push, so it is the next full run: locally, run the gate at most once per branch, in the foreground, and read its output whole. A later edit gets the targeted check for what it touched, then a push. The gate runs every step even after one fails and ends with one verdict line; for a reported failure, run its owner directly.

The gate, the integration suites, and E2E are heavy. Start each through [heavy-run](../../scripts/heavy-run.mjs) (`node scripts/heavy-run.mjs <command>`), so parallel agents in several worktrees wait in one queue on this machine instead of starting all at once; a waiting run prints whom it waits for.

## Gate owners

| Owner | Checks |
| --- | --- |
| Lint config with [anti-slop](https://github.com/dmmulroy/anti-slop) (`install-anti-slop` skill) | Type evidence, imports, cycles, and low-signal patterns |
| [Doc caps](../../scripts/quality/check-doc-caps.mjs) | Word caps on `AGENTS.md`, `DESIGN.md`, `PRODUCT.md`, the architecture, runbook, and development docs, and own skills |
| [Doc references](../../scripts/quality/check-doc-references.mjs) | Every path and package script that guidance names exists |
| [Role sync](../../scripts/agents-sync.test.mjs) | The Claude and Codex agent roles match word for word |
| [Comment density](../../scripts/quality/check-comment-density.mjs) | Comment ratio per changed file and long comment blocks |
| [Diff volume](../../scripts/quality/check-diff-volume.mjs) | Code and test lines changed since `origin/main` (report only) |
| `[architecture test]` | Package dependency direction |
| [Agent guard](../../scripts/agent-guard.mjs) | A Claude Code hook, not a gate step: refuses a hard reset over uncommitted work, a commit behind a pipe, and formatting whole folders |

Every lint rule is an error and lint runs with warnings denied: a warning that never fails a build piles up and teaches nothing. Fix a finding, or disable it on its line with the reason the exception exists.

## Adding a gate

A lesson that comes back becomes a check, not a paragraph: a lint rule, a type, a test, or a guard rule.

- A hard gate needs a clear, low-noise correction. Keep judgment in review and exceptions narrow, with the reason next to the exception.
- Scope a check to the syntax and the package it governs; a broad text scan trips on comments and prose.
- Replay a new blocking check over recent merges before it ships, and count what it would have flagged.
- State its cost first: runtime × runs per day × parallel workspaces. Remove a gate that never fails.

## Integration suites

[How database tests get their own database, and how race tests run competing writes on two connections.]

## E2E

[When browser specs run, and which journeys they own.]

## CI

[What runs on pull requests, what waits for the release, and which paths skip CI.]
