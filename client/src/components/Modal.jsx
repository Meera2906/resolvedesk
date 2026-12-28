import { useEffect, useRef } from 'react';

// Native <dialog> gives focus trapping, Escape to close and focus restore.
export default function Modal({ title, onClose, drawer = false, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      className={`w-[min(34rem,100%)] bg-white shadow-2xl ${drawer ? 'drawer' : 'rounded-2xl'}`}
    >
      <div className="p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button className="btn-quiet !px-3 !py-1.5" onClick={onClose}>Close</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
