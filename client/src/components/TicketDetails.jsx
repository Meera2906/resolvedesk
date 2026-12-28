import { useEffect, useRef, useState } from 'react';
import Modal from './Modal.jsx';
import { StatusBadge, Priority, formatDate } from './Badges.jsx';
import { getTicket, updateStatus, deleteTicket } from '../services/api.js';

export default function TicketDetails({ id, onClose, onChanged }) {
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setTicket(null);
    setError('');
    setConfirming(false);
    getTicket(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setTicket(data);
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
    try {
      after(await action());
    } catch (e) {
      setError(e.message);
      if (e.status === 404) { setTicket(null); onChanged(); }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const change = (status) =>
    run(() => updateStatus(id, status), (updated) => { setTicket(updated); onChanged(`Status changed to ${status}`); });
  const remove = () => run(() => deleteTicket(id), () => { onChanged('Ticket deleted'); onClose(); });

  return (
    <Modal title={`Ticket #${id}`} onClose={onClose} drawer>
      {error && <p role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-urgent">{error}</p>}
      {!ticket && !error && <p className="text-muted">Loading ticket…</p>}
      {ticket && (
        <div className="space-y-6">
          <div>
            <h3 className="text-2xl font-bold break-words">{ticket.title}</h3>
            <div className="mt-3 flex items-center gap-4"><StatusBadge status={ticket.status} /><Priority level={ticket.priority} /></div>
          </div>
          <p className="whitespace-pre-wrap break-words leading-relaxed">{ticket.description}</p>
          <dl className="grid grid-cols-2 gap-4 border-y border-line py-4 text-sm">
            <div><dt className="text-muted">Created</dt><dd className="font-semibold">{formatDate(ticket.createdAt, true)}</dd></div>
            <div><dt className="text-muted">Updated</dt><dd className="font-semibold">{formatDate(ticket.updatedAt, true)}</dd></div>
          </dl>
          <div>
            <p className="mb-2 text-sm font-semibold">Update status</p>
            <div className="grid grid-cols-3 gap-2">
              {['Open', 'In Progress', 'Resolved'].map((status) => (
                <button key={status} aria-pressed={ticket.status === status} disabled={busy}
                  onClick={() => ticket.status !== status && change(status)}
                  className="btn border border-line !px-2 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">
                  {status}
                </button>
              ))}
            </div>
          </div>
          {confirming ? (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span>Delete this ticket permanently?</span>
              <button className="btn bg-urgent text-white" disabled={busy} onClick={remove}>Delete</button>
              <button className="btn-quiet" onClick={() => setConfirming(false)}>Keep</button>
            </div>
          ) : (
            <button className="text-sm font-semibold text-urgent underline" onClick={() => setConfirming(true)}>Delete ticket</button>
          )}
        </div>
      )}
    </Modal>
  );
}
