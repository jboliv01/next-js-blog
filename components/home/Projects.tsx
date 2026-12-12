import projectsData from '@/data/projectsData'
import Card from '@/components/Card'
import GraphLink from '@/components/graph/GraphLink'
import type { Graph } from '@/components/graph/types'

// Project cards. Tool pills come from the graph's `uses` edges, as in Experience.
export default function Projects({ graph }: { graph: Graph | null }) {
  const label = new Map(graph?.nodes.map((n) => [n.id, n.label]) ?? [])
  const toolsOf = (id?: string) =>
    (graph?.links ?? [])
      .filter((l) => l.rel === 'uses' && l.source === id && label.has(l.target))
      .map((l) => l.target)

  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {projectsData.map((project) => (
        <Card
          key={project.title}
          title={project.title}
          description={project.description}
          imgSrcs={project.imgSrcs}
          links={project.links}
        >
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {toolsOf(project.graphId)
              .slice(0, 4)
              .map((id) => (
                <GraphLink
                  key={id}
                  node={id}
                  className="rounded-full border border-gray-200 px-2.5 py-0.5 text-gray-700 hover:border-primary-500 hover:text-primary-600 dark:border-gray-700 dark:text-gray-300 dark:hover:text-primary-400"
                >
                  {label.get(id)}
                </GraphLink>
              ))}
            {project.graphId && (
              <GraphLink
                node={project.graphId}
                className="text-primary-500 hover:underline dark:text-primary-400"
              >
                Show in graph →
              </GraphLink>
            )}
          </div>
        </Card>
      ))}
    </div>
  )
}
