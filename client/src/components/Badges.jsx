const STATUS = {
  Open: 'bg-accent/10 text-accent',
  'In Progress': 'bg-amber-100 text-wait',
  Resolved: 'bg-emerald-100 text-done',
};
const PRIORITY = { Low: ['text-muted', 1], Medium: ['text-wait', 2], High: ['text-urgent', 3] };

export const StatusBadge = ({ status }) => (
  <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[status]}`}>{status}</span>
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
