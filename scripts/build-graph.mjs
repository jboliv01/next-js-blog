// Builds the knowledge graph from data/graph/*.yml and blog frontmatter, then
// runs dbt-style tests over it and writes public/graph.json.
// Tests with severity `error` exit non-zero, which fails `yarn build`.
//
//   node ./scripts/build-graph.mjs

import { readFileSync, readdirSync, writeFileSync } from 'fs'
import path from 'path'
import yaml from 'js-yaml'
import matter from 'gray-matter'

const root = process.cwd()
const graphDir = path.join(root, 'data', 'graph')
const blogDir = path.join(root, 'data', 'blog')
const outFile = path.join(root, 'public', 'graph.json')

const load = (file) => yaml.load(readFileSync(path.join(graphDir, file), 'utf8'))
const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

export function buildGraph() {
  const schema = load('schema.yml')
  const nodeFile = load('nodes.yml') ?? {}
  const edgeFile = load('edges.yml') ?? []

  const nodes = []
  const links = []
  const results = [] // { test, severity, failures: string[] }
  const test = (name, severity, failures) => results.push({ test: name, severity, failures })

  // ---- nodes ---------------------------------------------------------------
  for (const [type, list] of Object.entries(nodeFile)) {
    for (const node of list ?? []) nodes.push({ ...node, type })
  }

  // Posts come from blog frontmatter. Drafts are skipped because they have no public page.
  const posts = readdirSync(blogDir)
    .filter((f) => /\.mdx?$/.test(f))
    .map((f) => ({ slug: f.replace(/\.mdx?$/, ''), data: matter.read(path.join(blogDir, f)).data }))
    .filter(({ data }) => data.draft !== true && String(data.draft).toLowerCase() !== 'true')
    .filter(({ data }) => Array.isArray(data.entities) && data.entities.length > 0)

  for (const { slug, data } of posts) {
    nodes.push({
      id: slug,
      type: 'post',
      label: data.title,
      url: `/blog/${slug}`,
      date: data.date instanceof Date ? data.date.toISOString().slice(0, 10) : data.date,
    })
  }

  // ---- edges ---------------------------------------------------------------
  const parseFailures = []
  for (const raw of edgeFile) {
    const [spec, ...noteParts] = String(raw).split(' | ')
    const parts = spec.trim().split(/\s+/)
    if (parts.length !== 3) {
      parseFailures.push(`"${raw}" should be "<from> <relationship> <to>"`)
      continue
    }
    const [source, rel, target] = parts
    const note = noteParts.join(' | ').trim() || undefined
    links.push({ source, rel, target, ...(note && { note }), origin: 'edges.yml' })
  }
  for (const { slug, data } of posts) {
    for (const target of data.entities) {
      links.push({ source: slug, rel: 'covers', target, origin: `data/blog/${slug}` })
    }
  }
  test('edges_parse', 'error', parseFailures)

  // ---- tests ---------------------------------------------------------------
  const byId = new Map()
  const dupes = []
  for (const n of nodes) {
    if (byId.has(n.id)) dupes.push(`${n.id} (${byId.get(n.id).type} and ${n.type})`)
    byId.set(n.id, n)
  }
  test('unique_node_ids', 'error', dupes)

  test(
    'node_id_format',
    'error',
    nodes.filter((n) => typeof n.id !== 'string' || !ID_PATTERN.test(n.id)).map((n) => `${n.id}`)
  )

  test(
    'accepted_node_types',
    'error',
    nodes.filter((n) => !schema.node_types[n.type]).map((n) => `${n.id}: ${n.type}`)
  )

  test(
    'not_null_label',
    'error',
    nodes.filter((n) => !n.label).map((n) => n.id)
  )

  const fieldFailures = []
  const statusFailures = []
  for (const n of nodes) {
    const def = schema.node_types[n.type]
    if (!def) continue
    for (const f of def.required ?? []) if (n[f] == null) fieldFailures.push(`${n.id}: ${f}`)
    if (n.status != null && def.status && !def.status.includes(n.status)) {
      statusFailures.push(`${n.id}: "${n.status}" (expected ${def.status.join(', ')})`)
    }
  }
  test('required_fields', 'error', fieldFailures)
  test('accepted_status_values', 'error', statusFailures)

  test(
    'relationships_exist',
    'error',
    links.flatMap((l) =>
      [l.source, l.target]
        .filter((id) => !byId.has(id))
        .map((id) => `${id} (in "${l.source} ${l.rel} ${l.target}", ${l.origin})`)
    )
  )

  test(
    'accepted_edge_types',
    'error',
    links.filter((l) => !schema.edge_types[l.rel]).map((l) => `${l.rel} (${l.origin})`)
  )

  const typeFailures = []
  const noteFailures = []
  for (const l of links) {
    const def = schema.edge_types[l.rel]
    const s = byId.get(l.source)
    const t = byId.get(l.target)
    if (!def || !s || !t) continue
    const ok = (allowed, type) => allowed === '*' || allowed.includes(type)
    if (!ok(def.from, s.type) || !ok(def.to, t.type)) {
      typeFailures.push(`${l.source} (${s.type}) ${l.rel} ${l.target} (${t.type})`)
    }
    if (def.note === 'required' && !l.note) noteFailures.push(`${l.source} ${l.rel} ${l.target}`)
  }
  test('edge_endpoint_types', 'error', typeFailures)
  test('edge_note_required', 'error', noteFailures)

  const seen = new Set()
  const dupeEdges = []
  for (const l of links) {
    const key = `${l.source} ${l.rel} ${l.target}`
    if (seen.has(key)) dupeEdges.push(key)
    seen.add(key)
  }
  test('unique_edges', 'error', dupeEdges)

  const degree = new Map(nodes.map((n) => [n.id, 0]))
  for (const l of links) {
    if (degree.has(l.source)) degree.set(l.source, degree.get(l.source) + 1)
    if (degree.has(l.target)) degree.set(l.target, degree.get(l.target) + 1)
  }
  test(
    'no_orphan_nodes',
    'warn',
    nodes.filter((n) => degree.get(n.id) === 0).map((n) => `${n.id} (${n.type})`)
  )

  const graph = {
    generatedAt: new Date().toISOString(),
    stats: {
      nodes: nodes.length,
      links: links.length,
      byType: Object.fromEntries(
        Object.keys(schema.node_types).map((t) => [t, nodes.filter((n) => n.type === t).length])
      ),
    },
    nodeTypes: Object.fromEntries(
      Object.entries(schema.node_types).map(([t, d]) => [t, d.description ?? null])
    ),
    nodes: nodes.map((n) => ({ ...n, degree: degree.get(n.id) ?? 0 })),
    links: links.map(({ origin, ...l }) => l), // eslint-disable-line @typescript-eslint/no-unused-vars
    tests: results.map(({ test, severity, failures }) => ({
      test,
      severity,
      status: failures.length === 0 ? 'pass' : severity,
      failures,
    })),
  }
  return graph
}

function report(graph) {
  const color = { pass: '\x1b[32m', warn: '\x1b[33m', error: '\x1b[31m' }
  const reset = '\x1b[0m'
  console.log(`\nKnowledge graph: ${graph.stats.nodes} nodes, ${graph.stats.links} edges`)
  for (const t of graph.tests) {
    const label = t.status.toUpperCase().padEnd(5)
    const count = t.failures.length ? ` (${t.failures.length})` : ''
    console.log(`  ${color[t.status]}${label}${reset} ${t.test}${count}`)
    for (const f of t.failures) console.log(`          - ${f}`)
  }
  console.log()
}

const graph = buildGraph()
report(graph)
writeFileSync(outFile, JSON.stringify(graph, null, 2))
console.log(`Wrote ${path.relative(root, outFile)}`)

const errors = graph.tests.filter((t) => t.status === 'error')
if (errors.length) {
  console.error(
    `\n${errors.length} graph test(s) failed. Fix data/graph/*.yml or post frontmatter.`
  )
  process.exit(1)
}
