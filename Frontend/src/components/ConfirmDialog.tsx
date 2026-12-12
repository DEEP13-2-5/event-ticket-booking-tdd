import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Keep it',
  busy = false,
  destructive = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={busy ? () => undefined : onClose}
      title={title}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="btn btn-ghost"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`btn ${destructive ? 'btn-accent' : 'btn-primary'}`}
          >
            {busy ? <Spinner /> : null}
            {busy ? 'Working…' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex gap-3 rounded-2xl border border-ink/10 bg-white/55 p-4">
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-full ${
            destructive ? 'bg-ember/10 text-ember' : 'bg-ink/5 text-ink/65'
          }`}
        >
          <AlertTriangle className="size-5" aria-hidden />
        </span>
        <p className="text-sm leading-relaxed text-ink/65">{message}</p>
      </div>
    </Modal>
  );
}
