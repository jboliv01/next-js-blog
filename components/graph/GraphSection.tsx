import { Suspense, type ReactNode } from 'react'
import Link from '@/components/Link'
import KnowledgeGraph from './KnowledgeGraph'
import {
  DOMAIN_OF,
  HERO_CANVAS_CLASS,
  HERO_INNER_CLASS,
  HERO_ROOT_CLASS,
  TYPE_LABEL,
  type Graph,
} from './types'

// The interactive graph plus a plain-HTML list of the same data (keyboard and
// screen-reader friendly, and indexable). Used by the landing page and /graph. `intro` is
// the landing page's name-and-title block, which the graph lays out with itself.
export default function GraphSection({ graph, intro }: { graph: Graph | null; intro?: ReactNode }) {
  if (!graph) {
    return (
      <>
        {intro}
        <p className="py-12">
          No graph data yet. Run <code>yarn graph</code> to generate <code>public/graph.json</code>.
        </p>
      </>
    )
  }

  const types = Object.keys(graph.nodeTypes).filter((t) => graph.stats.byType[t] > 0)
  const byId = new Map(graph.nodes.map((n) => [n.id, n]))

  return (
    <>
      {/* Suspense: the component reads ?node= / ?path= with useSearchParams, which needs a
          boundary for the page to stay statically rendered. */}
      <Suspense
        fallback={
          <div className={HERO_ROOT_CLASS}>
            <div className={HERO_INNER_CLASS}>
              {intro && (
                <div className="relative z-10 xl:col-start-1 xl:row-start-1 xl:max-w-xl">
                  {intro}
                </div>
              )}
              <div
                className={`border-y border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900 ${HERO_CANVAS_CLASS}`}
              />
            </div>
          </div>
        }
      >
        <KnowledgeGraph graph={graph} intro={intro} />
      </Suspense>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100">
          Browse the graph as a list
        </summary>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          {types.map((type) => (
            <div key={type}>
              <h3 className="mb-2 font-semibold text-gray-900 dark:text-gray-100">
                {TYPE_LABEL[type] ?? type}{' '}
                <span className="font-normal text-gray-500">({graph.stats.byType[type]})</span>
              </h3>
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
                      <li key={n.id} data-domain={DOMAIN_OF[type]}>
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
            </div>
          ))}
        </div>
      </details>
    </>
  )
}
