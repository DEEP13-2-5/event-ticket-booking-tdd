import { Link } from 'react-router-dom';
import { ArrowLeft, SearchX } from 'lucide-react';

export function NotFoundPage() {
  return (
    <section className="container-page flex min-h-[62vh] flex-col items-center justify-center py-20 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-ember/10 text-ember">
        <SearchX className="size-7" aria-hidden />
      </span>
      <p className="eyebrow mt-7 text-ember">404 · Off stage</p>
      <h1 className="mt-3 font-display text-[clamp(3rem,8vw,6rem)] font-semibold leading-[0.88] tracking-[-0.055em]">
        This stage
        <span className="block font-light italic text-ink/40">doesn&apos;t exist.</span>
      </h1>
      <p className="mt-5 max-w-md text-sm leading-relaxed text-ink/55">
        The page you were looking for has left the building. The good news: there are
        still seats out there.
      </p>
      <Link to="/" className="btn btn-primary mt-7">
        <ArrowLeft className="size-4" aria-hidden />
        Back to discover
      </Link>
    </section>
  );
}
