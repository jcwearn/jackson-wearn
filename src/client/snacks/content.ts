// ---------------------------------------------------------------------------
// Everything the snack box page says comes from this file.
// ---------------------------------------------------------------------------

export type Treat = {
  name: string
  // Where the recipe is published, shown beside the link.
  source: string
  url: string
  // For a treat made differently from the recipe it links to.
  note?: string
}

export const vegan = {
  claim: 'Everything is vegan except the cheese straws.',
  swaps:
    'Where a recipe calls for butter or eggs, they were swapped for vegan butter and flax eggs.',
}

const CHEX_MIX = 'https://www.isabeleats.com/spicy-chex-mix-recipe/#wprm-recipe-container-10893'
const HOT_HONEY_ALMONDS = 'https://www.youtube.com/shorts/scxZivynARU'

// In the order they were packed.
export const treats: Treat[] = [
  {
    name: 'Vegan chocolate chip cookies',
    source: 'Rainbow Plant Life',
    url: 'https://rainbowplantlife.com/vegan-chocolate-chip-cookies/#wprm-recipe-container-42478',
  },
  {
    name: 'Rasmalai cookies',
    source: 'Spices N Flavors',
    url: 'https://spicesnflavors.com/rasmalai-cookies/',
  },
  {
    name: 'Gochujang caramel cookies',
    source: 'NYT Cooking',
    url: 'https://cooking.nytimes.com/recipes/1023675-gochujang-caramel-cookies',
  },
  {
    name: 'Chex mix, not spicy',
    source: 'Isabel Eats',
    url: CHEX_MIX,
    note: 'Made just as the recipe says.',
  },
  {
    name: 'Chex mix, extra spicy',
    source: 'Isabel Eats',
    url: CHEX_MIX,
    note: 'The same recipe with 4x the spice.',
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
  {
    name: 'Hot honey almonds',
    source: 'YouTube',
    url: HOT_HONEY_ALMONDS,
  },
  {
    name: 'Cinnamon almonds',
    source: 'YouTube',
    url: HOT_HONEY_ALMONDS,
    note: 'The hot honey almonds, with cinnamon instead of chili powder.',
  },
]
