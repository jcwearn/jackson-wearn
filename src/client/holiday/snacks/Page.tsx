import React from 'react'
import type { SnackBox, Treat } from './box'

// Fixed rather than random, so a reload looks the same and nothing differs
// between renders.
const FLAKES = [
  { left: '4%', size: 6, duration: '11s', delay: '-2s' },
  { left: '11%', size: 4, duration: '14s', delay: '-9s' },
  { left: '19%', size: 7, duration: '12s', delay: '-5s' },
  { left: '26%', size: 3, duration: '16s', delay: '-12s' },
  { left: '34%', size: 5, duration: '13s', delay: '-1s' },
  { left: '41%', size: 4, duration: '15s', delay: '-7s' },
  { left: '49%', size: 6, duration: '12s', delay: '-10s' },
  { left: '56%', size: 3, duration: '17s', delay: '-4s' },
  { left: '63%', size: 5, duration: '11s', delay: '-8s' },
  { left: '70%', size: 7, duration: '14s', delay: '-3s' },
  { left: '77%', size: 4, duration: '13s', delay: '-11s' },
  { left: '84%', size: 6, duration: '16s', delay: '-6s' },
  { left: '91%', size: 3, duration: '12s', delay: '-13s' },
  { left: '97%', size: 5, duration: '15s', delay: '-1s' },
]

const ORNAMENT_COLORS = ['fill-berry', 'fill-gold', 'fill-holly']

const Ornament: React.FC<{ index: number }> = ({ index }) => (
  <svg viewBox="0 0 32 40" className="h-10 w-8 shrink-0" aria-hidden="true">
    <circle cx="16" cy="3.5" r="2.5" className="fill-none stroke-gold" strokeWidth="1.5" />
    <rect x="12" y="6" width="8" height="5" rx="1" className="fill-gold" />
    <circle cx="16" cy="25" r="14" className={ORNAMENT_COLORS[index % ORNAMENT_COLORS.length]} />
    <path
      d="M4 22 Q16 28 28 22"
      className="fill-none stroke-cream/70"
      strokeWidth="1.5"
      strokeDasharray="1 3"
      strokeLinecap="round"
    />
  </svg>
)

// Two leaves and three berries, under the list.
const Holly: React.FC = () => (
  <svg viewBox="0 0 80 40" className="mx-auto h-10 w-20" aria-hidden="true">
    <path
      d="M40 22 C30 10 18 12 6 6 C12 14 6 20 14 24 C10 30 22 30 26 34 C28 28 36 28 40 22 Z"
      className="fill-holly"
    />
    <path
      d="M40 22 C50 10 62 12 74 6 C68 14 74 20 66 24 C70 30 58 30 54 34 C52 28 44 28 40 22 Z"
      className="fill-holly"
    />
    <circle cx="36" cy="24" r="5" className="fill-berry" />
    <circle cx="44" cy="24" r="5" className="fill-berry" />
    <circle cx="40" cy="17" r="5" className="fill-berry" />
  </svg>
)

// A sprig beside a card's vegan swap.
const Leaf: React.FC = () => (
  <svg
    viewBox="0 0 16 16"
    className="mr-1 inline size-3.5 fill-holly align-[-2px]"
    aria-hidden="true"
  >
    <path d="M14 2C7 2 2 5 2 11c0 1 .2 2 .5 3 .6-3 3-6.5 7.5-8-3.6 2-5.6 4.8-6.4 8.6C10 14 14 10 14 2Z" />
  </svg>
)

// The source and the button share a last row across the card's full width,
// under the ornament too, so the two sit side by side at every width.
const Card: React.FC<{ treat: Treat; index: number }> = ({ treat, index }) => (
  <div className="grid h-full grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 rounded-2xl bg-cream p-4 text-pine shadow-lg shadow-black/25 lg:gap-y-2 lg:px-5 lg:py-2.5">
    <Ornament index={index} />
    <div className="min-w-0">
      <p className="text-lg leading-snug font-semibold">{treat.name}</p>
      {treat.note && <p className="mt-0.5 leading-snug text-pine/75 italic">{treat.note}</p>}
      {treat.swap && (
        <p className="mt-0.5 text-sm leading-snug text-holly">
          <Leaf />
          {treat.swap}
        </p>
      )}
    </div>
    <div className="col-span-2 flex items-center justify-between gap-3 border-t border-pine/10 pt-3 lg:pt-2">
      <p className="min-w-0 text-sm text-pine/60">From {treat.source}</p>
      <a
        href={treat.url}
        target="_blank"
        rel="noopener noreferrer"
        className="shrink-0 rounded-full bg-berry px-4 py-2 text-sm font-semibold whitespace-nowrap text-cream shadow-md shadow-berry/30 transition hover:-translate-y-0.5 hover:bg-[#8f1924] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-gold lg:py-1.5"
      >
        Get the recipe
        <span className="sr-only"> for {treat.name}, opens in a new tab</span>
      </a>
    </div>
  </div>
)

const Page: React.FC<{ box: SnackBox }> = ({ box }) => (
  <div className="relative min-h-svh overflow-x-clip font-body text-cream">
    <div className="pointer-events-none fixed inset-0" aria-hidden="true">
      {FLAKES.map((flake) => (
        <span
          key={flake.left}
          className="flake absolute -top-4 rounded-full bg-white/80"
          style={
            {
              left: flake.left,
              width: flake.size,
              height: flake.size,
              '--duration': flake.duration,
              '--delay': flake.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>

    {/* Two columns from a laptop up, so the whole box fits on one screen there;
        one column on a phone. */}
    <main className="relative mx-auto max-w-xl px-5 pt-12 pb-16 sm:pt-16 lg:max-w-7xl lg:px-10 lg:pt-6 lg:pb-10">
      <h1 className="text-center font-display text-5xl leading-tight sm:text-6xl lg:text-5xl">
        Holiday Snack Box
      </h1>

      <div
        className="candy-cane mx-auto my-8 h-2.5 max-w-xl rounded-full lg:my-4"
        aria-hidden="true"
      />

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-8">
        {box.sections.map((section, s) => (
          <section key={section.title} aria-labelledby={`section-${s}`}>
            <h2
              id={`section-${s}`}
              className="text-center font-display text-4xl text-gold lg:text-3xl"
            >
              {section.title}
            </h2>
            <ol className="mt-4 flex flex-col gap-3 lg:mt-3 lg:gap-2.5">
              {section.treats.map((treat, i) => (
                <li key={treat.name}>
                  <Card treat={treat} index={s + i} />
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      {box.photos.length > 0 && (
        <section aria-labelledby="in-progress" className="mt-14 lg:mt-10">
          <h2 id="in-progress" className="text-center font-display text-4xl text-gold lg:text-3xl">
            In progress
          </h2>
          <ul className="mx-auto mt-4 flex max-w-4xl flex-wrap justify-center gap-4">
            {box.photos.map((photo) => (
              <li key={photo.src} className="w-full max-w-xs">
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  className="w-full rounded-2xl border-4 border-cream object-cover shadow-lg shadow-black/25"
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-12 text-center lg:mt-8">
        <Holly />
        <p className="mt-2 font-display text-3xl">Enjoy!</p>
      </footer>
    </main>
  </div>
)

export default Page
