import { genPageMetadata } from 'app/seo'
import GraphSection from '@/components/graph/GraphSection'
import { loadGraph } from '@/components/graph/loadGraph'

// Full-page view of the graph. The landing page embeds the same section; this route
// stays so existing /graph?node=… and /graph?path=… links keep working.
export const metadata = genPageMetadata({
  title: 'Knowledge Graph',
  description:
    'An interactive map of the tools I use, the ideas I care about, and the books and games that fill the rest of my time.',
})

export default function GraphPage() {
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
      <GraphSection graph={loadGraph()} />
    </div>
  )
}
