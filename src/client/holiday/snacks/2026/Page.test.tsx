import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import html from '../../../../../holiday/snacks/2026/index.html?raw'
import Page from '../Page'
import { box } from './content'

// The treats and recipe links as they were asked for, in that order. Both Chex
// mixes share a recipe, and so do both almond treats.
const CHEX_MIX = 'https://www.isabeleats.com/spicy-chex-mix-recipe/#wprm-recipe-container-10893'
const ALMONDS = 'https://www.youtube.com/shorts/scxZivynARU'
const BOX: [RegExp, string][] = [
  [
    /^Vegan chocolate chip cookies/,
    'https://rainbowplantlife.com/vegan-chocolate-chip-cookies/#wprm-recipe-container-42478',
  ],
  [/^Rasmalai cookies/, 'https://spicesnflavors.com/rasmalai-cookies/'],
  [
    /^Gochujang caramel cookies/,
    'https://cooking.nytimes.com/recipes/1023675-gochujang-caramel-cookies',
  ],
  [/^Chex mix, not spicy/, CHEX_MIX],
  [/^Chex mix.*4x the spice/, CHEX_MIX],
  [/^Spicy nuts/, 'https://realsimplegood.com/spicy-nuts/'],
  [/^Southern cheese straws.*Not vegan/, 'https://pudgefactor.com/southern-cheese-straws/#recipe'],
  [/^Hot honey almonds/, ALMONDS],
  [/^Cinnamon almonds.*cinnamon instead of chili powder/, ALMONDS],
]

describe('the 2026 snack box page', () => {
  it('lists every treat in the box, each linking to its recipe in a new tab', () => {
    render(<Page box={box} />)

    const links = within(screen.getByRole('list')).getAllByRole('link')
    expect(links).toHaveLength(BOX.length)
    links.forEach((link, i) => {
      const [name, url] = BOX[i]
      expect(link).toHaveAccessibleName(expect.stringMatching(name))
      expect(link).toHaveAttribute('href', url)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
    })
  })

  // Every recipe was made vegan, with vegan butter and flax eggs, except the
  // cheese straws.
  it('says everything is vegan except the cheese straws, and what was swapped', () => {
    render(<Page box={box} />)

    expect(screen.getByText('Everything is vegan except the cheese straws.')).toBeVisible()
    expect(screen.getByText(/vegan butter and flax eggs/)).toBeVisible()
  })

  // Hidden: reached only by the QR code, so search engines are told to leave it out.
  it('asks search engines not to index it', () => {
    const head = new DOMParser().parseFromString(html, 'text/html')
    expect(head.querySelector('meta[name="robots"]')?.getAttribute('content')).toMatch(/noindex/)
  })
})
