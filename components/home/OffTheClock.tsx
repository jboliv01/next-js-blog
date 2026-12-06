import GraphLink from '@/components/graph/GraphLink'
import { DOMAIN_BG, type Graph, type GraphNode } from '@/components/graph/types'

// Books, games and interests, read from the graph (data/graph/nodes.yml) so there is one
// place to update them. Every item jumps to its node in the graph.
export default function OffTheClock({ graph }: { graph: Graph | null }) {
  if (!graph) return null
  const of = (type: string, pred: (n: GraphNode) => boolean = () => true) =>
    graph.nodes.filter((n) => n.type === type && pred(n))

  const reading = of('book', (n) => n.status === 'reading')
  const readYears = [
    ...new Set(of('book', (n) => n.status === 'read' && !!n.year).map((n) => n.year!)),
  ].sort((a, b) => b - a)
  const games = of('game')
  const music = [...of('album'), ...of('artist')]
  const interests = of(
    'interest',
    (n) => n.id !== 'reading' && n.id !== 'video-games' && n.id !== 'music'
  )

  const groups: { title: string; items: GraphNode[] }[] = [
    { title: 'Currently reading', items: reading },
    ...readYears.map((y) => ({
      title: `Read in ${y}`,
      items: of('book', (n) => n.status === 'read' && n.year === y),
    })),
    { title: 'Favorite games', items: games },
    { title: 'Favorite music', items: music },
    { title: 'Also', items: interests },
  ].filter((g) => g.items.length > 0)

  return (
    <div className="grid gap-8 sm:grid-cols-2">
      {groups.map((g) => (
        <div key={g.title}>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {g.title}
          </h3>
          <ul className="flex flex-wrap gap-2">
            {g.items.map((n) => (
              <li key={n.id}>
                <GraphLink
                  node={n.id}
                  className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-3 py-1 text-sm text-gray-800 hover:border-primary-500 hover:text-primary-600 dark:border-gray-700 dark:text-gray-200 dark:hover:text-primary-400"
                >
                  <span aria-hidden className={`h-2 w-2 rounded-full ${DOMAIN_BG.life}`} />
                  <span>
                    {n.label}
                    {(n.author ?? n.artist) && (
                      <span className="text-gray-500 dark:text-gray-400">
                        {' '}
                        · {n.author ?? n.artist}
                      </span>
                    )}
                  </span>
                </GraphLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
