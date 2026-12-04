#!/usr/bin/env node
import path from 'node:path';
import { VERSION } from './index.js';
import { initStorage, writeNote, listNotes, notesDir } from './storage.js';
import { parseWhyNote, type WhyNote } from './model.js';

const args = process.argv.slice(2);

function usage(): never {
  console.error(`whynote ${VERSION} — local-first why-note for code decisions

Usage:
  whynote init                      Initialize .whynote/ in the current directory
  whynote add --title T --choice C --owner O [--id ID] [--diff D] [--issue U] [--date YYYY-MM-DD] [--status S] [--tags a,b] [--body B]
  whynote list [--status S] [--owner O]
  whynote --version
`);
  process.exit(args[0] ? 1 : 0);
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
    const stale = '';
    console.log(`${n.id}\t[${n.status}]\t${n.title}\t(owner: ${n.owner}, ${n.date})${stale}`);
  }
  console.log(`\n${notes.length} note(s)`);
}

async function main() {
  const cmd = args[0];
  if (!cmd || cmd === '--help' || cmd === '-h') return usage();
  if (cmd === '--version' || cmd === '-v') { console.log(VERSION); return; }
  if (cmd === 'init') return cmdInit();
  if (cmd === 'add') return cmdAdd(args.slice(1));
  if (cmd === 'list') return cmdList(args.slice(1));
  console.error(`unknown command: ${cmd}`);
  usage();
}

main().catch(err => {
  console.error(`error: ${err?.message ?? err}`);
  process.exit(1);
});
