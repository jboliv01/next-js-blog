import experience, { certifications, education, type Highlight, type Role } from '@/data/experience'
import GraphLink from '@/components/graph/GraphLink'
import type { Graph } from '@/components/graph/types'

const span = (r: Role) => `${r.start} – ${r.end ?? 'Present'}`

function Highlights({ items, compact = false }: { items: Highlight[]; compact?: boolean }) {
  if (!items.length) return null
  return (
    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-gray-700 marker:text-gray-400 dark:text-gray-300">
      {items.map((h) => (
        <li key={h.text} data-nodes={h.nodes.join(' ')} className="rounded-sm">
          {compact
            ? h.short.split(/((?:\$|\b)\d[\d,]*[M%]?\+?)/g).map((part, i) =>
                i % 2 && !/^20\d\d$/.test(part) ? (
                  <strong key={i} className="font-semibold text-gray-900 dark:text-gray-100">
                    {part}
                  </strong>
                ) : (
                  part
                )
              )
            : h.text}
        </li>
      ))}
    </ul>
  )
}

// Work history from data/experience.ts, one block per company with its roles beneath.
// Tools come from the graph's `uses` edges for each company, so they are maintained in one place.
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
    <div>
      <ol className="relative space-y-10 border-l border-gray-200 pl-6 dark:border-gray-800">
        {experience.map((job) => {
          const tools = toolsOf(job.graphIds)
          const more = job.roles.flatMap((role) => role.highlights.filter((h) => !h.featured))
          const current = job.roles.some((r) => !r.end)
          const first = job.roles[job.roles.length - 1]
          const last = job.roles[0]
          return (
            // data-exp-company and data-nodes are what the graph's "See in Experience"
            // links scroll to and highlight (components/graph/experienceProof.ts).
            <li
              key={job.company}
              className="relative scroll-mt-24"
              data-exp-company={job.graphIds[0]}
            >
              <span
                aria-hidden
                className={`absolute -left-[1.85rem] top-1.5 h-3 w-3 rounded-full border-2 border-white dark:border-gray-950 ${
                  current ? 'bg-primary-500' : 'bg-gray-400 dark:bg-gray-600'
                }`}
              />
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {job.company}
                </h3>
                <p className="shrink-0 text-sm text-gray-500 dark:text-gray-400">
                  {first.start} – {last.end ?? 'Present'} · {job.location}
                </p>
              </div>

              <div className="mt-2 space-y-4">
                {job.roles.map((role) => (
                  <div key={role.title}>
                    <h4 className="font-medium text-gray-800 dark:text-gray-200">
                      {role.title}
                      {job.roles.length > 1 && (
                        <span className="font-normal text-gray-500 dark:text-gray-400">
                          {' '}
                          · {span(role)}
                        </span>
                      )}
                    </h4>
                    <Highlights items={role.highlights.filter((h) => h.featured)} compact />
                  </div>
                ))}
              </div>

              {more.length > 0 && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-medium text-primary-500 hover:underline">
                    More at {job.company}
                  </summary>
                  <Highlights items={more} />
                </details>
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

      <dl className="mt-10 grid gap-6 text-sm sm:grid-cols-2">
        <div>
          <dt className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Education
          </dt>
          <dd className="text-gray-700 dark:text-gray-300">
            <span className="font-medium text-gray-900 dark:text-gray-100">{education.school}</span>
            , {education.end}
            <br />
            {education.degree}
          </dd>
        </div>
        <div>
          <dt className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Certifications
          </dt>
          {certifications.map((c) => (
            <dd key={c} className="text-gray-700 dark:text-gray-300">
              {c}
            </dd>
          ))}
        </div>
      </dl>
    </div>
  )
}
