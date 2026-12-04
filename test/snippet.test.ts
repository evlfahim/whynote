import { describe, it, expect } from 'vitest';
import { formatSnippet } from '../src/snippet.js';
import { parseWhyNote } from '../src/model.js';

const note = parseWhyNote({
  id: 'x', title: 'Use SQLite', choice: 'SQLite over Postgres', owner: 'alice',
  date: '2026-01-01', status: 'active', diff: 'https://x/commit/1', issue: 'https://x/issues/1',
  tags: ['db'], body: 'Because speed.',
});

describe('formatSnippet', () => {
  it('markdown format includes choice/owner/date/status/diff/issue/tags/body', () => {
    const s = formatSnippet(note, 'markdown');
    expect(s).toContain('**Use SQLite**');
    expect(s).toContain('- Choice: SQLite over Postgres');
    expect(s).toContain('- Owner: alice');
    expect(s).toContain('- Diff: https://x/commit/1');
    expect(s).toContain('- Issue: https://x/issues/1');
    expect(s).toContain('- Tags: db');
    expect(s).toContain('Because speed.');
  });
  it('plain format has no markdown markers', () => {
    const s = formatSnippet(note, 'plain');
    expect(s).not.toContain('**');
    expect(s).toContain('Choice: SQLite over Postgres');
  });
  it('omits empty diff/issue/tags/body', () => {
    const bare = parseWhyNote({ id: 'y', title: 'T', choice: 'C', owner: 'o', date: '2026-01-01' });
    const s = formatSnippet(bare, 'markdown');
    expect(s).not.toContain('Diff:');
    expect(s).not.toContain('Issue:');
    expect(s).not.toContain('Tags:');
  });
});
