import React from 'react'
import type { SnackBox } from './box'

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

    <main className="relative mx-auto max-w-xl px-5 pt-12 pb-16 sm:pt-20">
      <header className="text-center">
        <p className="text-sm font-semibold tracking-[0.3em] text-gold uppercase">
          Happy holidays {box.year}
        </p>
        <h1 className="mt-2 font-display text-5xl leading-tight sm:text-6xl">Holiday Snack Box</h1>
        <p className="mt-3 text-lg text-cream/85">
          What&rsquo;s inside, and where each recipe came from.
        </p>
      </header>

      <div className="candy-cane my-8 h-2.5 rounded-full" aria-hidden="true" />

      {box.note && (
        <p className="mb-6 rounded-2xl border border-gold/50 bg-black/15 px-5 py-4 text-center leading-relaxed">
          <span className="block font-semibold text-gold">{box.note.lead}</span>
          <span className="block text-cream/85">{box.note.detail}</span>
        </p>
      )}

      <ol className="flex flex-col gap-3">
        {box.treats.map((treat, i) => (
          <li key={treat.name}>
            <a
              href={treat.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 rounded-2xl bg-cream px-4 py-4 text-pine shadow-lg shadow-black/25 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-gold sm:px-5"
            >
              <Ornament index={i} />
              <span className="min-w-0 flex-1">
                <span className="block text-lg leading-snug font-semibold">{treat.name}</span>
                {treat.note && (
                  <span className="mt-0.5 block leading-snug text-pine/75 italic">
                    {treat.note}
                  </span>
                )}
                <span className="mt-1 block text-sm font-semibold text-berry">
                  Recipe from {treat.source}
                  <span className="sr-only">, opens in a new tab</span>
                  <span aria-hidden="true"> &#8599;</span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ol>

      <footer className="mt-12 text-center">
        <Holly />
        <p className="mt-3 font-display text-3xl">Enjoy!</p>
      </footer>
    </main>
  </div>
)

export default Page
