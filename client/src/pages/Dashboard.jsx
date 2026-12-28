import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTickets } from '../hooks/useTickets.js';
import { StatusBadge, Priority, formatDate } from '../components/Badges.jsx';
import CreateTicket from '../components/CreateTicket.jsx';
import TicketDetails from '../components/TicketDetails.jsx';
import Insights from '../components/Insights.jsx';
import SpeedNumber from '../effects/SpeedNumber.jsx';

const STATUSES = ['Open', 'In Progress', 'Resolved'];

export default function Dashboard() {
  const [params, setParams] = useSearchParams();
  const status = STATUSES.includes(params.get('status')) ? params.get('status') : '';
  const selected = params.get('ticket');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('newest');
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState('');
  const { tickets, all, loading, error, reload } = useTickets(status, q.trim(), sort);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Filter and open ticket live in the URL, so refresh and Back behave.
  const setParam = (key, value) => {
    const next = new URLSearchParams(window.location.search); // never stale, even between renders
    if (value) next.set(key, value); else next.delete(key);
    setParams(next);
  };
  const changed = (message) => { if (message) setToast(message); reload(); };
  const count = (s) => all.filter((t) => t.status === s).length;
  const views = [['', 'All tickets', all.length], ...STATUSES.map((s) => [s, s, count(s)])];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="bg-ink p-4 text-white lg:sticky lg:top-0 lg:h-dvh">
        <Link to="/" className="font-display text-xl font-bold">ResolveDesk</Link>
        <nav aria-label="Ticket views" className="mt-4 flex gap-1 overflow-x-auto lg:mt-8 lg:flex-col">
          <button onClick={() => { setParam('status', ''); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hidden rounded-lg px-3 py-2 text-left text-sm text-white/70 hover:bg-white/10 lg:block">Dashboard</button>
          {views.map(([value, label, n]) => (
            <button key={label} onClick={() => setParam('status', value)} aria-current={status === value ? 'page' : undefined}
              className="flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10 aria-[current=page]:bg-white/15 aria-[current=page]:text-white">
              {label}<span className="tabular-nums">{n}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 space-y-6 p-4 sm:p-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Support overview</h1>
            <p className="text-muted">What is waiting, and what to pick up next.</p>
          </div>
          <button className="btn-primary" onClick={() => setCreating(true)}>Create ticket</button>
        </header>

        {error && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 p-4 text-urgent">
            {error}<button className="btn-quiet" onClick={reload}>Retry</button>
          </div>
        )}

        <dl className="grid grid-cols-2 divide-line rounded-xl border border-line bg-white md:grid-cols-4 md:divide-x">
          {[['Total', all.length], ...STATUSES.map((s) => [s, count(s)])].map(([label, n]) => (
            <div key={label} className="p-5">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="font-display text-4xl font-bold"><SpeedNumber value={n} /></dd>
            </div>
          ))}
        </dl>

        <Insights tickets={all} onOpen={(id) => setParam('ticket', id)} />

        <section className="rounded-xl border border-line bg-white" aria-busy={loading}>
          <div className="grid gap-2 border-b border-line p-4 sm:grid-cols-[1fr_auto_auto]">
            <input id="search-tickets" name="q" type="search" aria-label="Search by title" placeholder="Search by title" className="field" maxLength={150} value={q} onChange={(e) => setQ(e.target.value)} />
            <select id="filter-status" name="status" aria-label="Filter by status" className="field" value={status} onChange={(e) => setParam('status', e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select id="sort-tickets" name="sort" aria-label="Sort" className="field" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
          {loading && <p role="status" className="px-4 py-2 text-sm text-muted">Loading tickets…</p>}
          {!loading && !error && !tickets.length && (
            <p className="p-10 text-center text-muted">
              {all.length ? 'No tickets match. Clear the search or choose another status.' : 'No tickets yet. Choose Create ticket to add the first one.'}
            </p>
          )}
          <ul className="divide-y divide-line">
            {tickets.map((t) => (
              <li key={t.id}>
                <button onClick={() => setParam('ticket', t.id)} className="grid w-full items-center gap-2 px-4 py-4 text-left hover:bg-paper sm:grid-cols-[1fr_6rem_7rem_7rem]">
                  <span className="truncate font-semibold">{t.title}</span>
                  <Priority level={t.priority} />
                  <span><StatusBadge status={t.status} /></span>
                  <span className="text-sm text-muted sm:text-right">{formatDate(t.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {creating && <CreateTicket onClose={() => setCreating(false)} onCreated={() => { setCreating(false); changed('Ticket created'); }} />}
      {selected && <TicketDetails id={selected} onClose={() => setParam('ticket', '')} onChanged={changed} />}
      <div role="status" className="fixed bottom-4 left-1/2 -translate-x-1/2">
        {toast && <p className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white shadow-lg">{toast}</p>}
      </div>
    </div>
  );
}
