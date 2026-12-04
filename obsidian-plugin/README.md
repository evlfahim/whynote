# whynote-obsidian

Obsidian plugin wrapping `whynote-core` (the WhyNote library). Adds a sidebar view listing
why-notes with staleness badges and one-click snippet copy, plus commands to open the view
and copy the snippet for the active file.

## Build

```sh
npm install
npm run build   # bundles src/main.ts -> main.js (esbuild)
npm test        # loads the bundle in a mocked Obsidian environment
```

## Install in a vault

Copy `main.js`, `manifest.json` and `styles.css` into `<vault>/.obsidian/plugins/whynote/`
and enable **WhyNote** in Settings → Community plugins.

## Layout

- `src/main.ts` — plugin entry (sidebar view + commands)
- `main.js` — built bundle (gitignored)
- `manifest.json`, `styles.css` — Obsidian plugin metadata and styles
- `test/load.test.js` — smoke test: loads the bundle, registers commands/view, renders a seeded note
