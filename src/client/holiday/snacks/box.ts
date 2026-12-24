// What one year's snack box page says. Each year is its own entry under
// holiday/snacks/<year>/, so an older box keeps its page when a new one is added.

export type Treat = {
  name: string
  // Where the recipe is published, shown beside the link.
  source: string
  url: string
  // For a treat made differently from the recipe it links to.
  note?: string
  // What was swapped to make the recipe vegan.
  swap?: string
}

export type Section = {
  title: string
  treats: Treat[]
}

export type Photo = {
  src: string
  alt: string
}

export type SnackBox = {
  sections: Section[]
  // In-progress photos, shown under the treats. Empty hides the section.
  photos: Photo[]
}
