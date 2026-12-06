// Shape of public/graph.json, written by scripts/build-graph.mjs.

export type GraphNode = {
  id: string
  type: string
  label: string
  degree: number
  url?: string
  repo?: string
  author?: string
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
export const HERO_ROOT_CLASS =
  'relative xl:left-1/2 xl:h-[calc(100svh_-_4.5rem)] xl:max-h-[920px] xl:min-h-[640px] xl:w-screen xl:-translate-x-1/2'
// Not positioned, so the absolutely positioned canvas resolves against the root.
export const HERO_INNER_CLASS =
  'flex flex-col xl:pointer-events-none xl:mx-auto xl:grid xl:h-full xl:max-w-5xl xl:grid-cols-[minmax(0,1fr)_24rem] xl:grid-rows-[auto_minmax(0,1fr)_auto] xl:gap-x-6 xl:gap-y-4 xl:py-6'
// transform-none at xl: a transform would make the canvas a stacking context and trap its
// search box under the panel.
export const HERO_CANVAS_CLASS =
  'relative left-1/2 h-[55vh] min-h-[360px] w-screen -translate-x-1/2 xl:absolute xl:inset-0 xl:h-auto xl:min-h-0 xl:w-auto xl:transform-none xl:border-t-0'

// Domain colours as CSS variables (validated palette; see KnowledgeGraph). Put
// PALETTE_VARS_CLASS on any ancestor to use DOMAIN_BG outside the graph, e.g. chips.
export const PALETTE_VARS_CLASS =
  '[--kg-craft:#00b894] [--kg-halo:#f9fafb] [--kg-life:#f47230] [--kg-work:#257de0] dark:[--kg-craft:#00a888] dark:[--kg-halo:#111827] dark:[--kg-life:#e76624] dark:[--kg-work:#338ced]'
export const DOMAIN_BG: Record<Domain, string> = {
  work: 'bg-[var(--kg-work)]',
  craft: 'bg-[var(--kg-craft)]',
  life: 'bg-[var(--kg-life)]',
}
