import { prisma } from './prisma.js';

export async function listTickets({ status, q, sort }) {
  const direction = sort === 'oldest' ? 'asc' : 'desc';
  const rows = await prisma.ticket.findMany({
    where: {
      ...(status && { status }),
      ...(q && { title: { contains: q } }),
    },
    orderBy: [{ createdAt: direction }, { id: direction }],
  });
  // SQLite LIKE treats % and _ as wildcards, so confirm a literal match.
  return q ? rows.filter((t) => t.title.toLowerCase().includes(q.toLowerCase())) : rows;
}

export const findTicket = (id) => prisma.ticket.findUnique({ where: { id } });

// Fields are picked explicitly to prevent mass assignment.
export const createTicket = ({ title, description, priority }) =>
  prisma.ticket.create({ data: { title, description, priority, status: 'Open' } });

export const updateStatus = (id, status) => prisma.ticket.update({ where: { id }, data: { status } });

export const deleteTicket = (id) => prisma.ticket.delete({ where: { id } });
