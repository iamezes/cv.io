export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#b94e27" />
      <path d="M14 34c0-9.9 8.1-18 18-18s18 8.1 18 18H14z" fill="#fff8f0" />
      <rect x="10" y="34" width="44" height="5" rx="2.5" fill="#fff8f0" />
      <path d="M32 12c2.5 0 4 1.6 4 4h-8c0-2.4 1.5-4 4-4z" fill="#fff8f0" />
      <path d="M24 46c2.5 3 5 4.5 8 4.5s5.5-1.5 8-4.5" stroke="#fff8f0" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink">
      <Logo />
      Menus Malin
    </span>
  );
}
