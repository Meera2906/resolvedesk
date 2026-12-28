import { Priority } from './Badges.jsx';
import { formatRelativeAge } from '../services/activity.js';

const SEGMENTS = [
  ['Open', 'bg-accent', 'hover:border-accent/40'],
  ['In Progress', 'bg-amber-500', 'hover:border-amber-500/40'],
  ['Resolved', 'bg-emerald-600', 'hover:border-emerald-600/40'],
];

export default function Insights({ tickets, activeStatus = '', onFilterStatus, onOpen }) {
  const total = tickets.length;
  const unresolved = tickets.filter((t) => t.status !== 'Resolved');
  // Longest-waiting first.
  const urgent = unresolved
    .filter((t) => t.priority === 'High')
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const resolvedShare = total ? Math.round(((total - unresolved.length) / total) * 100) : 0;
  const count = (key, value) => tickets.filter((t) => t[key] === value).length;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgb(20_27_46/0.04)]">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">Ticket pulse</h2>
          {total > 0 && (
            <span className="font-mono text-xs font-semibold tabular-nums text-done">{resolvedShare}% resolved</span>
          )}
        </div>
        <p className="mt-1 text-sm text-muted">
          {!total
            ? 'Create a ticket to see the pulse of your queue.'
            : unresolved.length
              ? `${unresolved.length} ${unresolved.length === 1 ? 'ticket is' : 'tickets are'} awaiting resolution.`
              : 'Every ticket in the queue is resolved.'}
        </p>
        <div
          className="mt-4 flex h-3 overflow-hidden rounded-full bg-paper"
          role="img"
          aria-label={SEGMENTS.map(([s]) => `${count('status', s)} ${s}`).join(', ')}
        >
          {SEGMENTS.map(([s, tone]) => (
            <span
              key={s}
              className={`${tone} transition-all duration-500`}
              style={{ width: total ? `${(count('status', s) / total) * 100}%` : 0 }}
            />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {SEGMENTS.map(([s, tone, hoverBorder]) => {
            const active = activeStatus === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => onFilterStatus?.(active ? '' : s)}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${hoverBorder} ${
                  active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:bg-paper'
                }`}
              >
                <span className={`size-2 rounded-full ${active ? 'bg-white' : tone}`} aria-hidden="true" />
                {s}
                <span className="tabular-nums opacity-75">{count('status', s)}</span>
              </button>
            );
          })}
        </div>
        <ul className="mt-4 flex flex-wrap gap-5 border-t border-line pt-4">
          {['High', 'Medium', 'Low'].map((p) => (
            <li key={p} className="flex items-center gap-2 text-sm tabular-nums">
              <Priority level={p} /> <span className="font-semibold text-ink">{count('priority', p)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgb(20_27_46/0.04)]">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">Attention needed</h2>
          {urgent.length > 0 && (
            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-urgent ring-1 ring-inset ring-urgent/20">
              {urgent.length} urgent
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-muted">
          {urgent.length ? 'Unresolved high-priority tickets, longest waiting first.' : 'No unresolved high-priority tickets.'}
        </p>
        {urgent.length > 0 ? (
          <ul className="mt-3 max-h-40 space-y-1.5 overflow-auto pr-1">
            {urgent.map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => onOpen(t.id)}
                  className="group flex w-full items-center justify-between gap-3 rounded-lg border border-line border-l-4 border-l-urgent bg-white px-3 py-2 text-left text-sm transition-colors hover:bg-rose-50/70"
                >
                  <span className="min-w-0 truncate font-semibold text-ink">
                    <span className="mr-1.5 font-mono text-xs font-normal text-muted">#{t.id}</span>
                    {t.title}
                  </span>
                  <span className="shrink-0 font-mono text-xs font-semibold text-urgent">
                    {formatRelativeAge(t.createdAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-line bg-paper/60 px-4 py-5 text-center text-sm text-muted">
            All clear — no high-priority bottlenecks right now.
          </div>
        )}
      </section>
    </div>
  );
}
