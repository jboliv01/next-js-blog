// Shape of public/graph.json, written by scripts/build-graph.mjs.

export type GraphNode = {
  id: string
  type: string
  label: string
  degree: number
  url?: string
  repo?: string
  author?: string
  artist?: string
  status?: string
  role?: string
  year?: number
  date?: string
  current?: boolean
}

export type GraphLink = {
  source: string
  target: string
  rel: string
  note?: string
}

export type GraphTest = {
  test: string
  severity: 'warn' | 'error'
  status: 'pass' | 'warn' | 'error'
  failures: string[]
}

export type Graph = {
  generatedAt: string
  stats: { nodes: number; links: number; byType: Record<string, number> }
  nodeTypes: Record<string, string | null>
  nodes: GraphNode[]
  links: GraphLink[]
  tests: GraphTest[]
}

// Three colour families, one per area of life. Node *type* is shown by the
// filters and labels rather than by a colour of its own, so the palette stays
// at three hues, which is what keeps every pair distinguishable for colour-blind
// readers.
export type Domain = 'work' | 'craft' | 'life'

export const DOMAIN_OF: Record<string, Domain> = {
  org: 'work',
  project: 'work',
  post: 'work',
  tool: 'craft',
  concept: 'craft',
  book: 'life',
  game: 'life',
  album: 'life',
  artist: 'life',
  interest: 'life',
  theme: 'life',
}

export const DOMAIN_LABEL: Record<Domain, string> = {
  work: 'Work & projects',
  craft: 'Tools & concepts',
  life: 'Off the clock',
}

export const TYPE_LABEL: Record<string, string> = {
  org: 'Companies',
  project: 'Projects',
  post: 'Posts',
  tool: 'Tools',
  concept: 'Concepts',
  book: 'Books',
  game: 'Games',
  album: 'Albums',
  artist: 'Artists',
  interest: 'Interests',
  theme: 'Themes',
}

export const TYPE_SINGULAR: Record<string, string> = {
  org: 'Company',
  project: 'Project',
  post: 'Blog post',
  tool: 'Tool',
  concept: 'Concept',
  book: 'Book',
  game: 'Game',
  album: 'Album',
  artist: 'Artist',
  interest: 'Interest',
  theme: 'Theme',
}

// [outgoing wording, incoming wording]
export const REL_LABEL: Record<string, [string, string]> = {
  uses: ['uses', 'used by'],
  applies: ['applies', 'applied in'],
  enables: ['enables', 'enabled by'],
  covers: ['covers', 'covered in'],
  explores: ['explores', 'explored in'],
  part_of: ['part of', 'includes'],
  related: ['related to', 'related to'],
}

// "Show in graph" links elsewhere on the page talk to the graph through this window event.
// The graph sets `handled` when it acts, so the link knows to scroll instead of navigating.
export const GRAPH_FOCUS_EVENT = 'knowledge-graph:focus'
export type GraphFocusDetail = {
  node?: string
  path?: string[]
  handled?: boolean
}

// Layout of the graph section, shared by the graph and its loading placeholder.
//
// Below xl it is stacked inside the site column: intro, routes, canvas (a band as wide as
// the window), panel. From xl up it is a hero: the root breaks out of the site column to
// the full window width and one screen's height (less the header), the canvas fills it,
// and the intro, routes and panel are laid over it on a grid aligned with the site column.
// The body clips horizontal overflow, because 100vw includes the scrollbar's width.
// 4.25rem is the header's height, so the tour bar sits on the first screen; the 520px floor
// keeps that true for short laptop windows with browser toolbars.
export const HERO_ROOT_CLASS =
  'relative xl:left-1/2 xl:h-[calc(100svh_-_4.25rem)] xl:max-h-[920px] xl:min-h-[520px] xl:w-screen xl:-translate-x-1/2'
// Not positioned, so the absolutely positioned canvas resolves against the root.
export const HERO_INNER_CLASS =
  'flex flex-col xl:pointer-events-none xl:mx-auto xl:grid xl:h-full xl:max-w-5xl xl:grid-cols-[minmax(0,1fr)_23rem] xl:grid-rows-[auto_minmax(0,1fr)_auto] xl:gap-x-8 xl:gap-y-4 xl:py-6'
// transform-none at xl: a transform would make the canvas a stacking context and trap its
// search box under the panel.
export const HERO_CANVAS_CLASS =
  'relative left-1/2 h-[45svh] min-h-[320px] w-screen -translate-x-1/2 xl:absolute xl:inset-0 xl:h-auto xl:min-h-0 xl:w-auto xl:transform-none xl:border-y-0'

// Domain colors are CSS variables (--kg-work, --kg-craft, --kg-life, --kg-halo) set for the
// whole page from the active color scheme: see colorSchemes.js and tailwind.config.js.
// A scheme may also outline a domain (--kg-<domain>-ring), which is how the two-color scheme
// draws one domain hollow; without it the ring is invisible.
export const DOMAIN_BG: Record<Domain, string> = {
  work: 'bg-[var(--kg-work)] ring-1 ring-inset ring-[var(--kg-work-ring,transparent)]',
  craft: 'bg-[var(--kg-craft)] ring-1 ring-inset ring-[var(--kg-craft-ring,transparent)]',
  life: 'bg-[var(--kg-life)] ring-1 ring-inset ring-[var(--kg-life-ring,transparent)]',
}
// The outline of a node on the canvas: the scheme's ring if it has one, else the canvas
// color, which separates the node from the edges behind it.
export const DOMAIN_STROKE: Record<Domain, string> = {
  work: 'var(--kg-work-ring, var(--kg-halo))',
  craft: 'var(--kg-craft-ring, var(--kg-halo))',
  life: 'var(--kg-life-ring, var(--kg-halo))',
}
