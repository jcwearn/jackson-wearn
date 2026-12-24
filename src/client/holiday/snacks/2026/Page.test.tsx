import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import html from '../../../../../holiday/snacks/2026/index.html?raw'
import Page from '../Page'
import { box } from './content'

// The treats and recipe links as they were asked for, grouped into sweet and
// savory. Both Chex mixes share a recipe, and so do both almond treats. Each
// card names its own vegan swap, and the cheese straws are the one treat that is
// not vegan.
const CHEX_MIX = 'https://www.isabeleats.com/spicy-chex-mix-recipe/#wprm-recipe-container-10893'
const ALMONDS = 'https://www.youtube.com/shorts/scxZivynARU'
const SECTIONS: [string, [RegExp, string][]][] = [
  [
    'Sweet',
    [
      [
        /^Vegan chocolate chip cookies/,
        'https://rainbowplantlife.com/vegan-chocolate-chip-cookies/#wprm-recipe-container-42478',
      ],
      [/^Rasmalai cookies.*vegan butter/, 'https://spicesnflavors.com/rasmalai-cookies/'],
      [
        /^Gochujang caramel cookies.*vegan butter and a flax egg/,
        'https://cooking.nytimes.com/recipes/1023675-gochujang-caramel-cookies',
      ],
      [/^Hot honey almonds/, ALMONDS],
      [/^Cinnamon almonds.*cinnamon instead of chili powder/, ALMONDS],
    ],
  ],
  [
    'Savory',
    [
      [/^Chex mix, not spicy.*vegan butter/, CHEX_MIX],
      [/^Chex mix.*4x the spice.*vegan butter/, CHEX_MIX],
      [/^Spicy nuts/, 'https://realsimplegood.com/spicy-nuts/'],
      [
        /^Southern cheese straws.*Not vegan/,
        'https://pudgefactor.com/southern-cheese-straws/#recipe',
      ],
    ],
  ],
]

describe('the 2026 snack box page', () => {
  it('lists every treat under sweet or savory, each linking to its recipe in a new tab', () => {
    render(<Page box={box} />)

    for (const [title, treats] of SECTIONS) {
      const section = screen.getByRole('region', { name: title })
      const links = within(section).getAllByRole('link')
      expect(links).toHaveLength(treats.length)
      links.forEach((link, i) => {
        const [name, url] = treats[i]
        expect(link).toHaveAccessibleName(expect.stringMatching(name))
        expect(link).toHaveAttribute('href', url)
        expect(link).toHaveAttribute('target', '_blank')
        expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
      })
    }
  })

  // Hidden: reached only by the QR code, so search engines are told to leave it out.
  it('asks search engines not to index it', () => {
    const head = new DOMParser().parseFromString(html, 'text/html')
    expect(head.querySelector('meta[name="robots"]')?.getAttribute('content')).toMatch(/noindex/)
  })
})
