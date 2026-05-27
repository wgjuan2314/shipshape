# Shipshape

[![CI](https://github.com/wgjuan2314/shipshape/actions/workflows/ci.yml/badge.svg)](https://github.com/wgjuan2314/shipshape/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

> A friendly handoff inspector for AI coding agents.

Claude Code says done. Codex says done. Cursor says done.

Shipshape checks the local workspace before you believe them.

It does not replace tests, reviews, or your judgment. It gives you a quick handoff report: what changed, what looks risky, and what should be verified next.

## Why

AI coding agents are fast, but the handoff moment is messy.

You still need to know:

- Did it actually change files?
- Which files changed?
- Did it touch risky areas like `.env`, lockfiles, or database files?
- Are there obvious leftovers like `debugger` or TODO comments?
- Does the project have `lint`, `test`, or `build` scripts that should be run?
- What should I ask the agent to fix next?

Shipshape turns "I think it's done" into a small inspection report.

## What It Does

By default, Shipshape:

- Prints a terminal report.
- Writes `shipshape-report.md` in the inspected workspace.
- Lists git changes.
- Recommends existing npm verification commands.
- Flags high-signal risky file patterns.
- Scans changed text files for `debugger`, `TODO`, and `FIXME` markers.

Shipshape does **not** run `lint`, `test`, or `build` automatically in v0.1. It keeps the first version simple: inspect first, then let the human or agent decide what to run.

## Install

```bash
git clone https://github.com/wgjuan2314/shipshape.git
cd shipshape
bash install.sh
```

The installer creates a user-local launcher at `~/.shipshape/bin/shipshape`.

If that directory is not already in your shell `PATH`, add:

```bash
export PATH="$HOME/.shipshape/bin:$PATH"
```

For local development:

```bash
npm install
node ./bin/shipshape.js
```

## Usage

```bash
shipshape
shipshape --cwd /path/to/project
shipshape --mode claude-code
shipshape --mode codex
shipshape --format json
shipshape --strict
shipshape --no-markdown
shipshape --report-path ./reports/latest.md
```

## Example Output

```markdown
# Shipshape Report

Shipshape checked the handoff. Here is what still deserves a look.

Status: Review recommended
Mode: generic
Workspace: /your/project

## Git
- Repository: yes
- Branch: main

Changed files:
- M src/App.jsx
- M package.json

Recommended verification commands:
- npm run lint
- npm run build

## Next Action
- Run: npm run lint && npm run build
```

## Adapters

Shipshape is a generic CLI first. Tool integrations are thin wrappers.

### Claude Code

Claude Code can call Shipshape from a `Stop` hook:

```bash
shipshape --mode claude-code
```

See `adapters/claude-code/on-stop.sh`.

### Codex

Codex can call Shipshape from project instructions:

```bash
shipshape --mode codex
```

See `adapters/codex/AGENTS-snippet.md`.

## Status Meanings

| Status | Meaning |
| --- | --- |
| `No changes` | No changed files were detected. Confirm whether the task was expected to edit files. |
| `Review recommended` | Changes exist and should be reviewed. Shipshape found no high-risk signal. |
| `Needs review` | Shipshape found a high-signal issue, such as a changed `.env` file or a real `debugger` statement. |

## v0.1 Scope

This first version is intentionally small:

- Generic CLI.
- Terminal report.
- Markdown report.
- JSON output.
- Claude Code and Codex usage snippets.
- No automatic test/build execution.
- No background daemon.
- No remote service.

## Same Universe

- [cc-ribbit](https://github.com/wgjuan2314/cc-ribbit): Claude Code calls you back when it is waiting.
- Shipshape: checks whether the AI coding handoff is ready to review.

## License

MIT
