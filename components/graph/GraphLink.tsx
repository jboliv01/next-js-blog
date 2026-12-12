'use client'

import type { ReactNode } from 'react'
import { GRAPH_FOCUS_EVENT, type GraphFocusDetail } from './types'

type Props = {
  node?: string
  path?: string[]
  className?: string
  children: ReactNode
}

// A link that focuses the knowledge graph on a node or path. When the graph is on the
// page it handles the event and we just scroll to it; otherwise (or without JavaScript)
// the href loads the landing page with the deep link applied.
export default function GraphLink({ node, path, className, children }: Props) {
  const query = path ? `path=${path.join(',')}` : `node=${node}`
  const href = `/?${query}#graph`

  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        const detail: GraphFocusDetail = { node, path }
        window.dispatchEvent(new CustomEvent(GRAPH_FOCUS_EVENT, { detail }))
        if (!detail.handled) return
        e.preventDefault()
        // `auto` follows the CSS scroll-behavior, which honours reduced motion.
        const target =
          window.innerWidth < 1280
            ? document.querySelector('[data-tours]')
            : document.getElementById('graph')
        target?.scrollIntoView({ behavior: 'auto', block: 'start' })
      }}
    >
      {children}
    </a>
  )
}
