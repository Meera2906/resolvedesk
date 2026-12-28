import { Link } from 'react-router-dom';
import { useTickets } from '../hooks/useTickets.js';
import { StatusBadge, Priority } from '../components/Badges.jsx';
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
  { title: 'Filter', body: 'Show only Open, In Progress or Resolved work.', bg: '#fff', fg: '#141b2e' },
  { title: 'Search', body: 'Find a ticket by any part of its title.', bg: '#141b2e', fg: '#fff' },
  { title: 'Track', body: 'See when each ticket was created and last changed.', bg: '#f6e7c8', fg: '#141b2e' },
  { title: 'Attention', body: 'Unresolved high-priority tickets sit in their own list, oldest first.', bg: '#b92a46', fg: '#fff' },
  { title: 'Pulse', body: 'One bar shows how much of the queue is still waiting.', bg: '#d8efe3', fg: '#141b2e' },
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
            <span className="font-display text-xl font-bold">ResolveDesk</span>
            <Link to="/app" className="btn border border-white/30 hover:bg-white/10">Open dashboard</Link>
          </nav>
          <div className="grid items-center gap-12 py-16 lg:grid-cols-[1.2fr_1fr] lg:py-28">
            <div>
              <h1 className="text-[clamp(2.6rem,7vw,5.2rem)] font-bold leading-[1.02]">
                Every problem,<br /><TextMorph words={WORDS} />.
              </h1>
              <p className="mt-6 max-w-lg text-lg text-white/80">A small, fast support desk. Log an issue, set its priority, and follow it until it is fixed.</p>
              <Link to="/app" className="btn mt-8 bg-white !px-6 !py-3 text-ink hover:bg-white/90">Open the queue</Link>
            </div>
            <div className="rounded-2xl bg-white p-5 text-ink shadow-2xl">
              <h2 className="flex items-baseline justify-between text-lg font-bold">
                Live queue
                {!loading && !error && <span className="text-sm font-normal text-muted"><SpeedNumber value={waiting} /> waiting</span>}
              </h2>
              {loading && <p className="py-8 text-sm text-muted">Loading the queue…</p>}
              {error && <p role="alert" className="py-8 text-sm text-urgent">{error}</p>}
              {!loading && !error && !all.length && <p className="py-8 text-sm text-muted">The queue is empty. Open the dashboard to log the first ticket.</p>}
              <ul className="mt-2 divide-y divide-line">
                {!error && all.slice(0, 4).map((t) => (
                  <li key={t.id}>
                    <Link to={`/app?ticket=${t.id}`} className="block py-3 hover:bg-paper">
                      <span className="block truncate font-semibold">{t.title}</span>
                      <span className="mt-1 flex items-center justify-between"><Priority level={t.priority} /><StatusBadge status={t.status} /></span>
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
        <Link to="/app" className="btn-primary">Open dashboard</Link>
      </footer>
    </>
  );
}
