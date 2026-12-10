import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';

interface LogoProps {
  className?: string;
}

/** Original RIOTVERSE wordmark: a Nexus crystal (the goal of every match) + Cinzel lettering. */
export function Logo({ className }: LogoProps) {
  return (
    <Link to="/" aria-label="RIOTVERSE 홈" className={cn('group inline-flex items-center gap-2.5', className)}>
      {/* -top-px: centers the crystal on the capitals (the text box includes descender space below) */}
      <svg viewBox="0 0 32 32" className="relative -top-px h-7 w-7 shrink-0 transition-transform duration-slow ease-cinematic group-hover:scale-110" aria-hidden>
        <path d="M16 2 25 9 22 26 16 30 10 26 7 9Z" fill="none" className="stroke-primary" strokeWidth="1.4" />
        <path d="M16 6 21 10.5 19.5 22 16 25 12.5 22 11 10.5Z" className="fill-accent" opacity="0.85" />
        <path d="M16 6V25M11 10.5h10" className="stroke-bg" strokeWidth="0.8" />
      </svg>
      <span className="font-display text-lg font-bold tracking-[0.18em] text-text">
        RIOT<span className="text-primary">VERSE</span>
      </span>
    </Link>
  );
}
