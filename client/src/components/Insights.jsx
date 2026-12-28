import { Priority, formatDate } from './Badges.jsx';

const SEGMENTS = [['Open', 'bg-accent'], ['In Progress', 'bg-amber-500'], ['Resolved', 'bg-emerald-600']];

export default function Insights({ tickets, onOpen }) {
  const total = tickets.length;
  const unresolved = tickets.filter((t) => t.status !== 'Resolved');
  // Longest-waiting first.
  const urgent = unresolved.filter((t) => t.priority === 'High').sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const resolvedShare = total ? Math.round(((total - unresolved.length) / total) * 100) : 0;
  const count = (key, value) => tickets.filter((t) => t[key] === value).length;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-xl border border-line bg-white p-5">
        <h2 className="text-lg font-bold">Ticket pulse</h2>
        <p className="mt-1 text-sm text-muted">
          {!total ? 'Create a ticket to see the pulse of your queue.'
            : unresolved.length ? `${unresolved.length} ${unresolved.length === 1 ? 'ticket is' : 'tickets are'} awaiting resolution. ${resolvedShare}% resolved so far.`
            : 'Every ticket is resolved.'}
        </p>
        <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-paper" role="img" aria-label={SEGMENTS.map(([s]) => `${count('status', s)} ${s}`).join(', ')}>
          {SEGMENTS.map(([s, tone]) => <span key={s} className={tone} style={{ width: total ? `${(count('status', s) / total) * 100}%` : 0 }} />)}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {SEGMENTS.map(([s, tone]) => <li key={s} className="flex items-center gap-2"><span className={`size-2 rounded-full ${tone}`} />{s} {count('status', s)}</li>)}
        </ul>
        <ul className="mt-4 flex flex-wrap gap-5 border-t border-line pt-4">
          {['High', 'Medium', 'Low'].map((p) => <li key={p} className="flex items-center gap-2 text-sm"><Priority level={p} /> {count('priority', p)}</li>)}
        </ul>
      </section>
      <section className="rounded-xl border border-line bg-white p-5">
        <h2 className="text-lg font-bold">Attention needed</h2>
        <p className="mt-1 text-sm text-muted">{urgent.length ? 'Unresolved high-priority tickets, longest waiting first.' : 'No unresolved high-priority tickets.'}</p>
        <ul className="mt-2 max-h-40 overflow-auto">
          {urgent.map((t) => (
            <li key={t.id}>
              <button onClick={() => onOpen(t.id)} className="flex w-full items-center justify-between gap-3 border-l-4 border-urgent px-3 py-2 text-left text-sm hover:bg-rose-50">
                <span className="truncate font-semibold">{t.title}</span>
                <span className="shrink-0 text-muted">since {formatDate(t.createdAt)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
