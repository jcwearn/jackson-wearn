import { describe, expect, it } from 'vitest'
import { categories, projects } from './projects'

// Every file under public/projects/, so a picture path can be checked against
// what is really committed.
const files = Object.keys(import.meta.glob('../../../public/projects/*', { query: '?url' })).map(
  (path) => `/projects/${path.split('/').pop()}`,
)

// These guard the edits this file invites: adding an entry as each public
// mirror goes live. They catch typos and omissions, not whether the URL is
// actually reachable -- that is a human check before adding the entry.
describe('projects', () => {
  it('has at least one project', () => {
    expect(projects.length).toBeGreaterThan(0)
  })

  it.each(projects.map((p) => [p.name, p] as const))('%s is complete', (_name, project) => {
    expect(project.name.trim()).not.toBe('')
    expect(project.blurb.trim()).not.toBe('')
    expect(project.tags.length).toBeGreaterThan(0)
    expect(project.tags.every((t) => t.trim() !== '')).toBe(true)
  })

  // This used to require a "-public" suffix on every source, back when every
  // project here was a private repo published as a snapshot. Several are now
  // public in place and have no suffix, so the rule is relaxed -- deliberately,
  // and to the thing it was actually protecting against.
  //
  // The suffix was never the point. The point is that linking the private
  // original of a mirrored repo reads as completely correct in review and gives
  // every logged-out visitor a 404, because a private repo returns 200 to its
  // owner. That risk exists only where a mirror exists, so name those.
  const MIRRORED = [
    'borderline',
    'anupamaandjackson',
    'cf-worker-email',
    'homeassistant-config',
    'k3s-cluster',
  ]

  it.each(projects.map((p) => [p.name, p] as const))('%s links to public source', (_n, project) => {
    const match = /^https:\/\/github\.com\/jcwearn\/([\w.-]+)$/.exec(project.source)
    expect(match, `${project.source} is not a github.com/jcwearn repo URL`).not.toBeNull()

    const repo = match![1]
    expect(MIRRORED, `${repo} is mirrored; link ${repo}-public instead`).not.toContain(repo)
  })

  it.each(projects.map((p) => [p.name, p] as const))('%s has a valid live url', (_n, project) => {
    if (project.url !== undefined) {
      expect(project.url).toMatch(/^https:\/\//)
    }
  })

  // source doubles as the React key on the portfolio page.
  it('has a unique source per project', () => {
    const sources = projects.map((p) => p.source)
    expect(new Set(sources).size).toBe(sources.length)
  })

  it.each(projects.map((p) => [p.name, p] as const))('%s has a known category', (_n, project) => {
    expect(categories.map((c) => c.id)).toContain(project.category)
  })

  // A category with nothing in it renders a heading and an empty grid, which
  // looks like a bug to a visitor and like nothing at all in the tests.
  it.each(categories.map((c) => [c.label, c] as const))('%s has projects', (_l, category) => {
    expect(projects.filter((p) => p.category === category.id).length).toBeGreaterThan(0)
  })

  it.each(categories.map((c) => [c.label, c] as const))('%s is described', (_l, category) => {
    expect(category.label.trim()).not.toBe('')
    expect(category.blurb.trim()).not.toBe('')
  })
})

// The Selected work window and the Browser window read these fields.
describe('featured projects and pictures', () => {
  it('features at least one project', () => {
    expect(projects.some((p) => p.featured)).toBe(true)
  })

  // The desktop plan asks for a screenshot of each project with a live site.
  it.each(projects.filter((p) => p.url).map((p) => [p.name, p] as const))(
    '%s has a picture, because it has a live site',
    (_n, project) => {
      expect(project.picture, `${project.name} has a url but no screenshot`).toBeDefined()
    },
  )

  it.each(projects.filter((p) => p.picture).map((p) => [p.name, p] as const))(
    '%s points at a committed picture and describes it',
    (_n, project) => {
      expect(files).toContain(project.picture!.src)
      expect(project.picture!.alt.trim()).not.toBe('')
    },
  )

  // World Clock sends X-Frame-Options: DENY, and this site would show itself.
  it('marks the sites that cannot be framed', () => {
    const blocked = projects.filter((p) => p.noEmbed).map((p) => p.url)
    expect(blocked).toEqual(['https://jacksonwearn.com', 'https://clock.jacksonwearn.com'])
  })
})
