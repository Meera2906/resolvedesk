import { useEffect, useRef, useState } from 'react';
import Modal from './Modal.jsx';
import { StatusBadge, Priority, PRIORITY_RAIL, formatDate } from './Badges.jsx';
import { getTicket, updateStatus, deleteTicket } from '../services/api.js';
import {
  addTicketNote,
  deleteTicketNotes,
  formatRelativeAge,
  getTicketNotes,
  recordResolvedToday,
  recordViewedTicket,
} from '../services/activity.js';

export default function TicketDetails({ id, onClose, onChanged }) {
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pendingStatus, setPendingStatus] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [notes, setNotes] = useState([]);
  const inFlight = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setTicket(null);
    setError('');
    setNotice('');
    setConfirming(false);
    setPendingStatus(null);
    setNoteText('');
    setNotes(getTicketNotes(id));
    getTicket(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setTicket(data);
          recordViewedTicket(data.id);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted && e.name !== 'AbortError') setError(e.message);
      });
    return () => controller.abort();
  }, [id]);

  async function run(action, after) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      after(await action());
    } catch (e) {
      setError(e.message);
      if (e.status === 404) {
        setTicket(null);
        onChanged();
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const commitStatus = (status, optionalNote = '') =>
    run(
      () => updateStatus(id, status),
      (updated) => {
        setTicket(updated);
        if (optionalNote.trim()) {
          setNotes(addTicketNote(id, status, optionalNote));
        }
        if (status === 'Resolved' && ticket?.status !== 'Resolved') {
          recordResolvedToday();
        }
        setPendingStatus(null);
        setNoteText('');
        setNotice(`Status updated to ${status}`);
        onChanged(`Status changed to ${status}`);
      },
    );

  const handleStatusClick = (status) => {
    if (!ticket || ticket.status === status || busy) return;
    if (status === 'In Progress' || status === 'Resolved') {
      setPendingStatus(status);
      setNoteText('');
      setNotice('');
      return;
    }
    commitStatus(status);
  };

  const remove = () =>
    run(
      () => deleteTicket(id),
      () => {
        deleteTicketNotes(id);
        onChanged('Ticket deleted');
        onClose();
      },
    );

  return (
    <Modal title={`Ticket #${id}`} onClose={onClose} drawer>
      {error && <p role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-urgent ring-1 ring-inset ring-urgent/20">{error}</p>}
      {!ticket && !error && (
        <div className="space-y-4" aria-busy="true">
          <div className="skeleton h-8 w-3/4 rounded-lg" />
          <div className="skeleton h-5 w-1/3 rounded-full" />
          <div className="skeleton h-28 w-full rounded-xl" />
        </div>
      )}
      {ticket && (
        <div className="space-y-6">
          <div className="relative pl-4">
            <span className={`absolute inset-y-0 left-0 w-1 rounded-full ${PRIORITY_RAIL[ticket.priority]}`} aria-hidden="true" />
            <h3 className="break-words text-2xl font-bold leading-snug">{ticket.title}</h3>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <StatusBadge status={ticket.status} />
              <Priority level={ticket.priority} />
              <span className="rounded-full bg-paper px-2.5 py-0.5 font-mono text-xs text-muted">
                {formatRelativeAge(ticket.createdAt)} old
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-paper/60 p-4">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Description</p>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{ticket.description}</p>
          </div>

          <dl className="grid grid-cols-2 gap-4 rounded-xl border border-line bg-white p-4 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Created</dt>
              <dd className="mt-1 font-semibold tabular-nums">{formatDate(ticket.createdAt, true)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Updated</dt>
              <dd className="mt-1 font-semibold tabular-nums">{formatDate(ticket.updatedAt, true)}</dd>
            </div>
          </dl>

          <section className="space-y-3">
            <p className="text-sm font-semibold">Update status</p>
            <div className="grid grid-cols-3 gap-2">
              {['Open', 'In Progress', 'Resolved'].map((status) => {
                const isCurrent = ticket.status === status;
                const isPending = pendingStatus === status;
                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={isCurrent}
                    disabled={busy}
                    onClick={() => handleStatusClick(status)}
                    className={`btn border !px-2 text-xs sm:text-sm ${
                      isCurrent
                        ? 'border-ink bg-ink text-white'
                        : isPending
                          ? 'border-accent bg-accent/10 text-accent ring-1 ring-accent'
                          : 'border-line bg-white text-ink hover:bg-paper'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>

            {pendingStatus && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitStatus(pendingStatus, noteText);
                }}
                className="space-y-3 rounded-xl border border-accent/30 bg-accent/5 p-4"
              >
                <div>
                  <label htmlFor="status-note" className="block text-sm font-semibold text-ink">
                    Note for {pendingStatus} <span className="font-normal text-muted">(optional)</span>
                  </label>
                  <p className="mt-0.5 text-xs text-muted">Saved locally in this browser. Does not alter the database schema or API contract.</p>
                  <textarea
                    id="status-note"
                    name="statusNote"
                    rows={3}
                    maxLength={500}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder={
                      pendingStatus === 'In Progress'
                        ? 'What are you investigating or waiting on?'
                        : 'Brief summary of how this issue was resolved…'
                    }
                    className="field mt-2"
                    autoFocus
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" className="btn-quiet !py-1.5" disabled={busy} onClick={() => setPendingStatus(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary !py-1.5" disabled={busy}>
                    {busy ? 'Saving…' : `Move to ${pendingStatus}`}
                  </button>
                </div>
              </form>
            )}

            {notice && (
              <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-done ring-1 ring-inset ring-emerald-600/20">
                {notice}
              </p>
            )}
          </section>

          {notes.length > 0 && (
            <section className="space-y-2 border-t border-line pt-5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">Local status notes</h4>
              <ul className="space-y-2">
                {notes.map((entry) => (
                  <li key={entry.id} className="rounded-xl border border-line bg-paper/70 p-3 text-sm">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <StatusBadge status={entry.status} />
                      <span className="font-mono text-[11px] text-muted">{formatDate(entry.createdAt, true)}</span>
                    </div>
                    <p className="whitespace-pre-wrap break-words text-ink">{entry.text}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="border-t border-line pt-4">
            {confirming ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-rose-50 p-3 text-sm ring-1 ring-inset ring-urgent/20">
                <span className="font-medium text-urgent">Delete this ticket permanently?</span>
                <button className="btn bg-urgent !py-1.5 text-white hover:bg-rose-800" disabled={busy} onClick={remove}>Delete</button>
                <button className="btn-quiet !py-1.5" onClick={() => setConfirming(false)}>Keep</button>
              </div>
            ) : (
              <button className="text-sm font-semibold text-urgent underline underline-offset-4 hover:text-rose-800" onClick={() => setConfirming(true)}>
                Delete ticket
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
