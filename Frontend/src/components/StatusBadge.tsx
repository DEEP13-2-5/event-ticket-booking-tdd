import type { BookingStatus } from '../types';

const styles: Record<BookingStatus, string> = {
  confirmed: 'border-[#79925f]/35 bg-[#eef3e3] text-[#4c6539]',
  cancelled: 'border-ink/15 bg-ink/[0.05] text-ink/50',
};

const labels: Record<BookingStatus, string> = {
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${styles[status]}`}
    >
      <span
        className={`size-1.5 rounded-full ${
          status === 'confirmed' ? 'bg-[#5f7c45]' : 'bg-ink/30'
        }`}
        aria-hidden
      />
      {labels[status]}
    </span>
  );
}
