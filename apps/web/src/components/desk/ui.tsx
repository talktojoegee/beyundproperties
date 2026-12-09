import { cn } from '@saas/ui';

const variants = {
  primary:
    'bg-orange text-white shadow-[0_10px_24px_-14px_rgba(192,0,0,0.65)] hover:bg-orange-deep hover:text-white',
  night: 'bg-night text-white hover:bg-night-soft hover:text-white',
  line: 'border border-line bg-white/80 text-ink hover:border-orange/30 hover:bg-white',
  ghost: 'text-ink hover:bg-cream-deep',
  soft: 'bg-orange-soft text-orange-deep hover:bg-orange hover:text-white',
} as const;

export function buttonClass(
  variant: keyof typeof variants = 'primary',
  className?: string,
) {
  return cn(
    'tap inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-[color,background-color,box-shadow,border-color] duration-200 disabled:cursor-not-allowed disabled:opacity-50',
    variants[variant],
    className,
  );
}

export const controlClass =
  'h-12 w-full rounded-full border border-line bg-paper px-4 text-base text-ink outline-none transition placeholder:text-muted focus-visible:border-orange-deep';

export function PageIntro({
  kicker,
  title,
  lede,
}: {
  kicker?: string;
  title: string;
  lede?: string;
}) {
  return (
    <header className="mx-auto max-w-6xl px-5 pb-4 pt-10 md:px-8 md:pt-14">
      {kicker ? (
        <p className="text-sm font-semibold text-orange-deep">{kicker}</p>
      ) : null}
      <h1 className="mt-2 max-w-3xl font-serif text-4xl text-ink md:text-6xl">
        {title}
      </h1>
      {lede ? (
        <p className="mt-4 max-w-2xl text-lg text-muted">{lede}</p>
      ) : null}
    </header>
  );
}
