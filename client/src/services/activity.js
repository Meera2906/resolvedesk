// Client-side behavioral memory (localStorage). Zero backend or DB schema changes.
const KEYS = {
  recent: 'resolvedesk:recent:v1',
  prefs: 'resolvedesk:prefs:v1',
  resolved: 'resolvedesk:resolved:v1',
  notes: 'resolvedesk:notes:v1',
};

const read = (key, fallback) => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const write = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy-mode errors.
  }
};

const todayKey = () => new Date().toISOString().slice(0, 10);

export function getPrefs() {
  return read(KEYS.prefs, { sort: 'newest' });
}

export function savePrefs(partial) {
  write(KEYS.prefs, { ...getPrefs(), ...partial });
}

export function getRecentIds() {
  const items = read(KEYS.recent, []);
  return Array.isArray(items) ? items : [];
}

export function recordViewedTicket(id) {
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return;
  const next = [numericId, ...getRecentIds().filter((x) => x !== numericId)].slice(0, 5);
  write(KEYS.recent, next);
}

export function getResolvedToday() {
  const log = read(KEYS.resolved, {});
  return Number(log[todayKey()]) || 0;
}

export function recordResolvedToday() {
  const log = read(KEYS.resolved, {});
  const key = todayKey();
  write(KEYS.resolved, { [key]: (Number(log[key]) || 0) + 1 });
}

export function getTicketNotes(id) {
  const all = read(KEYS.notes, {});
  const list = all[String(id)];
  return Array.isArray(list) ? list : [];
}

export function addTicketNote(id, status, text) {
  const trimmed = text.trim();
  if (!trimmed) return getTicketNotes(id);
  const all = read(KEYS.notes, {});
  const key = String(id);
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    status,
    text: trimmed.slice(0, 500),
    createdAt: new Date().toISOString(),
  };
  all[key] = [entry, ...(Array.isArray(all[key]) ? all[key] : [])].slice(0, 20);
  write(KEYS.notes, all);
  return all[key];
}

export function deleteTicketNotes(id) {
  const all = read(KEYS.notes, {});
  delete all[String(id)];
  write(KEYS.notes, all);
}

const PRIORITY_WEIGHT = { High: 100, Medium: 40, Low: 10 };

export function formatRelativeAge(iso) {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

// Ranks unresolved tickets by priority, waiting status, age, and recent user views.
export function pickNextUpTicket(tickets, recentIds = []) {
  const unresolved = tickets.filter((t) => t.status !== 'Resolved');
  if (!unresolved.length) return null;

  const recentRank = new Map(recentIds.map((id, i) => [id, recentIds.length - i]));
  const scored = unresolved.map((ticket) => {
    const priorityScore = PRIORITY_WEIGHT[ticket.priority] ?? 10;
    const waitingBonus = ticket.status === 'Open' ? 25 : 0;
    const ageHours = Math.max(0, (Date.now() - new Date(ticket.createdAt).getTime()) / 3600000);
    const ageBonus = Math.min(ageHours * 1.5, 60);
    // Slightly de-prioritize the ticket the user just opened if another urgent ticket exists.
    const recentlyViewedPenalty = recentRank.has(ticket.id) ? recentRank.get(ticket.id) * 4 : 0;
    const score = priorityScore + waitingBonus + ageBonus - recentlyViewedPenalty;

    const reasons = [`${ticket.priority} priority`, ticket.status === 'Open' ? 'unclaimed' : 'in progress'];
    const age = formatRelativeAge(ticket.createdAt);
    if (age !== 'just now') reasons.push(`waiting ${age}`);
    return { ticket, score, reason: reasons.join(' · ') };
  });

  scored.sort((a, b) => b.score - a.score || a.ticket.id - b.ticket.id);
  return scored[0];
}
