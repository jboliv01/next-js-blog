import { Suspense, type ReactNode } from 'react'
import KnowledgeGraph from './KnowledgeGraph'
import { HERO_CANVAS_CLASS, HERO_INNER_CLASS, HERO_ROOT_CLASS, type Graph } from './types'

// The interactive graph, with a placeholder of the same shape while it loads. Used by the
// landing page and /graph. `intro` is the landing page's name-and-title block, which the
// graph lays out with itself.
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

  return (
    <>
      {/* Suspense: the component reads ?node= / ?path= with useSearchParams, which needs a
          boundary for the page to stay statically rendered. */}
      <Suspense
        fallback={
          <div className={HERO_ROOT_CLASS}>
            <div className={HERO_INNER_CLASS}>
              {intro && <div className="relative z-10 xl:col-start-1 xl:row-start-1">{intro}</div>}
              <div
                className={`border-y border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900 ${HERO_CANVAS_CLASS}`}
              />
            </div>
          </div>
        }
      >
        <KnowledgeGraph graph={graph} intro={intro} />
      </Suspense>
    </>
  )
}
