import { useRef, useState } from 'react';
import Modal from './Modal.jsx';
import { Priority } from './Badges.jsx';
import { createTicket } from '../services/api.js';

const EMPTY = { title: '', description: '', priority: 'Medium' };

export default function CreateTicket({ onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false); // blocks a double submit before re-render

  const set = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  };

  async function submit(e) {
    e.preventDefault();
    if (inFlight.current) return;
    const found = {};
    if (!form.title.trim()) found.title = 'Title cannot be empty';
    if (!form.description.trim()) found.description = 'Description cannot be empty';
    setErrors(found);
    if (Object.keys(found).length) return;

    inFlight.current = true;
    setSaving(true);
    setFailure('');
    try {
      onCreated(await createTicket(form));
    } catch (error) {
      setErrors(error.errors || {});
      setFailure(error.message);
      inFlight.current = false;
      setSaving(false);
    }
  }

  const descRatio = Math.min(100, (form.description.length / 5000) * 100);
  const problem = (name) => errors[name] && <p id={`${name}-error`} className="mt-1 text-sm text-urgent">{errors[name]}</p>;
  const a11y = (name) => ({
    name,
    id: name,
    value: form[name],
    onChange: set,
    className: 'field',
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] && `${name}-error`,
  });

  return (
    <Modal title="Create ticket" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="text-xs text-muted">
          <span className="text-urgent" aria-hidden="true">*</span> Required fields. New tickets always start as <span className="font-semibold text-ink">Open</span>.
        </p>
        <div>
          <label htmlFor="title" className="mb-1 block text-sm font-semibold">
            Title <span className="text-urgent" aria-hidden="true">*</span>
          </label>
          <input {...a11y('title')} required aria-required="true" maxLength={150} placeholder="What is going wrong?" autoFocus />
          {problem('title')}
        </div>
        <div>
          <label htmlFor="description" className="mb-1 block text-sm font-semibold">
            Description <span className="text-urgent" aria-hidden="true">*</span>
          </label>
          <textarea {...a11y('description')} required aria-required="true" maxLength={5000} rows={5} placeholder="Steps to reproduce, who is affected, since when" />
          <div className="mt-1.5 flex items-center justify-between gap-3">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-paper" aria-hidden="true">
              <div
                className={`h-full transition-all ${descRatio > 90 ? 'bg-urgent' : 'bg-accent/60'}`}
                style={{ width: `${descRatio}%` }}
              />
            </div>
            <p className="shrink-0 font-mono text-[11px] tabular-nums text-muted">{form.description.length} / 5000</p>
          </div>
          {problem('description')}
        </div>
        <fieldset aria-required="true">
          <legend className="mb-1.5 text-sm font-semibold">
            Priority <span className="text-urgent" aria-hidden="true">*</span>
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {['Low', 'Medium', 'High'].map((level) => (
              <label
                key={level}
                className="flex cursor-pointer items-center justify-center rounded-xl border border-line bg-white py-2.5 text-center transition-all hover:border-ink/25 has-checked:border-accent has-checked:bg-accent/5 has-checked:ring-1 has-checked:ring-accent has-focus-visible:outline-2 has-focus-visible:outline-accent"
              >
                <input type="radio" name="priority" value={level} checked={form.priority === level} onChange={set} required className="sr-only" />
                <Priority level={level} />
              </label>
            ))}
          </div>
        </fieldset>
        {failure && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-urgent ring-1 ring-inset ring-urgent/20">{failure}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-quiet" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create ticket'}</button>
        </div>
      </form>
    </Modal>
  );
}
