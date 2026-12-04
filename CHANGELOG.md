# Changelog

## 0.1.0

Initial release.

- Local-first markdown storage in `.whynote/` with YAML frontmatter (choice, diff/commit, issue URL, owner, date, status, tags)
- WhyNote model with zod validation
- Staleness engine: age threshold, owner change, linked issue closed/stale
- One-click copy of decision snippets (markdown or plain text)
- CLI: `init`, `add`, `list`, `stale`, `show`, `copy`, `import`, `export`, `web` (with per-command `--help`)
- Local web UI: browse, filter by status/owner/stale-only, staleness badges, one-click copy
- adr-tools markdown import/export
- `whynote-core` library (pure TS) for reuse, plus a reference Obsidian plugin (`whynote-obsidian`)
