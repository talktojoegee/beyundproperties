'use client';

import { cn } from '@saas/ui';
import Link from 'next/link';
import {
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useState,
} from 'react';
import { buttonClass } from './ui';

type HeroSlide = {
  kicker: string;
  title: string;
  accent: string;
  body: string;
  primary: { href: string; label: string };
  secondary: { href: string; label: string };
  note: string;
  mainImage: { src: string; alt: string };
  insetTop: { src: string; alt: string };
  insetBottom: { src: string; alt: string };
};

const SLIDES: HeroSlide[] = [
  {
    kicker: 'Property and real estate platform',
    title: 'Run your property business',
    accent: 'in one place.',
    body: 'Listings, tenancy, ownership, rent collection, and field agents — connected with CRM, finance, and AI so landlords and property managers work from one workspace.',
    primary: { href: '/register', label: 'Start managing properties' },
    secondary: { href: '/#addons', label: 'Explore property modules' },
    note: 'Built for estates, agencies, and portfolio managers. Tenants can pay and renew in the portal.',
    mainImage: {
      src: '/photos/villa-pool.jpg',
      alt: 'A managed residential property',
    },
    insetTop: {
      src: '/photos/bedroom-white.jpg',
      alt: 'A unit ready to lease',
    },
    insetBottom: {
      src: '/photos/living-beige.jpg',
      alt: 'A living space in the portfolio',
    },
  },
  {
    kicker: 'Modular workspace',
    title: 'Pay only for what',
    accent: 'you actually use.',
    body: 'Start with properties and tenancy, then turn on CRM, payroll, SMS, or AI when the business needs them. No bundle you have to buy whole.',
    primary: { href: '/#pricing', label: 'See module pricing' },
    secondary: { href: '/#addons', label: 'Browse modules' },
    note: 'Trials on paid modules. Your core property tools stay available from day one.',
    mainImage: {
      src: '/photos/pool-house.jpg',
      alt: 'Property with pool',
    },
    insetTop: {
      src: '/photos/kitchen.jpg',
      alt: 'Kitchen in a listed home',
    },
    insetBottom: {
      src: '/photos/living-luxe.jpg',
      alt: 'Living room in a managed home',
    },
  },
  {
    kicker: 'AI-assisted portfolio',
    title: 'See business insight',
    accent: 'before month-end.',
    body: 'Ask Beyund about occupancy, rent at risk, renewals, and collections — grounded in the live data from your leases, listings, and ledger.',
    primary: { href: '/register', label: 'Open your workspace' },
    secondary: { href: '/insights', label: 'Read the notes' },
    note: 'Insights stay inside your workspace. Your portfolio data is not sold.',
    mainImage: {
      src: '/photos/house-dusk.jpg',
      alt: 'Residential property at dusk',
    },
    insetTop: {
      src: '/photos/bath.jpg',
      alt: 'Finished bathroom',
    },
    insetBottom: {
      src: '/photos/kitchen.jpg',
      alt: 'Modern kitchen',
    },
  },
  {
    kicker: 'Listings & residents',
    title: 'Publish listings.',
    accent: 'Collect rent online.',
    body: 'List homes for rent or sale on Beyund, capture enquiries in CRM, and give residents a desk to pay invoices, view receipts, and request repairs.',
    primary: { href: '/listings', label: 'View property listings' },
    secondary: { href: '/portal/login', label: 'Open resident desk' },
    note: 'Every published listing names the company behind it.',
    mainImage: {
      src: '/photos/living-luxe.jpg',
      alt: 'Home ready to market',
    },
    insetTop: {
      src: '/photos/house-dusk.jpg',
      alt: 'House exterior',
    },
    insetBottom: {
      src: '/photos/pool-house.jpg',
      alt: 'Pool and courtyard',
    },
  },
];

const ROTATE_MS = 7000;

export function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slide = SLIDES[index] ?? SLIDES[0];

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % SLIDES.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Platform highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 md:px-8 md:py-16 lg:grid-cols-2">
        <div className="rise min-w-0">
          <p className="inline-flex rounded-full bg-gold px-3 py-1 text-xs font-semibold text-white">
            {slide.kicker}
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[1.08] text-ink md:text-6xl">
            {slide.title}
            <span className="block text-orange">{slide.accent}</span>
          </h1>
          <p className="mt-5 max-w-md text-base text-muted md:text-lg">
            {slide.body}
          </p>
          <div className="mt-8 flex flex-col gap-2 sm:flex-row">
            <Link href={slide.primary.href} className={buttonClass()}>
              {slide.primary.label}
            </Link>
            <Link href={slide.secondary.href} className={buttonClass('line')}>
              {slide.secondary.label}
            </Link>
          </div>
          <p className="mt-4 max-w-md text-sm text-muted">{slide.note}</p>
          <div
            className="mt-6 flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Hero slides"
          >
            {SLIDES.map((item, slideIndex) => (
              <button
                key={item.kicker}
                type="button"
                role="tab"
                aria-selected={slideIndex === index}
                aria-label={`${item.kicker}, slide ${slideIndex + 1} of ${SLIDES.length}`}
                onClick={() => setIndex(slideIndex)}
                className={cn(
                  'h-2.5 rounded-full transition-[width,background-color]',
                  slideIndex === index
                    ? 'w-8 bg-orange'
                    : 'w-2.5 bg-line hover:bg-orange/40',
                )}
              />
            ))}
          </div>
        </div>
        <div className="relative mx-auto h-80 w-full max-w-xl sm:h-[28rem]">
          {SLIDES.map((item, slideIndex) => (
            <HeroSlideVisual
              aria-hidden={slideIndex !== index}
              key={item.mainImage.src + item.kicker}
              show={slideIndex === index}
            >
              <div className="relative h-80 w-full sm:h-[28rem]">
                <img
                  src={item.mainImage.src}
                  alt={item.mainImage.alt}
                  className="h-full w-[84%] rounded-[2rem] object-cover shadow-card"
                />
                <img
                  src={item.insetTop.src}
                  alt={item.insetTop.alt}
                  className="absolute right-0 top-4 h-28 w-36 rounded-2xl object-cover ring-4 ring-paper sm:h-36 sm:w-44"
                />
                <img
                  src={item.insetBottom.src}
                  alt={item.insetBottom.alt}
                  className="absolute bottom-2 right-2 h-32 w-40 rounded-2xl object-cover ring-4 ring-paper sm:h-40 sm:w-52"
                />
              </div>
            </HeroSlideVisual>
          ))}
        </div>
      </div>
    </section>
  );
}

function HeroSlideVisual({
  show,
  children,
  ...rest
}: {
  show: boolean;
  children: ReactNode;
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'absolute inset-0 transition-[opacity,transform] duration-700 ease-out',
        show
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-2 opacity-0',
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
