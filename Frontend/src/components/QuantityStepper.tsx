import { Minus, Plus } from 'lucide-react';

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  max: number;
  min?: number;
  disabled?: boolean;
  label?: string;
  dark?: boolean;
}

export function QuantityStepper({
  value,
  onChange,
  max,
  min = 1,
  disabled = false,
  label = 'Ticket quantity',
  dark = false,
}: QuantityStepperProps) {
  const ceiling = Math.max(min, max);
  const clamp = (next: number) => Math.min(ceiling, Math.max(min, next));

  const buttonClass = dark
    ? 'text-cream/60 hover:bg-cream/10 hover:text-cream disabled:opacity-30'
    : 'text-ink/55 hover:bg-ink/5 hover:text-ink disabled:opacity-30';
  const shellClass = dark
    ? 'border-cream/15 bg-cream/[0.05]'
    : 'border-ink/15 bg-white/55';

  return (
    <div
      className={`inline-flex h-[46px] items-center rounded-full border ${shellClass}`}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={() => onChange(clamp(value - 1))}
        disabled={disabled || value <= min}
        className={`grid size-[44px] place-items-center rounded-full transition ${buttonClass}`}
        aria-label="Decrease tickets"
      >
        <Minus className="size-3.5" aria-hidden />
      </button>
      <input
        type="number"
        min={min}
        max={ceiling}
        step={1}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          const parsed = Number(event.target.value);
          if (Number.isInteger(parsed)) onChange(clamp(parsed));
        }}
        onBlur={() => onChange(clamp(value))}
        className={`w-10 appearance-none bg-transparent text-center font-mono text-sm font-semibold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
          dark ? 'text-cream' : 'text-ink'
        }`}
        aria-label={label}
      />
      <button
        type="button"
        onClick={() => onChange(clamp(value + 1))}
        disabled={disabled || value >= ceiling}
        className={`grid size-[44px] place-items-center rounded-full transition ${buttonClass}`}
        aria-label="Increase tickets"
      >
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}
