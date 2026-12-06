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
  path?: [string, string]
  handled?: boolean
}

// Canvas height, shared by the graph and its loading placeholder. On large screens it is
// capped to the viewport so the whole canvas is visible when scrolled to #graph.
export const CANVAS_HEIGHT_CLASS =
  'h-[55vh] min-h-[360px] lg:h-[min(640px,calc(100vh_-_19rem))] lg:min-h-[420px]'
export const PANEL_MAX_HEIGHT_CLASS = 'lg:max-h-[min(640px,calc(100vh_-_19rem))]'

// Domain colours as CSS variables (validated palette; see KnowledgeGraph). Put
// PALETTE_VARS_CLASS on any ancestor to use DOMAIN_BG outside the graph, e.g. chips.
export const PALETTE_VARS_CLASS =
  '[--kg-craft:#00b894] [--kg-halo:#f9fafb] [--kg-life:#f47230] [--kg-work:#257de0] dark:[--kg-craft:#00a888] dark:[--kg-halo:#111827] dark:[--kg-life:#e76624] dark:[--kg-work:#338ced]'
export const DOMAIN_BG: Record<Domain, string> = {
  work: 'bg-[var(--kg-work)]',
  craft: 'bg-[var(--kg-craft)]',
  life: 'bg-[var(--kg-life)]',
}
