const STATUS = {
  Open: 'bg-accent/10 text-accent ring-1 ring-inset ring-accent/20',
  'In Progress': 'bg-amber-50 text-wait ring-1 ring-inset ring-amber-500/25',
  Resolved: 'bg-emerald-50 text-done ring-1 ring-inset ring-emerald-600/25',
};
const STATUS_DOT = {
  Open: 'bg-accent',
  'In Progress': 'bg-amber-500',
  Resolved: 'bg-emerald-600',
};
const PRIORITY = { Low: ['text-muted', 1], Medium: ['text-wait', 2], High: ['text-urgent', 3] };
export const PRIORITY_RAIL = { Low: 'bg-slate-300', Medium: 'bg-amber-500', High: 'bg-urgent' };

export const StatusBadge = ({ status }) => (
  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[status]}`}>
    <span className={`size-1.5 rounded-full ${STATUS_DOT[status]}`} aria-hidden="true" />
    {status}
  </span>
);

// Bar height and count carry the priority, so it does not rely on colour alone.
export function Priority({ level }) {
  const [tone, bars] = PRIORITY[level];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${tone}`}>
      <span className="flex items-end gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`w-1 rounded-sm bg-current ${n > bars ? 'opacity-20' : ''}`} style={{ height: 4 + n * 3 }} />
        ))}
      </span>
      {level}
    </span>
  );
}

export const formatDate = (iso, withTime = false) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    ...(withTime && { hour: 'numeric', minute: '2-digit' }),
  });
