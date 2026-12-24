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
      [/^Hot honey almonds.*or the cinnamon almonds, not both/, ALMONDS],
      [
        /^Cinnamon almonds.*Cinnamon instead of chili powder.*or the hot honey almonds, not both/,
        ALMONDS,
      ],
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
  it('lists every treat under sweet or savory, each with a button to its recipe in a new tab', () => {
    render(<Page box={box} />)

    for (const [title, treats] of SECTIONS) {
      const section = screen.getByRole('region', { name: title })
      const cards = within(section).getAllByRole('listitem')
      expect(cards).toHaveLength(treats.length)
      cards.forEach((card, i) => {
        const [text, url] = treats[i]
        expect(card).toHaveTextContent(text)
        const recipe = within(card).getByRole('link', { name: /^Get the recipe/ })
        expect(recipe).toHaveAttribute('href', url)
        expect(recipe).toHaveAttribute('target', '_blank')
        expect(recipe).toHaveAttribute('rel', expect.stringContaining('noopener'))
      })
    }
  })

  // Hidden: reached only by the QR code, so search engines are told to leave it out.
  it('asks search engines not to index it', () => {
    const head = new DOMParser().parseFromString(html, 'text/html')
    expect(head.querySelector('meta[name="robots"]')?.getAttribute('content')).toMatch(/noindex/)
  })
})
