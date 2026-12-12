import { Link } from 'react-router-dom';

interface LogoProps {
  light?: boolean;
  className?: string;
  onClick?: () => void;
}

export function Logo({ light = false, className = '', onClick }: LogoProps) {
  return (
    <Link
      to="/"
      onClick={onClick}
      className={`group inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ember/25 ${className}`}
      aria-label="Rang home"
    >
      <span
        className={`relative grid size-9 place-items-center rounded-full transition-transform duration-300 group-hover:-rotate-12 ${
          light ? 'bg-cream text-ink' : 'bg-ink text-cream'
        }`}
      >
        <span className="font-display text-xl font-semibold italic leading-none">r</span>
        <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-current bg-ember" />
      </span>
      <span
        className={`font-display text-[27px] font-semibold leading-none tracking-[-0.04em] ${
          light ? 'text-cream' : 'text-ink'
        }`}
      >
        rang<span className="text-ember">.</span>
      </span>
    </Link>
  );
}
