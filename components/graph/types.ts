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
