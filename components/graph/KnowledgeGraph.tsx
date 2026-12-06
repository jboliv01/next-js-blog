'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceX,
  forceY,
  forceSimulation,
  type Simulation,
  type SimulationNodeDatum,
} from 'd3-force'
import { select } from 'd3-selection'
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom'
import 'd3-transition'
import { Maximize2, Minus, Plus } from 'lucide-react'
import Link from '@/components/Link'
import {
  CANVAS_HEIGHT_CLASS,
  DOMAIN_BG,
  DOMAIN_LABEL,
  DOMAIN_OF,
  GRAPH_FOCUS_EVENT,
  PALETTE_VARS_CLASS,
  PANEL_MAX_HEIGHT_CLASS,
  REL_LABEL,
  TYPE_LABEL,
  TYPE_SINGULAR,
  type Domain,
  type GraphFocusDetail,
  type Graph,
  type GraphLink,
  type GraphNode,
} from './types'

type SimNode = GraphNode & SimulationNodeDatum & { x: number; y: number }
type SimLink = GraphLink & { sourceNode: SimNode; targetNode: SimNode }

const DOMAIN_COLOR: Record<Domain, string> = {
  work: 'var(--kg-work)',
  craft: 'var(--kg-craft)',
  life: 'var(--kg-life)',
}

const radiusFor = (n: GraphNode) => 5 + Math.min(11, Math.sqrt(n.degree) * 2.2)

// Curated routes, shown as buttons above the canvas. Each runs through its stops in order,
// taking the shortest path between consecutive stops, so routes follow the data.
// Two are for hiring managers (career and stack); the last is the icebreaker.
type Route = { id: string; label: string; stops: string[]; blurb: string }
const ROUTES: Route[] = [
  {
    id: 'career',
    label: 'KFC → Yum! → Churchill Downs',
    stops: ['kfc', 'power-bi', 'yum-brands', 'azure-devops', 'ci-cd', 'churchill-downs'],
    blurb:
      'My career so far, through the tools and practices that carried from one job to the next.',
  },
  {
    id: 'stack',
    label: 'My data stack',
    stops: ['snowflake', 'churchill-downs', 'datadog', 'data-observability', 'data-quality', 'dbt'],
    blurb:
      'What I work with day to day: a Snowflake warehouse built with dbt, with Datadog alerting when data is late or incomplete.',
  },
  {
    id: 'fun',
    label: 'Day job → Elden Ring',
    stops: ['churchill-downs', 'elden-ring'],
    blurb:
      'How my day job connects to Elden Ring, by way of data modeling and two books. Click any stop to explore.',
  },
]

// What a first-time visitor sees: the route from the day job to a favorite game.
// It runs through data modeling, a book about it, and Piranesi, so one view shows
// both what I do and who I am.
const DEFAULT_ROUTE = ROUTES.find((r) => r.id === 'fun')!

type Adjacency = Map<string, { source: string; target: string }[]>

function adjacencyOf(links: { source: string; target: string }[]): Adjacency {
  const adj: Adjacency = new Map()
  for (const l of links) {
    adj.set(l.source, [...(adj.get(l.source) ?? []), l])
    adj.set(l.target, [...(adj.get(l.target) ?? []), l])
  }
  return adj
}

// Breadth-first search over every edge (filters are ignored so a path is always found).
function shortestPath(adj: Adjacency, from: string, to: string): string[] | null {
  const prev = new Map<string, string | null>([[from, null]])
  const queue = [from]
  while (queue.length) {
    const cur = queue.shift()!
    if (cur === to) break
    for (const l of adj.get(cur) ?? []) {
      const next = l.source === cur ? l.target : l.source
      if (!prev.has(next)) {
        prev.set(next, cur)
        queue.push(next)
      }
    }
  }
  if (!prev.has(to)) return null
  const out: string[] = []
  for (let cur: string | null = to; cur; cur = prev.get(cur) ?? null) out.unshift(cur)
  return out
}

// The shortest path through each stop in turn (a two-stop route is a plain shortest path).
function routeThrough(adj: Adjacency, stops: string[]): string[] | null {
  const out = [stops[0]]
  for (let i = 0; i < stops.length - 1; i++) {
    const seg = shortestPath(adj, stops[i], stops[i + 1])
    if (!seg) return null
    out.push(...seg.slice(1))
  }
  return out
}

// Hop count from one node to every node it can reach.
function distancesFrom(adj: Adjacency, from: string): Map<string, number> {
  const dist = new Map<string, number>([[from, 0]])
  const queue = [from]
  while (queue.length) {
    const cur = queue.shift()!
    for (const l of adj.get(cur) ?? []) {
      const next = l.source === cur ? l.target : l.source
      if (!dist.has(next)) {
        dist.set(next, dist.get(cur)! + 1)
        queue.push(next)
      }
    }
  }
  return dist
}

// "How does this connect to…" suggestions: at most one node per type, in an order that
// crosses between work and the rest of life, preferring routes of 3–6 steps (long enough
// to surprise, short enough to follow), then better-connected nodes.
const SUGGEST_ORDER: Record<'work' | 'life', string[]> = {
  work: ['game', 'book', 'project', 'org'],
  life: ['org', 'project', 'tool', 'game', 'book'],
}
function suggestDestinations(nodes: GraphNode[], adj: Adjacency, from: GraphNode, max = 3) {
  const dist = distancesFrom(adj, from.id)
  const side = DOMAIN_OF[from.type] === 'life' ? 'life' : 'work'
  const inRange = (d: number) => (d >= 3 && d <= 6 ? 0 : 1)
  const out: { node: GraphNode; steps: number }[] = []
  for (const type of SUGGEST_ORDER[side]) {
    if (out.length >= max) break
    const best = nodes
      .filter((n) => n.type === type && n.id !== from.id && (dist.get(n.id) ?? 0) >= 2)
      .sort(
        (a, b) =>
          inRange(dist.get(a.id)!) - inRange(dist.get(b.id)!) ||
          b.degree - a.degree ||
          a.label.localeCompare(b.label)
      )[0]
    if (best) out.push({ node: best, steps: dist.get(best.id)! })
  }
  return out
}

// Keep ?node= / ?path= in the address bar in step with the view, so any state is shareable.
function syncUrl(params: { node?: string | null; path?: string | null }) {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  url.searchParams.delete('node')
  url.searchParams.delete('path')
  if (params.path) url.searchParams.set('path', params.path)
  else if (params.node) url.searchParams.set('node', params.node)
  window.history.replaceState(null, '', url)
}

export default function KnowledgeGraph({ graph }: { graph: Graph }) {
  // Deep links: /?node=dbt or /?path=dbt,elden-ring (more stops allowed). Read once, on mount.
  const searchParams = useSearchParams()
  const initial = useMemo(() => {
    const ids = new Set(graph.nodes.map((n) => n.id))
    const node = searchParams.get('node')
    const stops = (searchParams.get('path') ?? '').split(',').filter(Boolean)
    const path = stops.length >= 2 && stops.every((id) => ids.has(id)) ? stops : null
    return { node: node && ids.has(node) ? node : null, path }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const simRef = useRef<Simulation<SimNode, undefined> | null>(null)
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null)
  const dragRef = useRef<{ node: SimNode; moved: boolean } | null>(null)

  const [size, setSize] = useState({ w: 800, h: 560 })
  const [tick, setTick] = useState(0)
  const [settled, setSettled] = useState(false)
  const userZoomed = useRef(false)
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity)
  // Start in a path view (deep-linked or default) unless ?node= asked for a single node.
  // Computed up front so the panel shows the route from the first paint.
  const startStops = initial.path ?? (initial.node ? null : DEFAULT_ROUTE.stops)
  const [selectedId, setSelectedId] = useState<string | null>(
    startStops ? startStops[0] : initial.node
  )
  const [path, setPath] = useState<string[] | null>(() =>
    startStops ? routeThrough(adjacencyOf(graph.links), startStops) : null
  )
  // The stops the current path was asked for (it names a curated route when they match).
  const [stops, setStops] = useState<string[] | null>(startStops)
  const pathTarget = stops ? stops[stops.length - 1] : ''
  // The opening path is laid out along the canvas (see the force layout).
  const initialPath = useRef(path)
  const [wheelHint, setWheelHint] = useState(false)
  const wheelHintTimer = useRef<ReturnType<typeof setTimeout>>()
  // While set, the next node clicked (on the map or in search) becomes the path's destination.
  const [pickingFrom, setPickingFrom] = useState<string | null>(null)
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const allTypes = useMemo(
    () => Object.keys(graph.nodeTypes).filter((t) => graph.stats.byType[t] > 0),
    [graph]
  )
  const [activeTypes, setActiveTypes] = useState<Set<string>>(() => new Set(allTypes))

  // ---- simulation data (built once per graph) --------------------------------
  const { nodes, links, byId, adjacency } = useMemo(() => {
    const nodes: SimNode[] = graph.nodes.map((n) => ({ ...n, x: 0, y: 0 }))
    const byId = new Map(nodes.map((n) => [n.id, n]))
    const links: SimLink[] = graph.links
      .filter((l) => byId.has(l.source) && byId.has(l.target))
      .map((l) => ({ ...l, sourceNode: byId.get(l.source)!, targetNode: byId.get(l.target)! }))
    const adjacency = new Map<string, SimLink[]>()
    for (const l of links) {
      adjacency.set(l.source, [...(adjacency.get(l.source) ?? []), l])
      adjacency.set(l.target, [...(adjacency.get(l.target) ?? []), l])
    }
    return { nodes, links, byId, adjacency }
  }, [graph])

  const visibleIds = useMemo(
    () => new Set(nodes.filter((n) => activeTypes.has(n.type)).map((n) => n.id)),
    [nodes, activeTypes]
  )
  const visibleLinks = useMemo(
    () => links.filter((l) => visibleIds.has(l.source) && visibleIds.has(l.target)),
    [links, visibleIds]
  )

  // ---- measure the container --------------------------------------------------
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > 0 && height > 0) setSize({ w: width, h: height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // ---- fit the whole graph into view -----------------------------------------
  const fit = useCallback(
    (animate: boolean, onlyIds?: Iterable<string>) => {
      const svg = svgRef.current
      const z = zoomRef.current
      if (!svg || !z) return
      const subset = onlyIds ? new Set(onlyIds) : null
      const pts = nodes.filter((n) => (subset ? subset.has(n.id) : visibleIds.has(n.id)))
      if (pts.length === 0) return
      const xs = pts.map((n) => n.x)
      const ys = pts.map((n) => n.y)
      const minX = Math.min(...xs) - 40
      const maxX = Math.max(...xs) + 40
      const minY = Math.min(...ys) - 40
      const maxY = Math.max(...ys) + 40
      // Cap below 1.6, where every label appears, so a tight route stays readable.
      const k = Math.min(1.5, 0.95 / Math.max((maxX - minX) / size.w, (maxY - minY) / size.h))
      const t = zoomIdentity
        .translate(size.w / 2, size.h / 2)
        .scale(k)
        .translate(-(minX + maxX) / 2, -(minY + maxY) / 2)
      const sel = select(svg)
      if (animate) sel.transition().duration(500).call(z.transform, t)
      else sel.call(z.transform, t)
    },
    [nodes, visibleIds, size]
  )

  // ---- force layout -----------------------------------------------------------
  useEffect(() => {
    // Measure directly: the ResizeObserver has not reported yet on the first run.
    const rect = containerRef.current?.getBoundingClientRect()
    const w = rect?.width || size.w
    const h = rect?.height || size.h
    // Seed positions by domain so the three areas settle into three regions.
    const seed: Record<Domain, [number, number]> = {
      work: [w * 0.3, h * 0.4],
      craft: [w * 0.7, h * 0.4],
      life: [w * 0.5, h * 0.75],
    }
    // Lay the opening path out as a gentle diagonal along the canvas's longer side, so it
    // fills a wide (or, on phones, tall) frame with the rest of the map around it.
    const spine = new Map<string, [number, number]>()
    const opening = initialPath.current
    if (opening && opening.length > 1) {
      const wide = w >= h
      opening.forEach((id, i) => {
        const t = i / (opening.length - 1) - 0.5
        const along = (wide ? w : h) * 0.78 * t
        const across = (wide ? h : w) * 0.22 * t
        spine.set(id, wide ? [w / 2 + along, h / 2 + across] : [w / 2 + across, h / 2 + along])
      })
    }
    const target = (d: SimNode) => spine.get(d.id) ?? seed[DOMAIN_OF[d.type] ?? 'craft']
    const pull = (d: SimNode) => (spine.has(d.id) ? 0.3 : d.degree === 0 ? 0.35 : 0.04)
    for (const n of nodes) {
      const [sx, sy] = target(n)
      n.x = sx + (Math.random() - 0.5) * 80
      n.y = sy + (Math.random() - 0.5) * 80
    }
    const sim = forceSimulation<SimNode>(nodes)
      .force(
        'link',
        // d3 rewrites `source`/`target` on whatever it is given, so hand it copies
        // and keep our own link objects (and their string ids) untouched.
        forceLink<SimNode, { source: SimNode; target: SimNode; rel: string }>(
          links.map((l) => ({ source: l.sourceNode, target: l.targetNode, rel: l.rel }))
        )
          .distance((l) => (l.rel === 'part_of' ? 40 : 70))
          .strength(0.5)
      )
      .force('charge', forceManyBody().strength(-320))
      .force(
        'collide',
        forceCollide<SimNode>().radius((d) => radiusFor(d) + 10)
      )
      .force('center', forceCenter(w / 2, h / 2))
      // Nodes with no edges have nothing holding them, so pull them firmly toward their family.
      .force('x', forceX<SimNode>((d) => target(d)[0]).strength(pull))
      .force('y', forceY<SimNode>((d) => target(d)[1]).strength(pull))
      .alphaDecay(0.03)
      .on('tick', () => setTick((t) => t + 1))
      .on('end', () => setSettled(true))
    simRef.current = sim
    return () => {
      sim.stop()
    }
    // Lay out once; later resizes only re-fit the view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, links])

  // ---- zoom / pan -------------------------------------------------------------
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.25, 4])
      .filter((event) => {
        // Let node drags through; ignore right-clicks.
        if ((event.target as Element).closest?.('[data-node]')) return false
        // The canvas sits high on a long page: a plain wheel or one finger scrolls the page,
        // so zooming needs Ctrl/⌘ (trackpad pinch sends ctrlKey) or two fingers.
        if (event.type === 'wheel') return event.ctrlKey || event.metaKey
        if (event.type === 'touchstart') return event.touches.length > 1
        return !event.button
      })
      .on('zoom', (event) => {
        if (event.sourceEvent) userZoomed.current = true
        setTransform(event.transform)
      })
    zoomRef.current = z
    select(svg).call(z)
    return () => {
      select(svg).on('.zoom', null)
    }
  }, [])

  // While the layout is still moving, keep the whole graph in view on every tick
  // (until the visitor zooms themselves). Once it settles, frame what matters:
  // the deep-linked path or node, or the default selection with its neighbours.
  const fittedRef = useRef(false)
  useEffect(() => {
    if (tick > 10 && !settled && !userZoomed.current) {
      fittedRef.current = true
      fit(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick])
  useEffect(() => {
    if (!settled) return
    fittedRef.current = true
    if (initial.node) {
      selectNode(initial.node, true)
    } else if (path && (initial.path || !userZoomed.current)) {
      // Frame the route (default or deep-linked) once positions are final.
      fit(true, path)
    } else if (!userZoomed.current) {
      fit(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled])
  useEffect(() => {
    if (fittedRef.current) fit(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleIds])

  const zoomBy = (k: number) => {
    const svg = svgRef.current
    const z = zoomRef.current
    if (!svg || !z) return
    userZoomed.current = true
    select(svg).transition().duration(250).call(z.scaleBy, k)
  }

  // A plain wheel over the canvas scrolls the page; say briefly how to zoom instead.
  const onCanvasWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) return
    setWheelHint(true)
    clearTimeout(wheelHintTimer.current)
    wheelHintTimer.current = setTimeout(() => setWheelHint(false), 1400)
  }
  useEffect(() => () => clearTimeout(wheelHintTimer.current), [])

  const centerOn = useCallback(
    (id: string) => {
      const svg = svgRef.current
      const z = zoomRef.current
      const n = byId.get(id)
      if (!svg || !z || !n) return
      const k = Math.max(transform.k, 1.2)
      const t = zoomIdentity
        .translate(size.w / 2, size.h / 2)
        .scale(k)
        .translate(-n.x, -n.y)
      select(svg).transition().duration(450).call(z.transform, t)
    },
    [byId, size, transform.k]
  )

  // ---- selection, hover, paths -------------------------------------------------
  const selectNode = useCallback(
    (id: string | null, pan = false) => {
      setSelectedId(id)
      setPath(null)
      setStops(null)
      setQuery('')
      setPickingFrom(null)
      syncUrl({ node: id })
      if (id && pan) centerOn(id)
      if (id && !activeTypes.has(byId.get(id)!.type)) {
        setActiveTypes((prev) => new Set(prev).add(byId.get(id)!.type))
      }
    },
    [centerOn, activeTypes, byId]
  )

  const showRoute = useCallback(
    (via: string[]) => {
      const p = routeThrough(adjacency, via)
      setSelectedId(via[0])
      setPath(p)
      setStops(via)
      setQuery('')
      setPickingFrom(null)
      syncUrl({ path: via.join(',') })
      if (p) {
        // Turn on any filtered-out type the route needs. Keep the same Set when nothing
        // changes: a new one re-runs the visibleIds effect, which re-fits the whole graph
        // over the route framing below.
        setActiveTypes((prev) => {
          const missing = p.map((id) => byId.get(id)!.type).filter((t) => !prev.has(t))
          return missing.length ? new Set([...prev, ...missing]) : prev
        })
        // Frame the whole route rather than the graph.
        fit(true, p)
      }
    },
    [adjacency, byId, fit]
  )
  const showPath = useCallback((from: string, to: string) => showRoute([from, to]), [showRoute])

  // "Show in graph" links (GraphLink) elsewhere on the page focus a node or path via a
  // window event. The ref keeps the listener stable while seeing the latest handlers.
  const handlersRef = useRef({ selectNode, showRoute })
  handlersRef.current = { selectNode, showRoute }
  useEffect(() => {
    const onFocus = (e: Event) => {
      const d = (e as CustomEvent<GraphFocusDetail>).detail
      if (d.path && d.path.length >= 2 && d.path.every((id) => byId.has(id))) {
        handlersRef.current.showRoute(d.path)
      } else if (d.node && byId.has(d.node)) {
        handlersRef.current.selectNode(d.node, true)
      } else {
        return
      }
      d.handled = true
    }
    window.addEventListener(GRAPH_FOCUS_EVENT, onFocus)
    return () => window.removeEventListener(GRAPH_FOCUS_EVENT, onFocus)
  }, [byId])

  const focusId = hoverId ?? selectedId
  const neighborIds = useMemo(() => {
    if (!focusId) return null
    const s = new Set<string>([focusId])
    for (const l of adjacency.get(focusId) ?? []) {
      s.add(l.source)
      s.add(l.target)
    }
    return s
  }, [focusId, adjacency])
  const pathSet = useMemo(() => (path ? new Set(path) : null), [path])
  const pathEdges = useMemo(() => {
    if (!path) return null
    const s = new Set<string>()
    for (let i = 0; i < path.length - 1; i++) s.add(`${path[i]}|${path[i + 1]}`)
    return s
  }, [path])
  const onPathEdge = (l: SimLink) =>
    !!pathEdges &&
    (pathEdges.has(`${l.source}|${l.target}`) || pathEdges.has(`${l.target}|${l.source}`))

  const nodeOpacity = (id: string) => {
    // Off-route nodes stay faintly visible, so the rest of the map reads as context.
    if (pathSet) return pathSet.has(id) ? 1 : 0.25
    if (neighborIds) return neighborIds.has(id) ? 1 : 0.18
    return 1
  }
  const linkOpacity = (l: SimLink) => {
    if (pathSet) return onPathEdge(l) ? 1 : 0.1
    if (focusId) return l.source === focusId || l.target === focusId ? 0.9 : 0.08
    return 0.45
  }

  // ---- node dragging -----------------------------------------------------------
  const toGraphCoords = (e: React.PointerEvent) => {
    const rect = svgRef.current!.getBoundingClientRect()
    return transform.invert([e.clientX - rect.left, e.clientY - rect.top])
  }
  const onNodePointerDown = (e: React.PointerEvent, n: SimNode) => {
    if (e.button !== 0) return
    e.stopPropagation()
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    dragRef.current = { node: n, moved: false }
    n.fx = n.x
    n.fy = n.y
    simRef.current?.alphaTarget(0.25).restart()
  }
  const onNodePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d) return
    const [x, y] = toGraphCoords(e)
    if (Math.hypot(x - d.node.x, y - d.node.y) > 2) d.moved = true
    d.node.fx = x
    d.node.fy = y
  }
  const onNodePointerUp = (e: React.PointerEvent, n: SimNode) => {
    const d = dragRef.current
    dragRef.current = null
    simRef.current?.alphaTarget(0)
    n.fx = null
    n.fy = null
    if (!d || d.moved) return
    if (pickingFrom) {
      if (n.id === pickingFrom) setPickingFrom(null)
      else showPath(pickingFrom, n.id)
    } else {
      selectNode(selectedId === n.id ? null : n.id)
    }
  }

  // Escape leaves pick-on-map mode.
  useEffect(() => {
    if (!pickingFrom) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPickingFrom(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pickingFrom])

  const startPicking = (id: string) => {
    setPickingFrom(id)
    // On narrow screens the panel sits below the canvas; bring the whole map (and the banner
    // at its top) into view below the sticky header. scroll-mt-20 on the canvas sets the gap.
    const el = containerRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    if (r.top < 80 || r.bottom > window.innerHeight) el.scrollIntoView({ block: 'start' })
  }

  // ---- derived for panel -------------------------------------------------------
  const selected = selectedId ? byId.get(selectedId) ?? null : null
  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return nodes.filter((n) => n.label.toLowerCase().includes(q)).slice(0, 8)
  }, [query, nodes])

  const connections = useMemo(() => {
    if (!selected) return []
    const groups = new Map<string, { node: SimNode; note?: string }[]>()
    for (const l of adjacency.get(selected.id) ?? []) {
      const outgoing = l.source === selected.id
      const other = outgoing ? l.targetNode : l.sourceNode
      const [out, inc] = REL_LABEL[l.rel] ?? [l.rel, l.rel]
      const key = outgoing ? out : inc
      groups.set(key, [...(groups.get(key) ?? []), { node: other, note: l.note }])
    }
    return [...groups.entries()]
  }, [selected, adjacency])

  const suggestions = useMemo(
    () => (selected ? suggestDestinations(nodes, adjacency, selected) : []),
    [selected, nodes, adjacency]
  )

  const activeRoute =
    path && stops ? ROUTES.find((r) => r.stops.join(',') === stops.join(',')) : undefined

  const laidOut = tick > 0

  return (
    <div className={PALETTE_VARS_CLASS} data-palette="#257de0,#f47230,#00b894">
      {/* Curated routes: actions, so square-cornered, unlike the round filter toggles */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Follow a route
        </span>
        {ROUTES.map((r) => {
          const on = activeRoute?.id === r.id
          return (
            <button
              key={r.id}
              type="button"
              aria-pressed={on}
              onClick={() => showRoute(r.stops)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                on
                  ? 'border-gray-900 bg-gray-900 text-white dark:border-gray-100 dark:bg-gray-100 dark:text-gray-900'
                  : 'border-gray-300 text-gray-800 hover:border-gray-900 dark:border-gray-600 dark:text-gray-100 dark:hover:border-gray-300'
              }`}
            >
              {r.label}
            </button>
          )
        })}
      </div>

      {/* Filters: one row above the canvas */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {allTypes.map((t) => {
          const on = activeTypes.has(t)
          const d = DOMAIN_OF[t] ?? 'craft'
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              onClick={() =>
                setActiveTypes((prev) => {
                  const next = new Set(prev)
                  if (next.has(t)) next.delete(t)
                  else next.add(t)
                  return next
                })
              }
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                on
                  ? 'border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100'
                  : 'border-transparent bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
              }`}
            >
              <span
                className={`inline-block h-2 w-2 rounded-full ${DOMAIN_BG[d]} ${
                  on ? '' : 'opacity-30'
                }`}
              />
              {TYPE_LABEL[t] ?? t}
              <span className="text-gray-400">{graph.stats.byType[t]}</span>
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => {
            setActiveTypes(new Set(allTypes))
            selectNode(null)
            fit(true)
          }}
          className="ml-auto text-xs text-gray-500 underline-offset-2 hover:underline dark:text-gray-400"
        >
          Reset view
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Canvas */}
        <div
          ref={containerRef}
          className={`relative ${CANVAS_HEIGHT_CLASS} scroll-mt-20 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900`}
          onWheel={onCanvasWheel}
        >
          <svg
            ref={svgRef}
            width={size.w}
            height={size.h}
            className={`block h-full w-full touch-pan-y select-none ${
              pickingFrom ? 'cursor-crosshair' : ''
            }`}
            role="img"
            aria-label="Interactive knowledge graph. Use the list below the graph to browse the same data."
            onClick={() => (pickingFrom ? setPickingFrom(null) : selectNode(null))}
          >
            <g transform={transform.toString()}>
              {laidOut &&
                visibleLinks.map((l) => (
                  <line
                    key={`${l.sourceNode.id}-${l.rel}-${l.targetNode.id}`}
                    x1={l.sourceNode.x}
                    y1={l.sourceNode.y}
                    x2={l.targetNode.x}
                    y2={l.targetNode.y}
                    strokeWidth={onPathEdge(l) ? 3 : 1.25}
                    className={
                      onPathEdge(l)
                        ? 'stroke-gray-900 dark:stroke-gray-100'
                        : 'stroke-gray-400 dark:stroke-gray-600'
                    }
                    opacity={linkOpacity(l)}
                  />
                ))}
              {laidOut &&
                nodes
                  .filter((n) => visibleIds.has(n.id))
                  .map((n) => {
                    const r = radiusFor(n)
                    const d = DOMAIN_OF[n.type] ?? 'craft'
                    const emphasised =
                      n.id === selectedId || (pathSet?.has(n.id) ?? false) || n.id === hoverId
                    const showLabel =
                      emphasised ||
                      transform.k > 1.6 ||
                      !!neighborIds?.has(n.id) ||
                      (n.degree >= 5 && n.type !== 'post')
                    return (
                      <g
                        key={n.id}
                        data-node={n.id}
                        transform={`translate(${n.x},${n.y})`}
                        opacity={nodeOpacity(n.id)}
                        className="cursor-pointer"
                        style={{ touchAction: 'none' }}
                        onPointerDown={(e) => onNodePointerDown(e, n)}
                        onPointerMove={onNodePointerMove}
                        onPointerUp={(e) => onNodePointerUp(e, n)}
                        onPointerEnter={() => setHoverId(n.id)}
                        onPointerLeave={() => setHoverId((h) => (h === n.id ? null : h))}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <title>
                          {n.label} · {TYPE_SINGULAR[n.type] ?? n.type}
                        </title>
                        {/* larger hit target than the mark */}
                        <circle r={r + 8} fill="transparent" />
                        <circle
                          r={r}
                          fill={DOMAIN_COLOR[d]}
                          strokeWidth={n.id === selectedId ? 3 : 2}
                          className={
                            n.id === selectedId
                              ? 'stroke-gray-900 dark:stroke-white'
                              : 'stroke-gray-50 dark:stroke-gray-900'
                          }
                        />
                        {showLabel && (
                          <text
                            y={r + 12}
                            textAnchor="middle"
                            className="pointer-events-none fill-gray-800 text-[11px] font-medium dark:fill-gray-200"
                            style={{ paintOrder: 'stroke' }}
                            stroke="var(--kg-halo)"
                            strokeWidth={3}
                          >
                            {n.label.length > 26 ? `${n.label.slice(0, 24)}…` : n.label}
                          </text>
                        )}
                      </g>
                    )
                  })}
            </g>
          </svg>
          {!laidOut && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">
              Laying out the graph…
            </div>
          )}
          {pickingFrom && (
            <div
              role="status"
              className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full bg-gray-900/90 px-3 py-1 text-xs text-white dark:bg-white/90 dark:text-gray-900"
            >
              Click a node to connect it to {byId.get(pickingFrom)?.label} · Esc to cancel
            </div>
          )}
          {wheelHint && !pickingFrom && (
            <div
              aria-hidden
              className="bg-gray-900/85 pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs text-white dark:bg-white/90 dark:text-gray-900"
            >
              Hold Ctrl or ⌘ and scroll to zoom
            </div>
          )}
          <div className="absolute right-2 top-2 flex flex-col overflow-hidden rounded-md border border-gray-200 bg-white/90 text-gray-700 shadow-sm dark:border-gray-700 dark:bg-gray-950/90 dark:text-gray-200">
            {[
              { label: 'Zoom in', icon: Plus, onClick: () => zoomBy(1.5) },
              { label: 'Zoom out', icon: Minus, onClick: () => zoomBy(1 / 1.5) },
              {
                label: 'Fit to view',
                icon: Maximize2,
                onClick: () => fit(true, path ?? undefined),
              },
            ].map(({ label, icon: Icon, onClick }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                title={label}
                onClick={onClick}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-gray-200 dark:[&:not(:last-child)]:border-gray-700"
              >
                <Icon size={14} aria-hidden />
              </button>
            ))}
          </div>
          <div className="pointer-events-none absolute bottom-2 left-3 text-[11px] text-gray-500 dark:text-gray-400">
            <span className="[@media(pointer:coarse)]:hidden">
              Ctrl/⌘ + scroll to zoom · drag to pan · click a node
            </span>
            <span className="hidden [@media(pointer:coarse)]:inline">
              Two fingers to pan and zoom · tap a node
            </span>
          </div>
        </div>

        {/* Side panel */}
        <aside
          className={`flex ${PANEL_MAX_HEIGHT_CLASS} flex-col rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950`}
        >
          <div className="border-b border-gray-200 p-3 dark:border-gray-800">
            <label className="sr-only" htmlFor="kg-search">
              Search the graph
            </label>
            <input
              id="kg-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search: dbt, Hades, Snowflake…"
              className="w-full rounded-md border-gray-300 bg-white text-sm focus:border-primary-500 focus:ring-primary-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
            {results.length > 0 && (
              <ul className="mt-2 divide-y divide-gray-100 rounded-md border border-gray-200 text-sm dark:divide-gray-800 dark:border-gray-700">
                {results.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() =>
                        pickingFrom && n.id !== pickingFrom
                          ? showPath(pickingFrom, n.id)
                          : selectNode(n.id, true)
                      }
                      className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-gray-50 dark:hover:bg-gray-900"
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          DOMAIN_BG[DOMAIN_OF[n.type] ?? 'craft']
                        }`}
                      />
                      <span className="flex-1 truncate text-gray-900 dark:text-gray-100">
                        {n.label}
                      </span>
                      <span className="text-xs text-gray-500">{TYPE_SINGULAR[n.type]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 text-sm">
            {path && selected ? (
              <PathView
                path={path}
                byId={byId}
                adjacency={adjacency}
                hint={activeRoute?.blurb}
                onPick={(id) => selectNode(id, true)}
                onClose={() => {
                  setPath(null)
                  setStops(null)
                  syncUrl({ node: selectedId })
                }}
              />
            ) : path === null && pathTarget && selected ? (
              <div className="space-y-3">
                <p className="text-gray-600 dark:text-gray-300">
                  No path between <strong>{selected.label}</strong> and{' '}
                  <strong>{byId.get(pathTarget)?.label}</strong> yet.
                </p>
                <button
                  type="button"
                  className="text-primary-500 hover:underline"
                  onClick={() => setStops(null)}
                >
                  Back
                </button>
              </div>
            ) : selected ? (
              <NodeView
                node={selected}
                connections={connections}
                suggestions={suggestions}
                picking={pickingFrom === selected.id}
                onPick={(id) => selectNode(id, true)}
                onPath={(to) => showPath(selected.id, to)}
                onStartPicking={() => startPicking(selected.id)}
                onCancelPicking={() => setPickingFrom(null)}
                onClose={() => selectNode(null)}
              />
            ) : (
              <Intro graph={graph} />
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

// ---- panel pieces -------------------------------------------------------------

function Intro({ graph }: { graph: Graph }) {
  return (
    <div className="space-y-5">
      <p className="text-gray-700 dark:text-gray-300">
        A map of what I work with and what I care about: {graph.stats.nodes} things,{' '}
        {graph.stats.links} connections. Click any node to see how it ties into the rest, or follow
        one of the routes above.
      </p>
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Color</h3>
        <ul className="space-y-1.5">
          {(Object.keys(DOMAIN_LABEL) as Domain[]).map((d) => (
            <li key={d} className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
              <span className={`h-3 w-3 rounded-full ${DOMAIN_BG[d]}`} />
              {DOMAIN_LABEL[d]}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-gray-500">Bigger circles have more connections.</p>
      </div>
      <p className="text-xs text-gray-500">
        Built from YAML in the site repo and tested like a dbt project on every deploy. The raw data
        is at{' '}
        <Link href="/graph.json" className="text-primary-500 hover:underline">
          /graph.json
        </Link>
        .
      </p>
    </div>
  )
}

function NodeView({
  node,
  connections,
  suggestions,
  picking,
  onPick,
  onPath,
  onStartPicking,
  onCancelPicking,
  onClose,
}: {
  node: GraphNode
  connections: [string, { node: GraphNode; note?: string }[]][]
  suggestions: { node: GraphNode; steps: number }[]
  picking: boolean
  onPick: (id: string) => void
  onPath: (to: string) => void
  onStartPicking: () => void
  onCancelPicking: () => void
  onClose: () => void
}) {
  const d = DOMAIN_OF[node.type] ?? 'craft'
  const meta = [
    node.role,
    node.author && `by ${node.author}`,
    node.status,
    node.year && String(node.year),
    node.date,
    node.current && 'current',
  ].filter(Boolean)
  const href = node.url ?? node.repo
  const hrefLabel = node.repo
    ? 'View on GitHub'
    : node.type === 'post'
      ? 'Read the post'
      : href?.startsWith('/')
        ? 'Open'
        : 'Website'

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-gray-500">
            <span className={`h-2.5 w-2.5 rounded-full ${DOMAIN_BG[d]}`} />
            {TYPE_SINGULAR[node.type] ?? node.type}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Clear selection"
            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          >
            ×
          </button>
        </div>
        <h2 className="mt-1 text-lg font-bold leading-snug text-gray-900 dark:text-gray-100">
          {node.label}
        </h2>
        {meta.length > 0 && (
          <p className="text-xs text-gray-500 dark:text-gray-400">{meta.join(' · ')}</p>
        )}
        {href && (
          <Link href={href} className="mt-1 inline-block text-primary-500 hover:underline">
            {hrefLabel} →
          </Link>
        )}
      </div>

      {connections.map(([rel, items]) => (
        <div key={rel}>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
            {rel}
          </h3>
          <ul className="space-y-1">
            {items.map(({ node: other, note }) => (
              <li key={other.id}>
                <button
                  type="button"
                  onClick={() => onPick(other.id)}
                  className="flex w-full items-start gap-2 text-left text-gray-800 hover:text-primary-600 dark:text-gray-200 dark:hover:text-primary-400"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      DOMAIN_BG[DOMAIN_OF[other.type] ?? 'craft']
                    }`}
                  />
                  <span>
                    {other.label}
                    {note && (
                      <span className="block text-xs text-gray-500 dark:text-gray-400">{note}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {(suggestions.length > 0 || picking) && (
        <div className="border-t border-gray-200 pt-3 dark:border-gray-800">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
            How does this connect to…
          </h3>
          {picking ? (
            <div className="rounded-md border border-dashed border-primary-500/60 px-3 py-2 text-xs text-gray-700 dark:text-gray-300">
              Click any node on the map, or search above.{' '}
              <button
                type="button"
                onClick={onCancelPicking}
                className="text-primary-500 hover:underline"
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <ul className="space-y-1.5">
                {suggestions.map(({ node: dest, steps }) => (
                  <li key={dest.id}>
                    <button
                      type="button"
                      onClick={() => onPath(dest.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-md border border-gray-200 px-3 py-2 text-left text-gray-800 hover:border-primary-500 hover:text-primary-600 dark:border-gray-700 dark:text-gray-200 dark:hover:border-primary-400 dark:hover:text-primary-400"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            DOMAIN_BG[DOMAIN_OF[dest.type] ?? 'craft']
                          }`}
                        />
                        <span className="truncate">{dest.label}</span>
                      </span>
                      <span className="shrink-0 text-xs text-gray-500">{steps} steps →</span>
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onStartPicking}
                className="mt-2 text-xs text-primary-500 hover:underline"
              >
                or pick any node on the map
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function PathView({
  path,
  byId,
  adjacency,
  hint,
  onPick,
  onClose,
}: {
  path: string[]
  hint?: string
  byId: Map<string, GraphNode>
  adjacency: Map<string, (GraphLink & { sourceNode: GraphNode; targetNode: GraphNode })[]>
  onPick: (id: string) => void
  onClose: () => void
}) {
  const hops = path.map((id, i) => {
    if (i === 0) return { id, rel: null as string | null, note: undefined as string | undefined }
    const prev = path[i - 1]
    const l = (adjacency.get(prev) ?? []).find(
      (e) => (e.source === prev && e.target === id) || (e.source === id && e.target === prev)
    )
    const [out, inc] = l ? REL_LABEL[l.rel] ?? [l.rel, l.rel] : ['', '']
    return { id, rel: l ? (l.source === prev ? out : inc) : null, note: l?.note }
  })
  const first = byId.get(path[0])
  const last = byId.get(path[path.length - 1])
  return (
    <div className="space-y-3">
      {hint && (
        <p className="rounded-md border border-primary-500/40 bg-primary-500/10 px-3 py-2 text-xs text-gray-700 dark:text-gray-200">
          {hint}
        </p>
      )}
      <div className="flex items-start justify-between gap-2">
        <p className="text-gray-700 dark:text-gray-300">
          <strong>{first?.label}</strong> to <strong>{last?.label}</strong> in {path.length - 1}{' '}
          steps.
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close path"
          className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
        >
          ×
        </button>
      </div>
      <ol className="space-y-1">
        {hops.map((h, i) => {
          const n = byId.get(h.id)!
          return (
            <li key={h.id} className="relative pl-5">
              {i > 0 && (
                <span className="absolute -top-2 left-[5px] h-3 border-l border-gray-300 dark:border-gray-700" />
              )}
              <span
                className={`absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full ${
                  DOMAIN_BG[DOMAIN_OF[n.type] ?? 'craft']
                }`}
              />
              {h.rel && <span className="text-xs text-gray-500">{h.rel} </span>}
              <button
                type="button"
                onClick={() => onPick(h.id)}
                className="font-medium text-gray-900 hover:text-primary-600 dark:text-gray-100 dark:hover:text-primary-400"
              >
                {n.label}
              </button>
              {h.note && (
                <span className="block text-xs text-gray-500 dark:text-gray-400">{h.note}</span>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
