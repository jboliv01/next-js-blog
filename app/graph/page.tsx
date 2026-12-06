import { Suspense } from 'react'
import { existsSync, readFileSync } from 'fs'
import path from 'path'
import { genPageMetadata } from 'app/seo'
import KnowledgeGraph from '@/components/graph/KnowledgeGraph'
import Link from '@/components/Link'
import { DOMAIN_OF, TYPE_LABEL, type Graph } from '@/components/graph/types'

export const metadata = genPageMetadata({
  title: 'Knowledge Graph',
  description:
    'An interactive map of the tools I use, the ideas I care about, and the books and games that fill the rest of my time.',
})

// public/graph.json is written by scripts/build-graph.mjs before `dev` and `build`.
function loadGraph(): Graph | null {
  const file = path.join(process.cwd(), 'public', 'graph.json')
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Graph) : null
}

export default function GraphPage() {
  const graph = loadGraph()
  if (!graph) {
    return (
      <p className="py-12">
        No graph data yet. Run <code>yarn graph</code> to generate <code>public/graph.json</code>.
      </p>
    )
  }

  const types = Object.keys(graph.nodeTypes).filter((t) => graph.stats.byType[t] > 0)
  const byId = new Map(graph.nodes.map((n) => [n.id, n]))

  return (
    <div className="py-6">
      <div className="mb-6 space-y-2">
        <h1 className="text-3xl font-extrabold leading-9 tracking-tight text-gray-900 dark:text-gray-100 sm:text-4xl">
          Knowledge Graph
        </h1>
        <p className="max-w-2xl text-gray-500 dark:text-gray-400">
          Everything on this site, and a fair bit of what's not, as one connected map. Work on the
          left, tools and ideas on the right, the rest of life underneath. Start anywhere.
        </p>
      </div>

      {/* Suspense: the component reads ?node= / ?path= with useSearchParams, which needs a boundary
          for the page to stay statically rendered. */}
      <Suspense
        fallback={
          <div className="h-[55vh] min-h-[360px] rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900 lg:h-[640px]" />
        }
      >
        <KnowledgeGraph graph={graph} />
      </Suspense>

      {/* Plain-text version of the same data: keyboard and screen-reader friendly, and indexable. */}
      <details className="mt-8 text-sm">
        <summary className="cursor-pointer text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100">
          Browse the graph as a list
        </summary>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          {types.map((type) => (
            <section key={type}>
              <h2 className="mb-2 font-semibold text-gray-900 dark:text-gray-100">
                {TYPE_LABEL[type] ?? type}{' '}
                <span className="font-normal text-gray-500">({graph.stats.byType[type]})</span>
              </h2>
              <ul className="space-y-2">
                {graph.nodes
                  .filter((n) => n.type === type)
                  .sort((a, b) => b.degree - a.degree)
                  .map((n) => {
                    const href = n.url ?? n.repo
                    const related = graph.links
                      .filter((l) => l.source === n.id || l.target === n.id)
                      .map((l) => byId.get(l.source === n.id ? l.target : l.source)?.label)
                      .filter(Boolean)
                    return (
                      <li key={n.id} id={`node-${n.id}`} data-domain={DOMAIN_OF[type]}>
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {href ? (
                            <Link href={href} className="text-primary-500 hover:underline">
                              {n.label}
                            </Link>
                          ) : (
                            n.label
                          )}
                        </span>
                        {n.author && <span className="text-gray-500"> · {n.author}</span>}
                        {related.length > 0 && (
                          <span className="block text-xs text-gray-500 dark:text-gray-400">
                            {related.join(' · ')}
                          </span>
                        )}
                      </li>
                    )
                  })}
              </ul>
            </section>
          ))}
        </div>
      </details>
    </div>
  )
}
