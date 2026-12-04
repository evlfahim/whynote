#!/usr/bin/env node
import path from 'node:path';
import { VERSION } from './index.js';
import { initStorage, writeNote, listNotes, notesDir } from './storage.js';
import { parseWhyNote, type WhyNote } from './model.js';
import { filterStale, checkStaleness } from './staleness.js';
import { formatSnippet } from './snippet.js';
import { readNote } from './storage.js';
import { startWeb } from './web.js';
import { parseAdrFile, serializeAdr } from './adr.js';
import { promises as fs } from 'node:fs';

const args = process.argv.slice(2);

function usage(): never {
  console.error(`whynote ${VERSION} — local-first why-note for code decisions

Usage:
  whynote init                      Initialize .whynote/ in the current directory
  whynote add --title T --choice C --owner O [--id ID] [--diff D] [--issue U] [--date YYYY-MM-DD] [--status S] [--tags a,b] [--body B]
  whynote list [--status S] [--owner O]
  whynote stale [--threshold N] [--previous-owner O] [--issue-status S]
  whynote show <id>
  whynote copy <id> [--format markdown|plain]
  whynote web [--port N] [--root DIR]  Serve local web UI on localhost
  whynote import <file.md>            Import an adr-tools markdown file into .whynote/notes/
  whynote export <id> [--out FILE]    Export a note as an adr-tools markdown file
  whynote --version
  whynote <command> --help            Show help for a command
`);
  process.exit(args[0] ? 1 : 0);
}


const COMMAND_HELP: Record<string, string> = {
  init: `whynote init — initialize .whynote/ in the current directory

Usage:
  whynote init

Creates .whynote/notes/ and .whynote/config.json in the current working directory.`,
  add: `whynote add — add a new why-note

Usage:
  whynote add --title T --choice C --owner O [--id ID] [--diff D] [--issue U] [--date YYYY-MM-DD] [--status S] [--tags a,b] [--body B]

Required: --title, --choice, --owner. Optional: --id (defaults to a slug of the title),
--diff, --issue, --date (defaults to today), --status (defaults to active), --tags, --body.`,
  list: `whynote list — list notes with staleness badges

Usage:
  whynote list [--status S] [--owner O]

Shows each note's status, owner, date, age in days and a fresh/STALE badge with reasons.`,
  stale: `whynote stale — list stale notes

Usage:
  whynote stale [--threshold N] [--previous-owner O] [--issue-status S]

--threshold N: age threshold in days (default 90). --previous-owner O: flag notes whose owner changed.
--issue-status S: flag notes whose linked issue is closed/stale.`,
  show: `whynote show — print a note as a markdown snippet

Usage:
  whynote show <id>`,
  copy: `whynote copy — print a note snippet to stdout (for pasting into PRs/docs)

Usage:
  whynote copy <id> [--format markdown|plain]`,
  web: `whynote web — serve the local web UI on localhost

Usage:
  whynote web [--port N] [--root DIR]

Serves the web UI for notes stored in --root (defaults to the current directory).
Prints the resolved root and the URL before serving.`,
  import: `whynote import — import an adr-tools markdown file

Usage:
  whynote import <file.md>

Reads an adr-tools style markdown file and writes it as a note in .whynote/notes/.`,
  export: `whynote export — export a note as an adr-tools markdown file

Usage:
  whynote export <id> [--out FILE]

Writes the note as an adr-tools markdown file (default: <id>.adr.md).`,
};

function commandHelp(cmd: string): boolean {
  const h = COMMAND_HELP[cmd];
  if (!h) return false;
  console.log(h);
  return true;
}

function parseFlags(argv: string[]): { positional: string[]; flags: Record<string, string | true> } {
  const positional: string[] = [];
  const flags: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) { flags[key] = true; }
      else { flags[key] = next; i++; }
    } else positional.push(a);
  }
  return { positional, flags };
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'note';
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

async function cmdInit() {
  const dir = await initStorage(process.cwd());
  console.log(`initialized ${path.relative(process.cwd(), dir) || dir}`);
}

async function cmdAdd(argv: string[]) {
  const { flags } = parseFlags(argv);
  const title = flags.title as string | undefined;
  const choice = flags.choice as string | undefined;
  const owner = flags.owner as string | undefined;
  if (!title || !choice || !owner) {
    console.error('error: add requires --title, --choice and --owner');
    process.exit(1);
  }
  const id = (flags.id as string | undefined) ?? slugify(title!);
  const tags = typeof flags.tags === 'string' ? flags.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
  const note = parseWhyNote({
    id,
    title,
    choice,
    owner,
    diff: typeof flags.diff === 'string' ? flags.diff : '',
    issue: typeof flags.issue === 'string' ? flags.issue : '',
    date: typeof flags.date === 'string' ? flags.date : today(),
    status: typeof flags.status === 'string' ? flags.status : 'active',
    tags,
    body: typeof flags.body === 'string' ? flags.body : '',
  });
  const file = await writeNote(process.cwd(), note);
  console.log(`added note ${note.id} -> ${path.relative(process.cwd(), file)}`);
}

async function cmdList(argv: string[]) {
  const { flags } = parseFlags(argv);
  let notes = await listNotes(process.cwd());
  if (typeof flags.status === 'string') notes = notes.filter(n => n.status === flags.status);
  if (typeof flags.owner === 'string') notes = notes.filter(n => n.owner === flags.owner);
  if (notes.length === 0) { console.log('(no notes)'); return; }
  for (const n of notes) {
    const res = checkStaleness(n);
    const badge = res.stale ? 'STALE' : 'fresh';
    const reasons = res.stale ? ` (${res.reasons.join('; ')})` : '';
    console.log(`${n.id}\t[${n.status}]\t${n.title}\t(owner: ${n.owner}, ${n.date}, ${res.ageDays}d)\t${badge}${reasons}`);
  }
  console.log(`\n${notes.length} note(s)`);
}

async function cmdStale(argv: string[]) {
  const { flags } = parseFlags(argv);
  const notes = await listNotes(process.cwd());
  const opts: any = {};
  if (typeof flags.threshold === 'string') opts.ageThresholdDays = Number(flags.threshold);
  if (typeof flags['previous-owner'] === 'string') opts.previousOwner = flags['previous-owner'];
  if (typeof flags['issue-status'] === 'string') opts.issueStatus = flags['issue-status'];
  const stale = filterStale(notes, opts);
  if (stale.length === 0) { console.log('(no stale notes)'); return; }
  for (const { note, result } of stale) {
    console.log(`${note.id}\t[${note.status}]\t${note.title}`);
    for (const r of result.reasons) console.log(`  - ${r}`);
  }
  console.log(`\n${stale.length} stale note(s)`);
}

async function cmdShow(argv: string[]) {
  const { positional } = parseFlags(argv);
  const id = positional[0];
  if (!id) { console.error('error: show requires <id>'); process.exit(1); }
  const note = await readNote(process.cwd(), id!);
  console.log(formatSnippet(note, 'markdown'));
}

async function cmdCopy(argv: string[]) {
  const { positional, flags } = parseFlags(argv);
  const id = positional[0];
  if (!id) { console.error('error: copy requires <id>'); process.exit(1); }
  const format = (typeof flags.format === 'string' ? flags.format : 'markdown') as 'markdown' | 'plain';
  if (format !== 'markdown' && format !== 'plain') { console.error('error: --format must be markdown or plain'); process.exit(1); }
  const note = await readNote(process.cwd(), id!);
  process.stdout.write(formatSnippet(note, format) + '\n');
}

async function cmdWeb(argv: string[]) {
  const { flags } = parseFlags(argv);
  const port = typeof flags.port === 'string' ? Number(flags.port) : 4173;
  const root = typeof flags.root === 'string' ? path.resolve(flags.root) : process.cwd();
  try {
    const st = await fs.stat(root);
    if (!st.isDirectory()) throw new Error('not a directory');
  } catch {
    console.error(`error: root path does not exist or is not a directory: ${root}`);
    process.exit(1);
  }
  const server = await startWeb(root, port);
  const addr = server.address();
  const p = typeof addr === 'object' && addr ? addr.port : port;
  console.log(`whynote web UI: http://127.0.0.1:${p}/`);
  console.log(`serving notes from: ${root}`);
  console.log(`cwd: ${process.cwd()}`);
  console.log('Press Ctrl+C to stop.');
}

async function cmdImport(argv: string[]) {
  const { positional } = parseFlags(argv);
  const file = positional[0];
  if (!file) { console.error('error: import requires <file.md>'); process.exit(1); }
  const content = await fs.readFile(file!, 'utf8');
  const note = parseAdrFile(content);
  const note2 = parseWhyNote(note);
  const out = await writeNote(process.cwd(), note2);
  console.log(`imported ${note2.id} -> ${path.relative(process.cwd(), out)}`);
}

async function cmdExport(argv: string[]) {
  const { positional, flags } = parseFlags(argv);
  const id = positional[0];
  if (!id) { console.error('error: export requires <id>'); process.exit(1); }
  const note = await readNote(process.cwd(), id!);
  const out = typeof flags.out === 'string' ? flags.out : `${id}.adr.md`;
  await fs.writeFile(out, serializeAdr(note), 'utf8');
  console.log(`exported ${id} -> ${out}`);
}

async function main() {
  const cmd = args[0];
  if (!cmd || cmd === '--help' || cmd === '-h') return usage();
  if (cmd === '--version' || cmd === '-v') { console.log(VERSION); return; }
  if (args[1] === '--help' || args[1] === '-h') { if (commandHelp(cmd)) return; }
  if (cmd === 'init') return cmdInit();
  if (cmd === 'add') return cmdAdd(args.slice(1));
  if (cmd === 'list') return cmdList(args.slice(1));
  if (cmd === 'stale') return cmdStale(args.slice(1));
  if (cmd === 'show') return cmdShow(args.slice(1));
  if (cmd === 'copy') return cmdCopy(args.slice(1));
  if (cmd === 'web') return cmdWeb(args.slice(1));
  if (cmd === 'import') return cmdImport(args.slice(1));
  if (cmd === 'export') return cmdExport(args.slice(1));
  console.error(`unknown command: ${cmd}`);
  usage();
}

main().catch(err => {
  console.error(`error: ${err?.message ?? err}`);
  process.exit(1);
});
