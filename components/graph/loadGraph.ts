import { existsSync, readFileSync } from 'fs'
import path from 'path'
import type { Graph } from './types'

// public/graph.json is written by scripts/build-graph.mjs before `dev` and `build`.
// Server-only: read at build time by the pages that render the graph.
export function loadGraph(): Graph | null {
  const file = path.join(process.cwd(), 'public', 'graph.json')
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Graph) : null
}
