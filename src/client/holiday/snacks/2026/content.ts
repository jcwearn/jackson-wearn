// ---------------------------------------------------------------------------
// Everything the 2026 snack box page says comes from this file.
// ---------------------------------------------------------------------------

import type { SnackBox } from '../box'

// Every image dropped into ./photos shows up under the treats, in file-name
// order, so prefix a new file with the next number (02-, 03-, ...).
const photoUrls = import.meta.glob<string>('./photos/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
})

const CHEX_MIX = 'https://www.isabeleats.com/spicy-chex-mix-recipe/#wprm-recipe-container-10893'
const ALMONDS = 'https://www.youtube.com/shorts/scxZivynARU'

export const box: SnackBox = {
  photos: Object.keys(photoUrls)
    .sort()
    .map((path, i, all) => ({
      src: photoUrls[path],
      alt: `In-progress photo ${i + 1} of ${all.length}: making the snack box`,
    })),
  sections: [
    {
      title: 'Sweet',
      treats: [
        {
          name: 'Vegan chocolate chip cookies',
          source: 'Rainbow Plant Life',
          url: 'https://rainbowplantlife.com/vegan-chocolate-chip-cookies/#wprm-recipe-container-42478',
        },
        {
          name: 'Rasmalai cookies',
          source: 'Spices N Flavors',
          url: 'https://spicesnflavors.com/rasmalai-cookies/',
          swap: 'Made with vegan butter.',
        },
        {
          name: 'Gochujang caramel cookies',
          source: 'NYT Cooking',
          url: 'https://cooking.nytimes.com/recipes/1023675-gochujang-caramel-cookies',
          swap: 'Made with vegan butter and a flax egg.',
        },
        {
          name: 'Hot honey or cinnamon almonds',
          source: 'YouTube',
          url: ALMONDS,
          note: 'Each box gets one or the other: hot honey, or cinnamon instead of chili powder.',
        },
      ],
    },
    {
      title: 'Savory',
      treats: [
        {
          name: 'Chex mix, not spicy',
          source: 'Isabel Eats',
          url: CHEX_MIX,
          note: 'The spice the recipe calls for.',
          swap: 'Made with vegan butter.',
        },
        {
          name: 'Chex mix, extra spicy',
          source: 'Isabel Eats',
          url: CHEX_MIX,
          note: 'The same recipe with 4x the spice.',
          swap: 'Made with vegan butter.',
        },
        {
          name: 'Spicy nuts',
          source: 'Real Simple Good',
          url: 'https://realsimplegood.com/spicy-nuts/',
        },
        {
          name: 'Southern cheese straws',
          source: 'Pudge Factor',
          url: 'https://pudgefactor.com/southern-cheese-straws/#recipe',
          note: 'Not vegan: made with cheese.',
        },
      ],
    },
  ],
}
