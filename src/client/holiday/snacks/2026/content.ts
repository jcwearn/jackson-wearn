// ---------------------------------------------------------------------------
// Everything the 2026 snack box page says comes from this file.
// ---------------------------------------------------------------------------

import type { SnackBox } from '../box'

const CHEX_MIX = 'https://www.isabeleats.com/spicy-chex-mix-recipe/#wprm-recipe-container-10893'
const HOT_HONEY_ALMONDS = 'https://www.youtube.com/shorts/scxZivynARU'

export const box: SnackBox = {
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
          name: 'Hot honey almonds',
          source: 'YouTube',
          url: HOT_HONEY_ALMONDS,
          note: 'Each box gets these or the cinnamon almonds, not both.',
        },
        {
          name: 'Cinnamon almonds',
          source: 'YouTube',
          url: HOT_HONEY_ALMONDS,
          note: 'Cinnamon instead of chili powder. Each box gets these or the hot honey almonds, not both.',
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
