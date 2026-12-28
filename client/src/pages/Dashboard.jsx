import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTickets } from '../hooks/useTickets.js';
import { StatusBadge, Priority, PRIORITY_RAIL, formatDate } from '../components/Badges.jsx';
import CreateTicket from '../components/CreateTicket.jsx';
import TicketDetails from '../components/TicketDetails.jsx';
import Insights from '../components/Insights.jsx';
import SpeedNumber from '../effects/SpeedNumber.jsx';
import {
  formatRelativeAge,
  getPrefs,
  getRecentIds,
  getResolvedToday,
  pickNextUpTicket,
  savePrefs,
} from '../services/activity.js';

const STATUSES = ['Open', 'In Progress', 'Resolved'];

export default function Dashboard() {
  const [params, setParams] = useSearchParams();
  const status = STATUSES.includes(params.get('status')) ? params.get('status') : '';
  const selected = params.get('ticket');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState(() => (getPrefs().sort === 'oldest' ? 'oldest' : 'newest'));
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState('');
  const [recentIds, setRecentIds] = useState(() => getRecentIds());
  const [resolvedToday, setResolvedToday] = useState(() => getResolvedToday());
  const searchRef = useRef(null);
  const { tickets, all, loading, error, reload } = useTickets(status, q.trim(), sort);

  useEffect(() => {
    savePrefs({ sort });
  }, [sort]);

  useEffect(() => {
    setRecentIds(getRecentIds());
    setResolvedToday(getResolvedToday());
  }, [selected, all]);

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

  const nextUp = useMemo(() => pickNextUpTicket(all, recentIds), [all, recentIds]);
  const recentTickets = useMemo(() => {
    const byId = new Map(all.map((t) => [t.id, t]));
    return recentIds.map((id) => byId.get(id)).filter(Boolean);
  }, [all, recentIds]);

  // Keyboard-first workflow: `/` searches, `n` creates, `Shift+N` opens next urgent ticket.
  useEffect(() => {
    const onKey = (e) => {
      if (creating || selected) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'n') {
        e.preventDefault();
        setCreating(true);
      } else if (e.key === 'N' && nextUp) {
        e.preventDefault();
        setParam('ticket', nextUp.ticket.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [creating, selected, nextUp]);

  const changed = (message) => {
    if (message) setToast(message);
    setResolvedToday(getResolvedToday());
    reload();
  };
  const count = (s) => all.filter((t) => t.status === s).length;
  const views = [['', 'All tickets', all.length], ...STATUSES.map((s) => [s, s, count(s)])];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="flex flex-col bg-ink p-4 text-white lg:sticky lg:top-0 lg:h-dvh lg:p-5">
        <div className="flex items-center justify-between lg:block">
          <Link to="/" className="font-display text-xl font-bold tracking-tight">ResolveDesk</Link>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white/80 lg:mt-2 lg:inline-block">
            {resolvedToday} resolved today
          </span>
        </div>

        <nav aria-label="Ticket views" className="mt-4 flex gap-1 overflow-x-auto lg:mt-8 lg:flex-col">
          {views.map(([value, label, n]) => (
            <button
              key={label}
              onClick={() => setParam('status', value)}
              aria-current={status === value ? 'page' : undefined}
              className="flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white aria-[current=page]:bg-white/15 aria-[current=page]:text-white"
            >
              <span>{label}</span>
              <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px] tabular-nums">{n}</span>
            </button>
          ))}
        </nav>

        <div className="mt-auto hidden space-y-2 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/70 lg:block">
          <p className="font-semibold text-white/90">Shortcuts</p>
          <div className="flex items-center justify-between"><span>New ticket</span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">N</kbd></div>
          <div className="flex items-center justify-between"><span>Search queue</span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">/</kbd></div>
          <div className="flex items-center justify-between"><span>Pick up next</span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">Shift+N</kbd></div>
        </div>
      </aside>

      <main className="grid-surface min-w-0 space-y-6 p-4 sm:p-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">Support overview</h1>
            <p className="mt-1 text-sm text-muted sm:text-base">What is waiting, and what to pick up next.</p>
          </div>
          <button className="btn-primary" onClick={() => setCreating(true)}>
            Create ticket
            <span className="hidden rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px] sm:inline">N</span>
          </button>
        </header>

        {error && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 p-4 text-sm font-medium text-urgent ring-1 ring-inset ring-urgent/20">
            <span>{error}</span>
            <button className="btn-quiet !py-1.5" onClick={reload}>Retry</button>
          </div>
        )}

        {nextUp && (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink p-5 text-white shadow-lg">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
                Up next · {nextUp.reason}
              </p>
              <h2 className="mt-1 truncate text-lg font-bold sm:text-xl">
                <span className="mr-2 font-mono text-sm font-normal text-white/50">#{nextUp.ticket.id}</span>
                {nextUp.ticket.title}
              </h2>
            </div>
            <button
              onClick={() => setParam('ticket', nextUp.ticket.id)}
              className="btn shrink-0 bg-white text-ink hover:bg-indigo-50"
            >
              Pick up →
            </button>
          </section>
        )}

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-[0_1px_2px_rgb(20_27_46/0.04)] md:grid-cols-4">
          {[
            ['Total', all.length, 'text-ink'],
            ['Open', count('Open'), 'text-accent'],
            ['In Progress', count('In Progress'), 'text-wait'],
            ['Resolved', count('Resolved'), 'text-done'],
          ].map(([label, n, tone]) => (
            <div key={label} className="bg-white p-5">
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</dt>
              <dd className={`mt-1 font-display text-4xl font-bold ${tone}`}>
                <SpeedNumber value={n} />
              </dd>
            </div>
          ))}
        </dl>

        <Insights tickets={all} activeStatus={status} onFilterStatus={(s) => setParam('status', s)} onOpen={(id) => setParam('ticket', id)} />

        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgb(20_27_46/0.04)]" aria-busy={loading}>
          <div className="space-y-3 border-b border-line p-4">
            <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
              <div className="relative">
                <input
                  ref={searchRef}
                  id="search-tickets"
                  name="q"
                  type="search"
                  aria-label="Search by title"
                  placeholder="Search by title…"
                  className="field pr-10"
                  maxLength={150}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <span className="kbd pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" aria-hidden="true">/</span>
              </div>
              <select
                id="filter-status"
                name="status"
                aria-label="Filter by status"
                className="field"
                value={status}
                onChange={(e) => setParam('status', e.target.value)}
              >
                <option value="">All statuses</option>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <select
                id="sort-tickets"
                name="sort"
                aria-label="Sort"
                className="field"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </div>

            {recentTickets.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-muted">Recently viewed:</span>
                {recentTickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setParam('ticket', t.id)}
                    className="inline-flex max-w-[14rem] items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-1 font-medium text-ink transition-colors hover:border-accent/40 hover:bg-white"
                  >
                    <span className="font-mono text-[10px] text-muted">#{t.id}</span>
                    <span className="truncate">{t.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading && (
            <div role="status" className="divide-y divide-line" aria-label="Loading tickets">
              {[0, 1, 2].map((i) => (
                <div key={i} className="grid gap-3 px-4 py-4 sm:grid-cols-[1fr_6rem_7.5rem_7rem]">
                  <div className="skeleton h-5 w-2/3 rounded" />
                  <div className="skeleton h-4 w-16 rounded" />
                  <div className="skeleton h-6 w-24 rounded-full" />
                  <div className="skeleton h-4 w-20 rounded sm:ml-auto" />
                </div>
              ))}
            </div>
          )}

          {!loading && !error && !tickets.length && (
            <div className="p-12 text-center">
              <p className="font-display text-lg font-bold text-ink">
                {all.length ? 'No matching tickets' : 'Your queue is clean'}
              </p>
              <p className="mt-1 text-sm text-muted">
                {all.length ? 'Try clearing your search term or switching the status filter.' : 'Create the first ticket to start tracking support work.'}
              </p>
              <div className="mt-5 flex justify-center gap-2">
                {all.length ? (
                  <button className="btn-quiet" onClick={() => { setQ(''); setParam('status', ''); }}>Clear filters</button>
                ) : (
                  <button className="btn-primary" onClick={() => setCreating(true)}>Create first ticket</button>
                )}
              </div>
            </div>
          )}

          {!loading && tickets.length > 0 && (
            <ul className="divide-y divide-line">
              {tickets.map((t) => (
                <li key={t.id}>
                  <button
                    onClick={() => setParam('ticket', t.id)}
                    className="group relative grid w-full items-center gap-2 py-4 pl-5 pr-4 text-left transition-colors hover:bg-paper/80 sm:grid-cols-[1fr_6rem_7.5rem_7rem]"
                  >
                    <span className={`absolute inset-y-2 left-1.5 w-1 rounded-full ${PRIORITY_RAIL[t.priority]}`} aria-hidden="true" />
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="shrink-0 font-mono text-xs text-muted">#{t.id}</span>
                      <span className="truncate font-semibold text-ink group-hover:text-accent">{t.title}</span>
                    </span>
                    <Priority level={t.priority} />
                    <span><StatusBadge status={t.status} /></span>
                    <span className="flex items-center gap-1.5 text-xs text-muted sm:justify-end sm:text-sm">
                      <span className="tabular-nums">{formatDate(t.createdAt)}</span>
                      <span className="hidden font-mono text-[11px] text-muted/70 sm:inline">· {formatRelativeAge(t.createdAt)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {creating && <CreateTicket onClose={() => setCreating(false)} onCreated={() => { setCreating(false); changed('Ticket created'); }} />}
      {selected && <TicketDetails id={selected} onClose={() => setParam('ticket', '')} onChanged={changed} />}
      <div role="status" aria-live="polite" className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2">
        {toast && <p className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white shadow-xl">{toast}</p>}
      </div>
    </div>
  );
}
