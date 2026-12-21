/**
 * What the Games launcher shows beside a game, keyed by its source in projects.ts.
 * Everything here restates that project's blurb. A game with no entry still gets
 * its page, without the kind and the facts.
 */
export type GameFacts = { kind: string; facts: { label: string; value: string }[] }

export const gameFacts: Record<string, GameFacts> = {
  'https://github.com/jcwearn/borderline-public': {
    kind: 'Daily geography puzzle',
    facts: [
      { label: 'Scored', value: 'Like golf' },
      { label: 'New puzzle', value: 'Every day' },
      { label: 'Costs you', value: 'A country’s name' },
    ],
  },
  'https://github.com/jcwearn/hivemind': {
    kind: 'Party game',
    facts: [
      { label: 'Players', value: 'The whole room' },
      { label: 'Snakes', value: 'One' },
      { label: 'You need', value: 'A TV and phones' },
    ],
  },
  'https://github.com/jcwearn/slug.zone': {
    kind: 'First-person shooter',
    facts: [
      { label: 'Game', value: 'Salt Shaker' },
      { label: 'Weapon', value: 'A salt shaker' },
      { label: 'Enemies', value: 'Slugs' },
    ],
  },
}
