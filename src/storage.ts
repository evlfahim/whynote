import { promises as fs } from 'node:fs';
import path from 'node:path';
import { load as yamlLoad, dump as yamlDump } from 'js-yaml';
import { parseWhyNote, type WhyNote } from './model.js';

export const WHYNOTE_DIR = '.whynote';
export const NOTES_DIR = 'notes';

export function notesDir(root: string): string {
  return path.join(root, WHYNOTE_DIR, NOTES_DIR);
}

export async function initStorage(root: string): Promise<string> {
  const dir = notesDir(root);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export function noteFilePath(root: string, id: string): string {
  return path.join(notesDir(root), `${id}.md`);
}

export function serializeNote(note: WhyNote): string {
  const { body, ...frontmatter } = note;
  const fm = yamlDump(frontmatter, { lineWidth: -1, noRefs: true });
  const bodyText = body ? body.replace(/\s+$/, '') + '\n' : '';
  return `---\n${fm}---\n${bodyText}`;
}

export function parseNoteFile(content: string): WhyNote {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error('note file missing frontmatter block');
  const data = yamlLoad(m[1]) as Record<string, unknown>;
  const note = parseWhyNote(data);
  return { ...note, body: m[2] };
}

export async function readNote(root: string, id: string): Promise<WhyNote> {
  const file = noteFilePath(root, id);
  let content: string;
  try {
    content = await fs.readFile(file, 'utf8');
  } catch (err: any) {
    if (err?.code === 'ENOENT') throw new Error(`note not found: ${id}`);
    throw err;
  }
  return parseNoteFile(content);
}

export async function writeNote(root: string, note: WhyNote): Promise<string> {
  await initStorage(root);
  const file = noteFilePath(root, note.id);
  await fs.writeFile(file, serializeNote(note), 'utf8');
  return file;
}

export async function listNotes(root: string): Promise<WhyNote[]> {
  const dir = notesDir(root);
  let files: string[];
  try {
    files = await fs.readdir(dir);
  } catch (err: any) {
    if (err?.code === 'ENOENT') return [];
    throw err;
  }
  const notes: WhyNote[] = [];
  for (const f of files.filter(f => f.endsWith('.md')).sort()) {
    const content = await fs.readFile(path.join(dir, f), 'utf8');
    notes.push(parseNoteFile(content));
  }
  return notes;
}
