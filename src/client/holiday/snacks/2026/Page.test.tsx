import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import html from '../../../../../holiday/snacks/2026/index.html?raw'
import Page from '../Page'
import { box } from './content'

// The treats and recipe links as they were asked for, grouped into sweet and
// savory. Both Chex mixes share a recipe. Each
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
      [
        /^Hot honey or cinnamon almonds.*one or the other.*cinnamon instead of chili powder/,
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

  // The captain asked for in-progress photos at the bottom of the page, after the
  // treats, and for more to be addable by dropping files in.
  it('shows the in-progress photos in a section after the treats', () => {
    render(<Page box={box} />)

    const section = screen.getByRole('region', { name: 'In progress' })
    expect(within(section).getAllByRole('img').length).toBeGreaterThanOrEqual(1)
    for (const img of within(section).getAllByRole('img')) {
      expect(img).toHaveAccessibleName(/In-progress photo/)
      expect(img.getAttribute('src')).toMatch(/photos\/.*\.jpg/)
    }
    const savory = screen.getByRole('region', { name: 'Savory' })
    expect(savory.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  // The captain asked for GPS and all other metadata to be stripped before a photo is
  // committed. A JPEG keeps EXIF in an APP1 segment (marker FFE1), and an
  // orientation tag would be lost with it, so none should remain.
  it('ships every photo without EXIF metadata', () => {
    // Read as text: the markers checked are ASCII, which survives the decoding.
    const photos = import.meta.glob<string>('./photos/*.jpg', {
      eager: true,
      query: '?raw',
      import: 'default',
    })
    expect(Object.keys(photos).length).toBeGreaterThanOrEqual(2)
    for (const [file, text] of Object.entries(photos)) {
      expect(text.includes('Exif'), file).toBe(false)
      expect(text.includes('http://ns.adobe.com/xap'), file).toBe(false)
    }
  })

  it('leaves the photo section out when a box has no photos', () => {
    render(<Page box={{ ...box, photos: [] }} />)
    expect(screen.queryByRole('region', { name: 'In progress' })).toBeNull()
  })

  // Hidden: reached only by the QR code, so search engines are told to leave it out.
  it('asks search engines not to index it', () => {
    const head = new DOMParser().parseFromString(html, 'text/html')
    expect(head.querySelector('meta[name="robots"]')?.getAttribute('content')).toMatch(/noindex/)
  })
})
