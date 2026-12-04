import type { WhyNote, NoteStatus } from './model.js';

const STATUS_MAP: Record<string, NoteStatus> = {
  proposed: 'draft',
  draft: 'draft',
  accepted: 'active',
  active: 'active',
  deprecated: 'deprecated',
  superseded: 'superseded',
};

const EXPORT_STATUS: Record<NoteStatus, string> = {
  active: 'accepted',
  draft: 'proposed',
  deprecated: 'deprecated',
  superseded: 'superseded',
};

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'note';
}

/** Parse an adr-tools style markdown file into a WhyNote. */
export function parseAdrFile(content: string, fallbackId?: string): WhyNote {
  const lines = content.split(/\r?\n/);
  let title = '';
  let date = '';
  let status: NoteStatus = 'active';
  let owner = '';
  let diff = '';
  let issue = '';
  const sections: Record<string, string> = {};
  let current = '';

  for (const raw of lines) {
    const line = raw;
    const h1 = line.match(/^#\s+(?:\d+\.\s*)?(.*)$/);
    if (h1 && !title) { title = h1[1].trim(); continue; }
    const h2 = line.match(/^##\s+(.*)$/);
    if (h2) { current = h2[1].trim().toLowerCase(); sections[current] = ''; continue; }
    const meta = line.match(/^([A-Za-z][A-Za-z ]*):\s*(.*)$/);
    if (meta && !current) {
      const k = meta[1].trim().toLowerCase();
      const v = meta[2].trim();
      if (k === 'date') date = v.slice(0, 10);
      else if (k === 'status') status = STATUS_MAP[v.toLowerCase()] ?? 'active';
      else if (k === 'owner') owner = v;
      else if (k === 'diff' || k === 'commit') diff = v;
      else if (k === 'issue' || k === 'issues') issue = v;
      continue;
    }
    if (current) {
      sections[current] = (sections[current] ? sections[current] + '\n' : '') + line;
    }
  }

  const decision = sections['decision']?.trim() ?? '';
  const context = sections['context']?.trim() ?? '';
  const consequences = sections['consequences']?.trim() ?? '';
  const bodyParts = [context && `## Context\n${context}`, consequences && `## Consequences\n${consequences}`].filter(Boolean);
  const body = bodyParts.join('\n\n');

  if (!title) throw new Error('adr file missing title (# heading)');
  if (!decision) throw new Error('adr file missing ## Decision section');
  if (!date) throw new Error('adr file missing Date: header');
  if (!owner) owner = 'unknown';

  const id = fallbackId ?? slugify(title);
  return {
    id,
    title,
    choice: decision,
    diff,
    issue,
    owner,
    date,
    status,
    tags: [],
    body,
  };
}

/** Serialize a WhyNote to an adr-tools style markdown file. */
export function serializeAdr(note: WhyNote): string {
  const out: string[] = [];
  out.push(`# ${note.title}`);
  out.push('');
  out.push(`Date: ${note.date}`);
  out.push(`Status: ${EXPORT_STATUS[note.status]}`);
  out.push(`Owner: ${note.owner}`);
  if (note.diff) out.push(`Diff: ${note.diff}`);
  if (note.issue) out.push(`Issue: ${note.issue}`);
  out.push('');
  out.push('## Context');
  out.push('');
  const ctx = note.body.match(/## Context\n([\s\S]*?)(?:\n## |$)/);
  out.push(ctx ? ctx[1].trim() : '');
  out.push('');
  out.push('## Decision');
  out.push('');
  out.push(note.choice);
  out.push('');
  out.push('## Consequences');
  out.push('');
  const cons = note.body.match(/## Consequences\n([\s\S]*?)$/);
  out.push(cons ? cons[1].trim() : '');
  out.push('');
  return out.join('\n');
}
