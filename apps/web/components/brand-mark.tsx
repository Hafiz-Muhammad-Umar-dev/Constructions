import Link from 'next/link';

export function BrandMark({
  tone = 'dark',
  className = '',
}: {
  tone?: 'dark' | 'light';
  className?: string;
}) {
  const text = tone === 'light' ? 'text-sand-50' : 'text-ink';
  const accent = tone === 'light' ? 'text-amber-300' : 'text-brand-700';

  return (
    <Link
      href="/"
      className={`group inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${className}`}
      aria-label="BuildPK home"
    >
      <span className="relative grid h-10 w-10 place-items-center rounded-[14px] bg-brand-800 text-sand-50 shadow-sm transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:bg-brand-700">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 20V10l8-5 8 5v10" />
          <path d="M9 20v-6h6v6" />
        </svg>
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-brand-800" />
      </span>
      <span className={`font-display text-[23px] leading-none tracking-tight ${text}`}>
        Build<span className={accent}>PK</span>
      </span>
    </Link>
  );
}
