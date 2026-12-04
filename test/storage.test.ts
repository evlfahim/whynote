import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initStorage, writeNote, readNote, listNotes, serializeNote, parseNoteFile, notesDir } from '../src/storage.js';
import { parseWhyNote } from '../src/model.js';

let dir: string;
beforeEach(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'whynote-')); });
afterEach(async () => { await fs.rm(dir, { recursive: true, force: true }); });

const note = parseWhyNote({
  id: 'use-sqlite',
  title: 'Use SQLite for storage',
  choice: 'Adopt SQLite instead of Postgres',
  diff: 'https://example.com/commit/abc',
  issue: 'https://example.com/issues/1',
  owner: 'alice',
  date: '2026-12-01',
  status: 'active',
  tags: ['storage', 'db'],
  body: 'Because local-first.\n',
});

describe('storage', () => {
  it('initStorage creates .whynote/notes', async () => {
    const d = await initStorage(dir);
    expect(d).toBe(notesDir(dir));
    const st = await fs.stat(d);
    expect(st.isDirectory()).toBe(true);
  });

  it('round-trips a note through write/read', async () => {
    await writeNote(dir, note);
    const back = await readNote(dir, 'use-sqlite');
    expect(back).toEqual(note);
  });

  it('serializes and parses frontmatter + body', () => {
    const text = serializeNote(note);
    expect(text.startsWith('---\n')).toBe(true);
    const parsed = parseNoteFile(text);
    expect(parsed).toEqual(note);
  });

  it('lists notes sorted by filename', async () => {
    await writeNote(dir, note);
    await writeNote(dir, parseWhyNote({ id: 'aaa-first', title: 't', choice: 'c', owner: 'bob', date: '2026-01-01' }));
    const all = await listNotes(dir);
    expect(all.map(n => n.id)).toEqual(['aaa-first', 'use-sqlite']);
  });

  it('listNotes returns [] when .whynote missing', async () => {
    expect(await listNotes(dir)).toEqual([]);
  });

  it('parseNoteFile throws on missing frontmatter', () => {
    expect(() => parseNoteFile('no frontmatter')).toThrow();
  });
  it('readNote throws friendly error for missing id', async () => {
    await expect(readNote(dir, 'nope')).rejects.toThrow('note not found: nope');
  });
});
