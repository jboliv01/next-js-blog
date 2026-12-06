import experience from '@/data/experience'
import GraphLink from '@/components/graph/GraphLink'
import type { Graph } from '@/components/graph/types'

// Work history from data/experience.ts. Tools come from the graph's `uses` edges for each
// company, so they are maintained in one place.
export default function Experience({ graph }: { graph: Graph | null }) {
  const label = new Map(graph?.nodes.map((n) => [n.id, n.label]) ?? [])
  const toolsOf = (ids: string[]) =>
    [
      ...new Set(
        (graph?.links ?? [])
          .filter((l) => l.rel === 'uses' && ids.includes(l.source))
          .map((l) => l.target)
      ),
    ].filter((id) => label.has(id))

  return (
    <ol className="relative space-y-10 border-l border-gray-200 pl-6 dark:border-gray-800">
      {experience.map((job) => {
        const tools = toolsOf(job.graphIds)
        const dates = job.current
          ? `${job.start ? `${job.start} – ` : ''}Present`
          : [job.start, job.end].filter(Boolean).join(' – ')
        return (
          <li key={job.company} className="relative">
            <span
              aria-hidden
              className={`absolute -left-[1.85rem] top-1.5 h-3 w-3 rounded-full border-2 border-white dark:border-gray-950 ${
                job.current ? 'bg-primary-500' : 'bg-gray-400 dark:bg-gray-600'
              }`}
            />
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {job.title}
                <span className="font-normal text-gray-500 dark:text-gray-400">
                  {' '}
                  · {job.company}
                </span>
              </h3>
              {(dates || job.location) && (
                <p className="shrink-0 text-sm text-gray-500 dark:text-gray-400">
                  {[dates, job.location].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
            {job.highlights.length > 0 && (
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-gray-700 marker:text-gray-400 dark:text-gray-300">
                {job.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              {tools.map((id) => (
                <GraphLink
                  key={id}
                  node={id}
                  className="rounded-full border border-gray-200 px-2.5 py-0.5 text-gray-700 hover:border-primary-500 hover:text-primary-600 dark:border-gray-700 dark:text-gray-300 dark:hover:text-primary-400"
                >
                  {label.get(id)}
                </GraphLink>
              ))}
              {job.graphIds[0] && (
                <GraphLink
                  node={job.graphIds[0]}
                  className="text-primary-500 hover:underline dark:text-primary-400"
                >
                  Show in graph →
                </GraphLink>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
