'use client';

import { useEffect, useId, useRef } from 'react';
import { CircleAlert, LoaderCircle, Trash2 } from 'lucide-react';

export default function ConfirmDialog({ open, title, description, busy, error, onCancel, onConfirm }: {
  open: boolean;
  title: string;
  description: string;
  busy: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  return (
    <dialog ref={dialog} className="confirm-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }}>
      <span className="dialog-icon"><Trash2 size={23} aria-hidden="true" /></span>
      <h2 id={`${id}-title`}>{title}</h2>
      <p id={`${id}-description`}>{description}</p>
      {error && <div className="error-message" role="alert"><CircleAlert size={16} aria-hidden="true" />{error}</div>}
      <div className="dialog-actions">
        <button className="button button-outline" onClick={onCancel} disabled={busy}>Keep listing</button>
        <button className="button button-danger" onClick={onConfirm} disabled={busy}>{busy && <LoaderCircle size={16} className="spinner" aria-hidden="true" />}{busy ? 'Removing…' : 'Delete listing'}</button>
      </div>
    </dialog>
  );
}
