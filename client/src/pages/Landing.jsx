import { Link } from 'react-router-dom';
import { useTickets } from '../hooks/useTickets.js';
import { StatusBadge, Priority, PRIORITY_RAIL } from '../components/Badges.jsx';
import { formatRelativeAge } from '../services/activity.js';
import SpectralClouds from '../effects/SpectralClouds.jsx';
import TextMorph from '../effects/TextMorph.jsx';
import BlurHighlight from '../effects/BlurHighlight.jsx';
import CylinderText from '../effects/CylinderText.jsx';
import SpeedNumber from '../effects/SpeedNumber.jsx';
import CircleGallery from '../effects/CircleGallery.jsx';

const WORDS = ['reported', 'resolved', 'recorded'];
const LINES = ['A problem is reported.', 'It lands in the queue as Open.', 'Someone picks it up.', 'It moves to In Progress.', 'Then it is Resolved.'];
const TOUR = [
  { title: 'Create', body: 'A title, a description and a priority. Every new ticket starts as Open.', bg: '#3d49d6', fg: '#fff' },
  { title: 'Next-Up', body: 'Smart triage surfaces the most urgent waiting ticket automatically.', bg: '#141b2e', fg: '#fff' },
  { title: 'Filter', body: 'Show only Open, In Progress or Resolved work — or click pulse chips.', bg: '#fff', fg: '#141b2e' },
  { title: 'Search', body: 'Press / and find a ticket by any part of its title instantly.', bg: '#f6e7c8', fg: '#141b2e' },
  { title: 'Attention', body: 'Unresolved high-priority tickets sit in their own list, oldest first.', bg: '#b92a46', fg: '#fff' },
  { title: 'Notes', body: 'Attach optional local notes when moving a ticket to In Progress or Resolved.', bg: '#d8efe3', fg: '#141b2e' },
];

export default function Landing() {
  const { all, loading, error } = useTickets('', '', 'newest');
  const waiting = all.filter((t) => t.status !== 'Resolved').length;

  return (
    <>
      <section className="relative overflow-hidden bg-ink text-white">
        <SpectralClouds />
        <div className="relative mx-auto max-w-6xl px-5">
          <nav className="flex items-center justify-between py-5">
            <span className="font-display text-xl font-bold tracking-tight">ResolveDesk</span>
            <Link to="/app" className="btn border border-white/30 bg-white/5 backdrop-blur-xs hover:bg-white/15">
              Open dashboard →
            </Link>
          </nav>
          <div className="grid items-center gap-12 py-16 lg:grid-cols-[1.2fr_1fr] lg:py-28">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-xs text-white/85 backdrop-blur-xs">
                <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
                Live SQLite-backed support queue
              </p>
              <h1 className="text-[clamp(2.6rem,7vw,5.2rem)] font-bold leading-[1.02]">
                Every problem,<br /><TextMorph words={WORDS} />.
              </h1>
              <p className="mt-6 max-w-lg text-lg text-white/80">
                A fast, keyboard-friendly support desk. Log an issue, let triage spotlight what matters most, and follow every ticket until it is resolved.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/app" className="btn bg-white !px-6 !py-3 text-ink shadow-lg hover:bg-white/90">
                  Open the queue →
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white p-5 text-ink shadow-2xl">
              <h2 className="flex items-baseline justify-between text-lg font-bold">
                <span>Live queue</span>
                {!loading && !error && (
                  <span className="font-mono text-xs font-semibold text-muted">
                    <SpeedNumber value={waiting} /> waiting
                  </span>
                )}
              </h2>
              {loading && (
                <div className="mt-3 space-y-3 py-2">
                  <div className="skeleton h-12 rounded-lg" />
                  <div className="skeleton h-12 rounded-lg" />
                </div>
              )}
              {error && <p role="alert" className="py-8 text-sm text-urgent">{error}</p>}
              {!loading && !error && !all.length && (
                <p className="py-8 text-sm text-muted">The queue is empty. Open the dashboard to log the first ticket.</p>
              )}
              <ul className="mt-3 space-y-2">
                {!error && all.slice(0, 4).map((t) => (
                  <li key={t.id}>
                    <Link
                      to={`/app?ticket=${t.id}`}
                      className="relative block rounded-xl border border-line py-3 pl-4 pr-3 transition-all hover:border-accent/40 hover:bg-paper/70"
                    >
                      <span className={`absolute inset-y-2 left-1.5 w-1 rounded-full ${PRIORITY_RAIL[t.priority]}`} aria-hidden="true" />
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-semibold">
                          <span className="mr-1.5 font-mono text-xs font-normal text-muted">#{t.id}</span>
                          {t.title}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-muted">{formatRelativeAge(t.createdAt)}</span>
                      </div>
                      <span className="mt-1.5 flex items-center justify-between">
                        <Priority level={t.priority} />
                        <StatusBadge status={t.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-28">
        <BlurHighlight
          className="font-display text-[clamp(1.5rem,3.5vw,2.5rem)] leading-snug"
          text="A support queue should tell you what to do next. ResolveDesk keeps every issue in one place, puts unresolved high-priority work in front of you, and records when each ticket last changed."
          highlights={['what to do next', 'unresolved high-priority work', 'when each ticket last changed']}
        />
      </section>

      <CylinderText lines={LINES} />

      <section className="pt-24">
        <h2 className="px-5 text-center text-4xl font-bold">What you can do</h2>
        <p className="mt-2 px-5 text-center text-muted">Drag the wheel to look around.</p>
        <CircleGallery items={TOUR} />
      </section>

      <footer className="border-t border-line px-5 py-10 text-center">
        <Link to="/app" className="btn-primary !px-6 !py-3">Open dashboard →</Link>
      </footer>
    </>
  );
}
