import { z } from 'zod';
import { HttpError } from './errors.js';

export const PRIORITIES = ['Low', 'Medium', 'High'];
export const STATUSES = ['Open', 'In Progress', 'Resolved'];

const text = (label, max) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} cannot be empty`)
    .max(max, `${label} must be ${max} characters or fewer`);

const status = z.enum(STATUSES, { error: `Status must be one of: ${STATUSES.join(', ')}` });

export const createSchema = z.strictObject({
  title: text('Title', 150),
  description: text('Description', 5000),
  priority: z.enum(PRIORITIES, { error: `Priority must be one of: ${PRIORITIES.join(', ')}` }),
  // Tolerated but ignored: new tickets are always Open.
  status: z.unknown().optional(),
});

export const updateSchema = z.strictObject({ status });

export const querySchema = z.strictObject({
  status: status.optional(),
  q: z.string().trim().max(150, 'Search must be 150 characters or fewer').optional(),
  sort: z.enum(['newest', 'oldest'], { error: 'Sort must be newest or oldest' }).optional(),
});

export function parse(schema, value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  const errors = {};
  for (const issue of result.error.issues) {
    if (issue.code === 'unrecognized_keys') errors.body = `Unexpected field: ${issue.keys.join(', ')}`;
    else errors[issue.path[0] ?? 'body'] ??= issue.message;
  }
  throw new HttpError(400, Object.values(errors)[0], errors);
}

export function parseId(raw) {
  if (!/^[1-9]\d{0,8}$/.test(raw)) throw new HttpError(400, 'Ticket ID must be a positive whole number');
  return Number(raw);
}
