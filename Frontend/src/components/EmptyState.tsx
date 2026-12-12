import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  eyebrow?: string;
  title: string;
  message: string;
  action?: ReactNode;
}

export function EmptyState({ icon, eyebrow, title, message, action }: EmptyStateProps) {
  return (
    <div className="surface flex flex-col items-center px-6 py-16 text-center sm:px-10">
      <span className="grid size-14 place-items-center rounded-full bg-ink/[0.055] text-ink/55">
        {icon}
      </span>
      {eyebrow ? <p className="eyebrow mt-6 text-ember">{eyebrow}</p> : null}
      <h3 className="mt-3 max-w-md font-display text-3xl leading-tight tracking-[-0.03em]">
        {title}
      </h3>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/55">{message}</p>
      {action ? <div className="mt-7">{action}</div> : null}
    </div>
  );
}
