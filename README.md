# WhyNote

Local-first why-note tool for code decisions. Every decision keeps its **choice, diff/commit, issue, owner, date and status** linked together — and stale notes are surfaced with one-click copy, so the *why* never drifts from the evidence.

Better than plain ADRs: evidence stays attached, staleness is detected, and snippets are copy-ready for PRs and docs.

## Install

```bash
npm install
npm run build
```

This builds the CLI (`dist/cli.js`, exposed as the `whynote` bin) and the library (`dist/index.js`).

## CLI

```bash
whynote init                                   # create .whynote/notes/ in the current directory
whynote add --title "Use Postgres" --choice "Postgres over Mongo" --owner alice \
  --diff "https://github.com/org/repo/commit/abc123" \
  --issue "https://github.com/org/repo/issues/42" \
  --tags database,storage
whynote list [--status active] [--owner alice]
whynote stale [--threshold 90] [--previous-owner bob] [--issue-status closed]
whynote show <id>
whynote copy <id> [--format markdown|plain]
whynote import <file.md>                       # import an adr-tools markdown file
whynote export <id> [--out FILE]               # export a note as adr-tools markdown
```

Notes live in `.whynote/notes/*.md` as markdown with YAML frontmatter (choice, diff, issue, owner, date, status, tags) plus a free-form body.

## Local web UI

```bash
whynote web [--port 4173] [--root DIR]
```

Prints the resolved root directory and the URL before serving. Use `--root DIR` to serve notes from a directory other than the current working directory.

Every command supports `--help` (e.g. `whynote web --help`).

Serves a dependency-free local UI on localhost: browse notes as cards, filter by status/owner/stale-only, see staleness badges and reasons, and one-click copy (markdown or plain text) or show.

## Library (whynote-core)

The core logic is a pure TypeScript library with no DOM/Node-only assumptions beyond the storage layer:

```ts
import {
  initStorage, listNotes, readNote, writeNote,
  checkStaleness, filterStale, formatSnippet,
  parseAdrFile, serializeAdr,
} from 'whynote-core';
```

- `initStorage(root)` / `listNotes(root)` / `readNote(root, id)` / `writeNote(root, note)` — storage
- `checkStaleness(note, opts)` / `filterStale(notes, opts)` — age threshold, owner change, issue closed
- `formatSnippet(note, 'markdown' | 'plain')` — copy-ready snippet
- `parseAdrFile(content)` / `serializeAdr(note)` — adr-tools import/export

## Wrapping as an Obsidian plugin

`whynote-core` is pure TS with no DOM dependency, so it can be imported directly by an Obsidian plugin. A working reference implementation lives in [`obsidian-plugin/`](obsidian-plugin/) (package `whynote-obsidian`):

1. Add `whynote-core` as a dependency of the plugin.
2. In the plugin's `main.ts`, import the core and point it at the vault's `.whynote/` directory (`vault.adapter.basePath`).
3. Render notes/staleness in a sidebar view (e.g. an `ItemView`) and register commands in the command palette (e.g. "Copy decision snippet", "Show stale notes").
4. Reuse the same storage and copy logic — no separate data model.

Example sketch:

```ts
import { listNotes, checkStaleness, formatSnippet } from 'whynote-core';

const notes = await listNotes(vault.adapter.basePath);
const stale = notes.filter(n => checkStaleness(n).stale);
const snippet = formatSnippet(notes[0], 'markdown');
```

Build the plugin with `npm run build` (esbuild bundle) and load it in a vault by copying `main.js`, `manifest.json` and `styles.css` into `<vault>/.obsidian/plugins/whynote/`.

## Development

```bash
npm test          # vitest
npm run build     # tsc
npm run typecheck
```

## License

MIT
