// ---------------------------------------------------------------------------
// Everything on the portfolio page comes from this file.
// Edit here, not in Portfolio.tsx.
//
// `source` is public source. For most of these that is a snapshot mirror: the
// private repo stays canonical and a CI job publishes a filtered tree to
// <name>-public on every merge. A few are simply public repos. Either way, only
// add an entry once a logged-out visitor can actually open the link -- a
// portfolio pointing at a 404 is worse than a shorter portfolio.
// ---------------------------------------------------------------------------

export type Category = 'sites' | 'games' | 'infrastructure' | 'tooling'

export type Project = {
  name: string
  category: Category
  /** Live site. Omitted for projects that are not a website. */
  url?: string
  /** Public source: a mirror for the private repos, the repo itself otherwise. */
  source: string
  blurb: string
  tags: string[]
  /** Listed in the Selected work window. Featured projects with no picture get a text card. */
  featured?: boolean
  /** A screenshot of the live site, a file under public/projects/. */
  picture?: { src: string; alt: string }
  /**
   * Set where the live site cannot be shown inside the desktop's Browser window:
   * World Clock answers with X-Frame-Options: DENY, and this site would show
   * itself inside itself. Visit then opens a new tab.
   */
  noEmbed?: boolean
}

/**
 * Declaration order is page order, which is why this is an array and not a map.
 * Keeping it here rather than in Portfolio.tsx means adding a group is a content
 * edit like everything else on this page.
 */
export const categories: { id: Category; label: string; blurb: string }[] = [
  {
    id: 'sites',
    label: 'Sites',
    blurb: 'Things you can open and use.',
  },
  {
    id: 'games',
    label: 'Games',
    blurb: 'Things you can play. One is solo and daily; the other needs a room full of phones.',
  },
  {
    id: 'infrastructure',
    label: 'Homelab & infrastructure',
    blurb: 'A house and a cluster, both run from a git repo.',
  },
  {
    id: 'tooling',
    label: 'Developer tooling',
    blurb: 'Small things built to remove a recurring chore.',
  },
]

export const projects: Project[] = [
  {
    name: 'Anupama & Jackson',
    category: 'sites',
    url: 'https://anupamaandjackson.com',
    source: 'https://github.com/jcwearn/anupamaandjackson-public',
    blurb:
      'A wedding site giving every guest a different schedule with no accounts, sessions or backend. Each guest’s record is encrypted under a key derived from their own name and they all ship in one static file, so entering your name opens exactly one envelope.',
    tags: ['React', 'TypeScript', 'Web Crypto', 'Vite SSG'],
    featured: true,
    picture: {
      src: '/projects/anupama.jpg',
      alt: 'The wedding site: a pink page headed Anupama & Jackson, with a couple photographed in an arched frame.',
    },
  },
  {
    name: 'Jackson Wearn',
    category: 'sites',
    url: 'https://jacksonwearn.com',
    source: 'https://github.com/jcwearn/jackson-wearn',
    blurb:
      'The site you are reading, served by one Cloudflare Worker that also handles the contact form: it rate-limits per client address, checks the origin, validates the payload and delivers it as mail through Email Routing. The resume page renders from the same JSON that builds the PDF, refreshed on a schedule so editing the resume reaches the site without touching this repo.',
    tags: ['React', 'TypeScript', 'Vite', 'Tailwind', 'Cloudflare Workers', 'Email Routing'],
    noEmbed: true,
    picture: {
      src: '/projects/jackson-wearn.jpg',
      alt: 'This site: a dark topographic desktop with an About window and a Selected work window open.',
    },
  },
  {
    name: 'World Clock',
    category: 'sites',
    url: 'https://clock.jacksonwearn.com',
    source: 'https://github.com/jcwearn/world-clock',
    blurb:
      'Digital clocks for the timezones I care about, where editing any one of them pins a hypothetical moment and converts it across all the others — for questions like “if it’s 7pm Eastern, what time is it in India?”. One build, two deploy targets: a container image served by unprivileged nginx, and Cloudflare Pages.',
    tags: ['React', 'TypeScript', 'Luxon', 'shadcn/ui', 'Docker'],
    featured: true,
    noEmbed: true,
    picture: {
      src: '/projects/clock.jpg',
      alt: 'World Clock showing a single New York clock card on a black page, with 24-hour and Add clock controls.',
    },
  },

  {
    name: 'Borderline',
    category: 'games',
    url: 'https://borderline.golf',
    source: 'https://github.com/jcwearn/borderline-public',
    blurb:
      'A daily geography puzzle scored like golf: cross from one country to another in as few as possible, on an unlabelled globe where a country’s name costs you. Each day’s puzzle is derived from the date and a server-side salt, so none of it exists before its day.',
    tags: ['TypeScript', 'React', 'three.js', 'Cloudflare Pages'],
    featured: true,
    picture: {
      src: '/projects/borderline.jpg',
      alt: 'Borderline’s welcome card over a dark globe, explaining how to cross the world by land in as few countries as possible.',
    },
  },
  {
    name: 'Hivemind',
    category: 'games',
    url: 'https://hivemind.jacksonwearn.com',
    source: 'https://github.com/jcwearn/hivemind',
    blurb:
      'A Jackbox-style party game where one snake is steered by the whole room: the board goes on a television, phones join by QR code, and every tick the server tallies the votes and the plurality direction wins. Go, htmx and server-sent events — no WebSocket, no database, and a room’s entire state owned by a single goroutine rather than a mutex.',
    tags: ['Go', 'htmx', 'SSE', 'templ', 'Cloudflare Containers'],
    featured: true,
    picture: {
      src: '/projects/hivemind.jpg',
      alt: 'Hivemind’s landing page: the green word HIVEMIND, the line one snake, everybody steers, and Host a game and Join controls.',
    },
  },

  {
    name: 'k3s-cluster',
    category: 'infrastructure',
    source: 'https://github.com/jcwearn/k3s-cluster-public',
    blurb:
      'A three-node k3s cluster running about 25 self-hosted services, where every change is a pull request FluxCD reconciles into the running system. Secrets are SOPS-encrypted in the repo and the topology is substituted in at reconcile time, so the repo itself is portable.',
    tags: ['Kubernetes', 'Flux CD', 'Helm', 'SOPS', 'Renovate'],
  },
  {
    name: 'homeassistant-config',
    category: 'infrastructure',
    source: 'https://github.com/jcwearn/homeassistant-config-public',
    blurb:
      'A house run from a git repo: every automation and dashboard is declarative YAML with no UI-editor state. CI runs a real Home Assistant config check in Docker before anything reaches the house.',
    tags: ['Home Assistant', 'SOPS', 'GitHub Actions', 'Zigbee2MQTT'],
  },
  {
    name: 'alert-agent',
    category: 'infrastructure',
    source: 'https://github.com/jcwearn/alert-agent',
    blurb:
      'Alertmanager hands each firing alert in the cluster to Claude Code, run headless in its own Kubernetes Job. Small, reversible fixes go through a fixed set of controller tools, each logged before it runs; anything bigger becomes a pull request against the GitOps repo for me to review. A web UI shows incident history and transcripts, plus a chat that resumes the agent’s session for a pending change.',
    tags: ['Go', 'Claude Code', 'Kubernetes', 'templ', 'MCP'],
    featured: true,
  },
  {
    name: 'agent-hub',
    category: 'infrastructure',
    source: 'https://github.com/jcwearn/agent-hub',
    blurb:
      'A self-hosted, claude.ai-style workbench for running many Claude Code sessions against my repos at once, each in its own Kubernetes pod with a persistent workspace. The pods never see the Anthropic token: a credential proxy in the Go controller holds it and hands each session its own bearer token, and a policy-enforcing GitHub proxy keeps sessions from merging, deleting or changing settings. The SPA follows sessions over SSE and works on a phone.',
    tags: ['Go', 'TypeScript', 'Claude Agent SDK', 'Kubernetes', 'React', 'Postgres'],
  },
  {
    name: 'ansible-runner',
    category: 'infrastructure',
    source: 'https://github.com/jcwearn/ansible-runner',
    blurb:
      'A thirteen-line Ansible image for cluster CronJobs, where the container is the playbook command. Deliberately trivial, and deliberately not special: it builds, releases and publishes through the same shared workflows every other repo here uses, which is the whole point of having them.',
    tags: ['Docker', 'Ansible', 'GitHub Actions', 'GHCR'],
  },

  {
    name: 'resume',
    category: 'tooling',
    source: 'https://github.com/jcwearn/resume',
    blurb:
      'My resume built from YAML through Jinja2 and LaTeX, so adding a job is fifteen lines and never touching TeX. One function feeds both the PDF and the JSON this site renders, so the two cannot disagree about what it says.',
    tags: ['Python', 'Jinja2', 'LaTeX', 'Make', 'GitHub Actions'],
  },
  {
    name: 'workflows',
    category: 'tooling',
    source: 'https://github.com/jcwearn/workflows',
    blurb:
      'The shared CI and release pipeline behind most of these repos: Go, Node, Python and Docker builds, label-driven semver, and the job that publishes a private repo as a public snapshot. That last one syncs a file tree and never commits or refs, because GitHub serves closed pull request refs forever — so a repo that once had a secret on a branch can never safely be made public.',
    tags: ['GitHub Actions', 'Bash', 'rsync', 'gitleaks'],
  },
  {
    name: 'renovate-config',
    category: 'tooling',
    source: 'https://github.com/jcwearn/renovate-config',
    blurb:
      'The one Renovate preset every repo here extends, written into each new repo by the bot’s onboarding PR so nobody configures it by hand. It adds a release-age delay for PyPI to match npm, since non-major updates automerge, and a regex manager that turns “# renovate:” comments into real update PRs. Three pinned versions had carried that annotation without a single PR before the manager existed.',
    tags: ['Renovate', 'JSON', 'Regex', 'Dependency management'],
  },
]
