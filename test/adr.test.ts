import { describe, it, expect } from 'vitest';
import { parseAdrFile, serializeAdr } from '../src/adr.js';
import { parseWhyNote } from '../src/model.js';

const SAMPLE = `# Use Postgres for storage

Date: 2026-01-15
Status: accepted
Owner: alice
Diff: abc123
Issue: https://example.com/issues/42

## Context
We need durable storage.

## Decision
Use Postgres.

## Consequences
Requires ops.
`;

describe('adr import/export', () => {
  it('parses an adr-tools file', () => {
    const note = parseAdrFile(SAMPLE);
    const validated = parseWhyNote(note);
    expect(validated.title).toBe('Use Postgres for storage');
    expect(validated.choice).toBe('Use Postgres.');
    expect(validated.owner).toBe('alice');
    expect(validated.date).toBe('2026-01-15');
    expect(validated.status).toBe('active');
    expect(validated.diff).toBe('abc123');
    expect(validated.issue).toBe('https://example.com/issues/42');
    expect(validated.body).toContain('durable storage');
    expect(validated.body).toContain('Requires ops');
  });

  it('round-trips through serialize/parse', () => {
    const note = parseWhyNote(parseAdrFile(SAMPLE));
    const out = serializeAdr(note);
    const reparsed = parseWhyNote(parseAdrFile(out));
    expect(reparsed.title).toBe(note.title);
    expect(reparsed.choice).toBe(note.choice);
    expect(reparsed.owner).toBe(note.owner);
    expect(reparsed.date).toBe(note.date);
    expect(reparsed.status).toBe(note.status);
    expect(reparsed.diff).toBe(note.diff);
    expect(reparsed.issue).toBe(note.issue);
  });

  it('rejects file missing title', () => {
    expect(() => parseAdrFile('## Decision\nfoo\n')).toThrow();
  });
});
