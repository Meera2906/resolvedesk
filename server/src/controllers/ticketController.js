import * as tickets from '../services/ticketService.js';
import { HttpError } from '../middleware/errors.js';
import { createSchema, updateSchema, querySchema, parse, parseId } from '../middleware/validate.js';

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

export async function list(req, res) {
  ok(res, await tickets.listTickets(parse(querySchema, { ...req.query })));
}

export async function get(req, res) {
  const ticket = await tickets.findTicket(parseId(req.params.id));
  if (!ticket) throw new HttpError(404, 'Ticket not found');
  ok(res, ticket);
}

export async function create(req, res) {
  ok(res, await tickets.createTicket(parse(createSchema, req.body)), 201);
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  const { status } = parse(updateSchema, req.body);
  ok(res, await tickets.updateStatus(id, status));
}

export async function remove(req, res) {
  const { id } = await tickets.deleteTicket(parseId(req.params.id));
  ok(res, { id });
}
