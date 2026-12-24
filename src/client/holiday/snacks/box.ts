// What one year's snack box page says. Each year is its own entry under
// holiday/snacks/<year>/, so an older box keeps its page when a new one is added.

export type Treat = {
  name: string
  // Where the recipe is published, shown beside the link.
  source: string
  url: string
  // For a treat made differently from the recipe it links to.
  note?: string
}

export type SnackBox = {
  year: number
  // A note over the whole box, shown above the list.
  note?: { lead: string; detail: string }
  // In the order they were packed.
  treats: Treat[]
}
