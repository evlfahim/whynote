import { z } from 'zod';

export const NOTE_STATUSES = ['active', 'superseded', 'deprecated', 'draft'] as const;
export type NoteStatus = (typeof NOTE_STATUSES)[number];

export const whyNoteSchema = z.object({
  id: z.string().min(1).regex(/^[a-z0-9][a-z0-9-]*$/, 'id must be lowercase kebab-case'),
  title: z.string().min(1),
  choice: z.string().min(1),
  diff: z.string().optional().default(''),
  issue: z.string().url().optional().or(z.literal('')).default(''),
  owner: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
  status: z.enum(NOTE_STATUSES).default('active'),
  tags: z.array(z.string().min(1)).default([]),
  body: z.string().default(''),
});

export type WhyNote = z.infer<typeof whyNoteSchema>;

export type WhyNoteInput = z.input<typeof whyNoteSchema>;

export function parseWhyNote(data: unknown): WhyNote {
  return whyNoteSchema.parse(data);
}

export function safeParseWhyNote(data: unknown) {
  return whyNoteSchema.safeParse(data);
}

export function validateWhyNote(data: unknown): { ok: true; note: WhyNote } | { ok: false; errors: string[] } {
  const r = whyNoteSchema.safeParse(data);
  if (r.success) return { ok: true, note: r.data };
  return { ok: false, errors: r.error.issues.map(i => `${i.path.join('.') || '(root)'}: ${i.message}`) };
}
