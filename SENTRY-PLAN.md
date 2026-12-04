# WhyNote

> A local-first why-note tool that keeps every code decision linked to its choice, diff, issue and owner, and surfaces stale notes with one-click copy — so the 'why' never drifts from the evidence.

Task: WhyNote: local-first why-note for code decisions linking choice, diff, issue and owner, surfacing stale ones with one-click copy; better than ADRs by keeping evidence attached, later an Obsidian plugin #productivity #obsidian #web _(idea from Jarvis)_

## Why it is better than what exists
- npryce/adr-tools: plain markdown files with no evidence links or staleness signal
- adr/madr: minimal format, no owner/issue/diff tracking
- phodal/adr: reports for PMs but no attached evidence or copy-ready snippets
- marouni/adr: minimal CLI, no staleness detection or local web UI
- uber/ADR: security-focused, not a decision-record tool

## Features
- Local-first markdown storage in .whynote/ with zero external services
- Each note links: choice, diff/commit, issue URL, owner, date, status
- Staleness detection: age threshold, owner change, linked issue closed/stale
- One-click copy of a decision snippet (markdown/plain text) for PRs and docs
- CLI: init, add, list, stale, show, copy
- Local web UI (no build-heavy stack) to browse, filter and copy notes
- Import/export compatible with adr-tools markdown files
- Core logic as a separate library so it can be wrapped as an Obsidian plugin

## Stack
TypeScript/Node (CLI + local web UI, plain HTML/CSS/JS served by a tiny Node server), vitest for tests, no paid services

## Becoming a plugin
Core logic lives in whynote-core (pure TS, no DOM); the Obsidian plugin (whynote-obsidian) imports it and renders notes/staleness in a sidebar view and command palette, reusing the same storage and copy logic

## Steps
- [x] 1. Set up the repo: npm init, TypeScript, vitest, .gitignore; run npm test to confirm the harness
- [ ] 2. Define the WhyNote model (choice, diff, issue, owner, date, status, tags) with a zod/JSON-schema validator and unit tests
- [ ] 3. Implement local storage: read/write .whynote/notes/*.md with frontmatter; add round-trip tests
- [ ] 4. Implement CLI init/add/list commands; verify with a sample note via CLI output
- [ ] 5. Implement staleness engine (age threshold, owner change, issue closed) with unit tests over fixture notes
- [ ] 6. Add CLI stale/show/copy commands; verify copy output matches the note snippet
- [ ] 7. Build the local web UI (browse, filter by status/owner, stale badge, one-click copy button); verify it serves on localhost
- [ ] 8. Add adr-tools import/export; verify a sample adr-tools file round-trips
- [ ] 9. Write the README: install, run CLI/web UI, and how to wrap whynote-core as an Obsidian plugin
- [ ] 10. Scaffold the Obsidian plugin package importing whynote-core; verify it builds and loads in a test vault
