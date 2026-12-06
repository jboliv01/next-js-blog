'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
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
import { Maximize2, Minus, Plus, Search, X } from 'lucide-react'
import Link from '@/components/Link'
import projectsData from '@/data/projectsData'
import { PROOF, showInExperience } from './experienceProof'
import {
  HERO_CANVAS_CLASS,
  HERO_INNER_CLASS,
  HERO_ROOT_CLASS,
  DOMAIN_BG,
  DOMAIN_LABEL,
  DOMAIN_OF,
  DOMAIN_STROKE,
  GRAPH_FOCUS_EVENT,
  REL_LABEL,
  TYPE_SINGULAR,
  type Domain,
  type GraphFocusDetail,
  type Graph,
  type GraphLink,
  type GraphNode,
} from './types'

// `weight` sizes the circle: connections, not counting blog posts (see the nodes memo).
type SimNode = GraphNode & SimulationNodeDatum & { x: number; y: number; weight: number }
type SimLink = GraphLink & { sourceNode: SimNode; targetNode: SimNode }

const DOMAIN_COLOR: Record<Domain, string> = {
  work: 'var(--kg-work)',
  craft: 'var(--kg-craft)',
  life: 'var(--kg-life)',
}

// Shared look of the bars laid over the canvas on wide screens (tours bar, map controls):
// translucent, lightly blurred, hairline border.
const GLASS =
  'xl:border-gray-200/80 xl:bg-white/75 xl:shadow-lg xl:shadow-gray-900/5 xl:backdrop-blur-md dark:xl:border-white/10 dark:xl:bg-gray-950/60 dark:xl:shadow-black/30'

// Legend labels on phones, short enough to keep the legend to one row.
const LEGEND_SHORT: Record<Domain, string> = { work: 'Work', craft: 'Tech', life: 'Off the clock' }

const radiusFor = (n: { weight: number }) => 5 + Math.min(11, Math.sqrt(n.weight) * 2.2)

// Curated routes, called "tours" in the interface ("Take a tour"), shown as buttons with
// the graph (kept to a handful, so the row stays scannable). Each runs through its stops in
// order, taking the shortest path between consecutive stops; consecutive stops here are all
// directly connected, so routes follow the data. Labels are a word or two of plain language.
// Per stop, a tour can override the panel's wording: `notes` replace the edge note (keep
// them to a few words; the detail lives further down the page) and `rels` replace the
// relationship ("loads into" rather than "related to"), so a tour can read like a story.
// `detail` links down to the section that tells it in full. Clicking the active tour returns
// to the whole map.
//
// A `spotlight` tour is not a line: its stops are hubs, and it lights up each hub with its
// satellites (what a project uses or applies; the books, games or records that are part of
// an interest), so a visitor sees each one whole. Its `notes` are a one-line summary per hub.
type Route = {
  id: string
  label: string
  stops: string[]
  blurb: string
  notes?: Record<string, string>
  rels?: Record<string, string>
  detail?: { label: string; section: string }
  spotlight?: boolean
  // Hide the label as a heading in the panel (the opening view shows only its blurb).
  // The label is still used for the "Back to" link.
  untitled?: boolean
}
const EXPERIENCE_DETAIL = { label: 'The full story is in Experience', section: 'experience' }
const ROUTES: Route[] = [
  {
    id: 'career',
    label: 'Career',
    stops: ['kfc', 'power-bi', 'yum-brands', 'ci-cd', 'dbt', 'churchill-downs'],
    blurb: 'From restaurant dashboards to owning releases for a 3,800+ model warehouse.',
    detail: EXPERIENCE_DETAIL,
    notes: {
      kfc: 'Site reliability engineer: a NOC scorecard and an upgrade tracker for 3,800+ restaurants.',
      'power-bi': 'Carried from KFC to Yum!.',
      'yum-brands': 'Built cloud cost reporting for $1M+ in annual spend.',
      'ci-cd': 'Brought Git and CI/CD to BI work.',
      dbt: 'Releases for 3,800+ models, through dbt Cloud jobs.',
      'churchill-downs': 'Where I own them now: 95 production deployments in 2026.',
    },
    rels: {
      dbt: 'shipped with',
      'churchill-downs': 'used at',
    },
  },
  {
    id: 'projects',
    label: 'Projects',
    stops: ['yelp-pipeline', 'nyc-taxi-analytics'],
    spotlight: true,
    blurb: 'End-to-end pipelines and warehouses built outside the day job.',
    detail: { label: 'See the write-ups in Projects', section: 'projects' },
    notes: {
      'yelp-pipeline': 'A batch pipeline over the ~8GB Yelp academic dataset.',
      'nyc-taxi-analytics': 'Analytics engineering on NYC taxi trip data, 2019–2020.',
    },
  },
  {
    id: 'trust',
    label: 'Data engineering',
    stops: ['aws', 'snowflake', 'dbt', 'datadog', 'data-quality', 'microstrategy'],
    blurb: 'From a raw feed to a report auditors rely on.',
    detail: EXPERIENCE_DETAIL,
    rels: {
      snowflake: 'loads into',
      dbt: 'transformed by',
      datadog: 'monitored by',
      'data-quality': 'validated for',
      microstrategy: 'served in',
    },
    notes: {
      aws: 'Raw feeds land here, including the daily slot machine feed.',
      snowflake: 'The enterprise data warehouse.',
      dbt: '3,800+ models, deployed with CI.',
      datadog: 'Freshness and completeness alerts, moved off Metaplane.',
      'data-quality': 'Parallel runs matched within 1% before cutover.',
      microstrategy: 'Executive and revenue-audit reporting.',
    },
  },
  {
    id: 'interests',
    label: 'Interests',
    stops: ['reading', 'video-games', 'music'],
    spotlight: true,
    blurb: 'What I read, play and listen to.',
    detail: { label: 'More in Off the clock', section: 'off-the-clock' },
    notes: {
      reading: 'Three on the go, four finished this year.',
      'video-games': 'Seven favorites, from Resident Evil to Final Fantasy XIV.',
      music: 'Seven favorite artists, from alt-country to post-punk.',
    },
  },
]

// What a first-time visitor sees, and not one of the tour buttons: the route from the day
// job to a favorite game. It runs through data modeling, a book about it, and Greek myth,
// so one view shows both what I do and who I am. Every stop is listed, so the route is
// fixed rather than whatever the shortest path happens to be.
const DEFAULT_ROUTE: Route = {
  id: 'opening',
  label: 'the start',
  untitled: true,
  stops: [
    'churchill-downs',
    'data-warehousing',
    'dimensional-modeling',
    'mixed-model-arts',
    'reading',
    'the-odyssey',
    'greek-mythology',
    'hades',
  ],
  blurb:
    'How my work connects to the rest of my life, by way of data modeling and Greek mythology.',
  notes: {
    'the-odyssey': 'Read this year, in the Fagles translation.',
    'greek-mythology': 'Also behind The Iliad and The Song of Achilles.',
    hades: 'A favorite game, set in the Greek underworld.',
  },
}

// The curated route (tour or opening view) these stops name, if any.
const findRoute = (via: string[] | null) =>
  via ? [...ROUTES, DEFAULT_ROUTE].find((r) => r.stops.join(',') === via.join(',')) : undefined
const isSpotlight = (via: string[] | null) => !!findRoute(via)?.spotlight

type Adjacency = Map<string, { source: string; target: string; rel?: string }[]>

// What a spotlight lights up: each hub's satellites (what it uses or applies, or what is
// part of it), everything lit, and the satellites more than one hub shares.
function spotlightOf(adj: Adjacency, hubs: string[]) {
  const sats = new Map<string, string[]>()
  const count = new Map<string, number>()
  for (const hub of hubs) {
    const mine = (adj.get(hub) ?? [])
      .filter(
        (l) =>
          (l.source === hub && (l.rel === 'uses' || l.rel === 'applies')) ||
          (l.target === hub && l.rel === 'part_of')
      )
      .map((l) => (l.source === hub ? l.target : l.source))
    sats.set(hub, mine)
    for (const id of mine) count.set(id, (count.get(id) ?? 0) + 1)
  }
  const shared = new Set([...count].filter(([, c]) => c > 1).map(([id]) => id))
  const lit = new Set([...hubs, ...count.keys()])
  return { hubs, sats, shared, lit }
}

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

// `intro` (the landing page's name-and-title block) sits above the canvas on small screens
// and over its top-left corner on wide ones, where the map fills the first screen.
export default function KnowledgeGraph({ graph, intro }: { graph: Graph; intro?: ReactNode }) {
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
  const introRef = useRef<HTMLDivElement>(null)
  const routesRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLElement>(null)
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
  const startSpot = isSpotlight(startStops)
  const [selectedId, setSelectedId] = useState<string | null>(
    startStops ? (startSpot ? null : startStops[0]) : initial.node
  )
  const [path, setPath] = useState<string[] | null>(() =>
    startStops && !startSpot ? routeThrough(adjacencyOf(graph.links), startStops) : null
  )
  // The stops the current path was asked for (it names a curated route when they match).
  const [stops, setStops] = useState<string[] | null>(startStops)
  const pathTarget = stops ? stops[stops.length - 1] : ''
  // The opening path is laid out along the canvas (see the force layout).
  const initialPath = useRef(path)
  const stopsRef = useRef(stops)
  stopsRef.current = stops
  // The route a visitor left by clicking one of its stops, for the "Back to" link.
  const [returnTo, setReturnTo] = useState<string[] | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  // In a spotlight, the hub whose block the visitor is hovering in the panel.
  const [spotHover, setSpotFocus] = useState<string | null>(null)
  // In a spotlight, the hub the visitor clicked in the panel: the view zooms into it.
  const [spotPinned, setSpotPinned] = useState<string | null>(null)
  const spotFocus = spotHover ?? spotPinned
  // A route draws itself stop by stop: its lines mount undrawn (keyed by drawId) and
  // routeDrawn flips a moment later, which runs their CSS transitions.
  const [drawId, setDrawId] = useState(0)
  const [routeDrawn, setRouteDrawn] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  // Whether the wide (hero) layout is showing. Only decides where the search box opens, so
  // there is one input at a time; everything else switches layout in CSS.
  const [wide, setWide] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1280px)')
    const sync = () => setWide(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  // Opening search is always a deliberate click, so move focus straight into the box.
  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus()
  }, [searchOpen])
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
    // Size by connections to work, projects and the rest of the map, not to blog posts:
    // otherwise tools from a course's weekly notes (GCP, Mage) draw as large as the
    // day-job stack. Posts themselves keep their full count.
    const typeOf = new Map(graph.nodes.map((n) => [n.id, n.type]))
    const weight = new Map<string, number>()
    for (const l of graph.links) {
      for (const [self, other] of [
        [l.source, l.target],
        [l.target, l.source],
      ]) {
        if (typeOf.get(self) === 'post' || typeOf.get(other) !== 'post') {
          weight.set(self, (weight.get(self) ?? 0) + 1)
        }
      }
    }
    const nodes: SimNode[] = graph.nodes.map((n) => ({
      ...n,
      x: 0,
      y: 0,
      weight: weight.get(n.id) ?? 0,
    }))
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

  // In development, flag Experience tags (data/experience.ts) that have no company row to
  // sit under in the card, because the graph has no edge between the node and the company.
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return
    for (const [node, byCompany] of PROOF) {
      for (const company of byCompany.keys()) {
        const linked = (adjacency.get(node) ?? []).some(
          (l) => l.source === company || l.target === company
        )
        if (!linked) console.warn(`[graph] experience tag "${node}" has no edge to "${company}"`)
      }
    }
  }, [adjacency])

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

  // The part of the canvas nothing sits on top of. On wide screens the intro, the routes
  // row and the side panel overlay the canvas, so routes are framed in what is left; in the
  // stacked layout only the legend along the top edge is kept clear.
  const freeRect = useCallback(() => {
    const c = containerRef.current?.getBoundingClientRect()
    const w = c?.width || size.w
    const h = c?.height || size.h
    let top = 36
    let right = w
    // In the stacked layout the zoom hint sits along the bottom edge.
    let bottom = h - 24
    if (c) {
      const over = (el: HTMLElement | null) => {
        const r = el?.getBoundingClientRect()
        const hit =
          r && r.width > 0 && r.bottom > c.top + 1 && r.top < c.bottom - 1 && r.right > c.left
        return hit && r.left < c.right ? r : null
      }
      const panel = over(panelRef.current)
      const head = over(introRef.current)
      const routes = over(routesRef.current)
      if (panel) right = panel.left - c.left - 16
      if (head) top = head.bottom - c.top + 12
      if (routes) bottom = routes.top - c.top - 12
    }
    return { x: 0, y: top, w: Math.max(160, right), h: Math.max(160, bottom - top) }
  }, [size])

  // ---- fit the whole graph into view -----------------------------------------
  // `bleed` ignores the overlays and uses the whole canvas (while the layout is settling).
  const fit = useCallback(
    (animate: boolean, onlyIds?: Iterable<string>, bleed = false) => {
      const svg = svgRef.current
      const z = zoomRef.current
      if (!svg || !z) return
      const subset = onlyIds ? new Set(onlyIds) : null
      const pts = nodes.filter((n) => (subset ? subset.has(n.id) : visibleIds.has(n.id)))
      if (pts.length === 0) return
      const xs = pts.map((n) => n.x)
      const ys = pts.map((n) => n.y)
      // Extra room at the sides when framing a few nodes, so their names are not clipped.
      const padX = subset ? 95 : 40
      const minX = Math.min(...xs) - padX
      const maxX = Math.max(...xs) + padX
      const minY = Math.min(...ys) - 40
      const maxY = Math.max(...ys) + 40
      const fr = bleed ? { x: 0, y: 0, w: size.w, h: size.h } : freeRect()
      // Cap below 1.6, where every label appears, so a tight route stays readable.
      const k = Math.min(1.5, 0.95 / Math.max((maxX - minX) / fr.w, (maxY - minY) / fr.h))
      const t = zoomIdentity
        .translate(fr.x + fr.w / 2, fr.y + fr.h / 2)
        .scale(k)
        .translate(-(minX + maxX) / 2, -(minY + maxY) / 2)
      const sel = select(svg)
      if (animate) sel.transition().duration(500).call(z.transform, t)
      else sel.call(z.transform, t)
    },
    [nodes, visibleIds, size, freeRect]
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
      const free = freeRect()
      const wide = free.w >= free.h
      opening.forEach((id, i) => {
        const t = i / (opening.length - 1) - 0.5
        const along = (wide ? w : h) * 0.78 * t
        const across = (wide ? h : w) * 0.22 * t
        spine.set(id, wide ? [w / 2 + along, h / 2 + across] : [w / 2 + across, h / 2 + along])
      })
    }
    const target = (d: SimNode) => spine.get(d.id) ?? seed[DOMAIN_OF[d.type] ?? 'craft']
    // Clusters with no link to the main graph (Music and its records, say) have nothing
    // holding them, so repulsion pushes them far off and the view has to zoom right out to
    // show them. Pull those firmly toward their family, like single unlinked nodes.
    const island = new Set<string>()
    {
      const nbrs = new Map<string, string[]>()
      for (const l of links) {
        nbrs.set(l.source, [...(nbrs.get(l.source) ?? []), l.target])
        nbrs.set(l.target, [...(nbrs.get(l.target) ?? []), l.source])
      }
      const seen = new Set<string>()
      const comps: string[][] = []
      for (const n of nodes) {
        if (seen.has(n.id)) continue
        const comp = [n.id]
        seen.add(n.id)
        for (let i = 0; i < comp.length; i++) {
          for (const m of nbrs.get(comp[i]) ?? []) {
            if (!seen.has(m)) {
              seen.add(m)
              comp.push(m)
            }
          }
        }
        comps.push(comp)
      }
      const largest = Math.max(...comps.map((c) => c.length))
      for (const c of comps) if (c.length < largest) for (const id of c) island.add(id)
    }
    const pull = (d: SimNode) =>
      spine.has(d.id) ? 0.3 : d.degree === 0 ? 0.35 : island.has(d.id) ? 0.15 : 0.04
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
          .distance((l) => (l.rel === 'part_of' ? 52 : 70))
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

  // While the layout is still moving, keep framing what will be shown on every tick (until
  // the visitor zooms themselves). Once it settles, frame it for good: the deep-linked path
  // or node, or the opening route.
  const fittedRef = useRef(false)
  useEffect(() => {
    if (tick > 2 && !settled && !userZoomed.current) {
      fittedRef.current = true
      // Frame what will be shown (the opening route, or a deep-linked tour) in the area the
      // intro and panel leave free from the first frames, so the moving layout never sits
      // behind the text and the view doesn't jump when it settles.
      fit(false, path ?? (spot ? [...spot.lit] : undefined))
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
    } else if (startSpot && initial.path) {
      fit(true, [...spotlightOf(adjacency, initial.path).lit])
    } else if (!userZoomed.current) {
      fit(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled])
  useEffect(() => {
    if (fittedRef.current) fit(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleIds])
  // When the window resizes (or the layout switches between stacked and wide), frame again
  // whatever is showing: the tour, the spotlight, the selection, or the whole map.
  const reframeRef = useRef<() => void>(() => {})
  useEffect(() => {
    if (!settled || !fittedRef.current) return
    const t = setTimeout(() => reframeRef.current(), 150)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h])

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
      const fr = freeRect()
      const t = zoomIdentity
        .translate(fr.x + fr.w / 2, fr.y + fr.h / 2)
        .scale(k)
        .translate(-n.x, -n.y)
      select(svg).transition().duration(450).call(z.transform, t)
    },
    [byId, freeRect, transform.k]
  )

  // ---- selection, hover, paths -------------------------------------------------
  const selectNode = useCallback(
    (id: string | null, pan = false) => {
      setSelectedId(id)
      setPath(null)
      // Read the route now: by the time the updater runs, stops has been cleared below.
      const leaving = stopsRef.current
      setReturnTo((prev) => (id ? leaving ?? prev : null))
      setStops(null)
      setSpotFocus(null)
      setSpotPinned(null)
      setQuery('')
      setSearchOpen(false)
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
      const spot = isSpotlight(via) ? spotlightOf(adjacency, via) : null
      const p = spot ? null : routeThrough(adjacency, via)
      const shown = spot ? [...spot.lit] : p
      setSelectedId(spot ? null : via[0])
      setPath(p)
      setSpotFocus(null)
      setSpotPinned(null)
      setRouteDrawn(false)
      setDrawId((d) => d + 1)
      setStops(via)
      setReturnTo(null)
      setQuery('')
      setSearchOpen(false)
      setPickingFrom(null)
      syncUrl({ path: via.join(',') })
      if (shown) {
        // Turn on any filtered-out type the route needs. Keep the same Set when nothing
        // changes: a new one re-runs the visibleIds effect, which re-fits the whole graph
        // over the route framing below.
        setActiveTypes((prev) => {
          const missing = shown.map((id) => byId.get(id)!.type).filter((t) => !prev.has(t))
          return missing.length ? new Set([...prev, ...missing]) : prev
        })
        // Frame the whole route (or everything the spotlight lights) rather than the graph.
        fit(true, shown)
      }
    },
    [adjacency, byId, fit]
  )
  const showPath = useCallback((from: string, to: string) => showRoute([from, to]), [showRoute])

  // Draw the route once the layout has settled (so the opening route traces itself after
  // the map comes to rest), and again whenever a new route is shown. A timer rather than
  // an animation frame, so it still fires in a background tab.
  const spot = useMemo(
    () => (isSpotlight(stops) ? spotlightOf(adjacency, stops!) : null),
    [stops, adjacency]
  )
  // Zoom into one hub of a spotlight (or back out to all of it).
  const pinSpot = (hub: string | null) => {
    if (!spot) return
    setSpotPinned(hub)
    fit(true, hub ? [hub, ...(spot.sats.get(hub) ?? [])] : [...spot.lit])
  }
  reframeRef.current = () => {
    if (path) fit(true, path)
    else if (spot && spotPinned) fit(true, [spotPinned, ...(spot.sats.get(spotPinned) ?? [])])
    else if (spot) fit(true, [...spot.lit])
    else if (selectedId) centerOn(selectedId)
    else fit(true)
  }
  useEffect(() => {
    if ((!path && !spot) || routeDrawn || !settled) return
    const t = setTimeout(() => setRouteDrawn(true), 60)
    return () => clearTimeout(t)
  }, [path, spot, routeDrawn, settled, drawId])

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
  // Time per hop when a route draws itself: the whole route takes about 1.8s at most.
  const drawStep = path && path.length > 1 ? Math.min(320, 1800 / (path.length - 1)) : 0

  // Spotlight weights: hubs and shared satellites are primary (full ink); other satellites are
  // secondary (lighter) unless their hub is hovered in the panel, which also dims the other
  // hub's satellites.
  const spotStrong = (id: string) =>
    !!spot &&
    (spot.hubs.includes(id) ||
      spot.shared.has(id) ||
      (!!spotFocus && (spot.sats.get(spotFocus) ?? []).includes(id)))
  const spotDimmed = (id: string) => !!spot && !!spotFocus && spot.lit.has(id) && !spotStrong(id)

  const nodeOpacity = (id: string) => {
    if (spot) {
      if (!spot.lit.has(id)) return 0.15
      return spotStrong(id) ? 1 : spotDimmed(id) ? 0.3 : 0.65
    }
    // The whole map shows at full strength until the layout settles; then the route takes over.
    // Off-route nodes stay faintly visible, so the rest of the map reads as context.
    if (pathSet) return pathSet.has(id) ? 1 : 0.25
    if (neighborIds) return neighborIds.has(id) ? 1 : 0.18
    return 1
  }
  const linkOpacity = (l: SimLink) => {
    if (pathSet || spot) return 0.08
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

  const routeFor = findRoute
  const activeRoute = path || spot ? routeFor(stops) : undefined
  const routeName = (via: string[]) =>
    routeFor(via)?.label ?? `${byId.get(via[0])?.label} → ${byId.get(via[via.length - 1])?.label}`

  // The whole map again: no route, no selection, every type shown.
  const showOverview = () => {
    selectNode(null)
    setActiveTypes(new Set(allTypes))
    fit(true)
  }

  // The legend doubles as a filter: one toggle per color family.
  const domains = Object.keys(DOMAIN_LABEL) as Domain[]
  const typesOf = (d: Domain) => allTypes.filter((t) => (DOMAIN_OF[t] ?? 'craft') === d)
  const domainOn = (d: Domain) => typesOf(d).some((t) => activeTypes.has(t))
  const toggleDomain = (d: Domain) =>
    setActiveTypes((prev) => {
      const next = new Set(prev)
      const on = typesOf(d).some((t) => prev.has(t))
      for (const t of typesOf(d)) {
        if (on) next.delete(t)
        else next.add(t)
      }
      return next
    })

  const laidOut = tick > 0

  // The legend doubles as a filter by color family. It sits inside the canvas (as chips) in
  // the stacked layout and in the panel's footer (as plain text) on wide screens.
  const legend = (className: string, plain = false) => (
    <div className={className}>
      {domains.map((d) => {
        const on = domainOn(d)
        const look = plain
          ? on
            ? 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
            : 'text-gray-400 line-through dark:text-gray-500'
          : `rounded-full border px-2 py-0.5 backdrop-blur-sm ${
              on
                ? 'border-gray-200 bg-white/80 text-gray-700 dark:border-gray-700 dark:bg-gray-950/70 dark:text-gray-200'
                : 'border-transparent bg-white/50 text-gray-400 line-through dark:bg-gray-950/40 dark:text-gray-500'
            }`
        return (
          <button
            key={d}
            type="button"
            aria-pressed={on}
            title={
              on ? `Hide ${DOMAIN_LABEL[d].toLowerCase()}` : `Show ${DOMAIN_LABEL[d].toLowerCase()}`
            }
            onClick={() => toggleDomain(d)}
            className={`pointer-events-auto flex items-center gap-1.5 text-[11px] font-medium transition ${look}`}
          >
            <span
              aria-hidden
              className={`h-2 w-2 rounded-full ${DOMAIN_BG[d]} ${on ? '' : 'opacity-30'}`}
            />
            {plain ? (
              DOMAIN_LABEL[d]
            ) : (
              <>
                <span className="sm:hidden">{LEGEND_SHORT[d]}</span>
                <span className="hidden sm:inline">{DOMAIN_LABEL[d]}</span>
              </>
            )}
          </button>
        )
      })}
    </div>
  )

  // Search and zoom: a column in the canvas corner when stacked, a row in the bottom bar
  // on wide screens.
  const controls = (className: string, row = false) => (
    <div className={`overflow-hidden border text-gray-700 dark:text-gray-200 ${className}`}>
      {[
        {
          label: searchOpen ? 'Close search' : 'Search the graph',
          icon: searchOpen ? X : Search,
          onClick: () => {
            setQuery('')
            setSearchOpen((o) => !o)
          },
        },
        { label: 'Zoom in', icon: Plus, onClick: () => zoomBy(1.5) },
        { label: 'Zoom out', icon: Minus, onClick: () => zoomBy(1 / 1.5) },
        {
          label: 'Fit to view',
          icon: Maximize2,
          onClick: () => fit(true, path ?? (spot ? [...spot.lit] : undefined)),
        },
      ].map(({ label, icon: Icon, onClick }) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          title={label}
          onClick={onClick}
          className={`hover:bg-gray-900/5 dark:hover:bg-white/10 ${
            row
              ? 'p-2.5 [&:not(:last-child)]:border-r [&:not(:last-child)]:border-gray-200/80 dark:[&:not(:last-child)]:border-white/10'
              : 'p-1.5 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-gray-200 dark:[&:not(:last-child)]:border-gray-700'
          }`}
        >
          <Icon size={row ? 15 : 14} aria-hidden />
        </button>
      ))}
    </div>
  )

  // The search box. `upward` puts the results above the input, for the bottom bar.
  const searchBox = (className: string, upward = false) => (
    <div className={`flex gap-1 ${upward ? 'flex-col-reverse' : 'flex-col'} ${className}`}>
      <div>
        <label className="sr-only" htmlFor="kg-search">
          Search the graph
        </label>
        <input
          id="kg-search"
          type="search"
          ref={searchInputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setQuery('')
              setSearchOpen(false)
            }
          }}
          placeholder={
            pickingFrom ? 'Connect to… (dbt, Hades, Snowflake)' : 'Search: dbt, Hades, Snowflake…'
          }
          className="w-full rounded-md border-gray-300 bg-white text-sm shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
        />
      </div>
      {results.length > 0 && (
        <ul className="max-h-64 divide-y divide-gray-100 overflow-y-auto rounded-md border border-gray-200 bg-white text-sm shadow-sm dark:divide-gray-800 dark:border-gray-700 dark:bg-gray-950">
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
                <span className="flex-1 truncate text-gray-900 dark:text-gray-100">{n.label}</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {TYPE_SINGULAR[n.type]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )

  // ---- labels -------------------------------------------------------------------
  // Which labels to show, and on which side of their node, placed greedily from most to
  // least important so neighbours never print on top of each other. A label that would
  // collide tries the other side of its node; if that collides too it is dropped, unless it
  // is selected, hovered or on the route, which always show.
  const isEmphasised = (id: string) =>
    id === selectedId || (pathSet?.has(id) ?? false) || id === hoverId || spotStrong(id)
  // A spotlight's secondary satellites get smaller, lighter labels.
  const isSecondary = (id: string) => !!spot && spot.lit.has(id) && !spotStrong(id)
  // Full names for whatever is in focus; long names elsewhere are shortened.
  const labelText = (n: GraphNode) =>
    isEmphasised(n.id) || neighborIds?.has(n.id) || spot?.lit.has(n.id) || n.label.length <= 26
      ? n.label
      : `${n.label.slice(0, 24)}…`
  // Label size in graph units. Labels scale with the zoom, so when a tour or spotlight is
  // framed far out they would shrink to a few pixels; lit and on-route labels keep a minimum
  // size on screen instead (hubs larger).
  const labelSize = (n: GraphNode) => {
    const base = isSecondary(n.id) ? 10 : 11
    const k = transform.k || 1
    if (spot?.hubs.includes(n.id)) return Math.max(base, 13.5 / k)
    if (spot?.lit.has(n.id)) return Math.max(base, (isSecondary(n.id) ? 10.5 : 11.5) / k)
    if (pathSet?.has(n.id)) return Math.max(base, 11.5 / k)
    return base
  }
  type Side = 'below' | 'above' | 'right' | 'left'
  const labelSide = new Map<string, Side>()
  if (laidOut) {
    const candidates = nodes
      .filter((n) => visibleIds.has(n.id))
      .map((n) => {
        const prio = spotDimmed(n.id)
          ? 0
          : isEmphasised(n.id)
            ? 3
            : spot?.lit.has(n.id) || neighborIds?.has(n.id)
              ? 2
              : // Faded background nodes get no label while a tour or spotlight is showing,
                // so stray names don't drift under the intro and the panel.
                !pathSet && !spot && (transform.k > 1.6 || (n.weight >= 5 && n.type !== 'post'))
                ? 1
                : 0
        return { n, prio }
      })
      .filter((c) => c.prio > 0)
      .sort((a, b) => b.prio - a.prio || b.n.weight - a.n.weight)
    // Boxes in graph units (labels scale with the zoom, so overlap does not depend on it).
    const placed: [number, number, number, number][] = []
    const hits = (b: [number, number, number, number]) =>
      placed.some((p) => b[0] < p[2] && b[2] > p[0] && b[1] < p[3] && b[3] > p[1])
    for (const { n, prio } of candidates) {
      const r = radiusFor(n)
      const fs = labelSize(n)
      const half = (labelText(n).length * fs * 0.56 + 4) / 2
      const below: [number, number, number, number] = [
        n.x - half,
        n.y + r + 2,
        n.x + half,
        n.y + r + 4 + fs * 1.2,
      ]
      const above: [number, number, number, number] = [
        n.x - half,
        n.y - r - 4 - fs * 1.2,
        n.x + half,
        n.y - r - 2,
      ]
      const right: [number, number, number, number] = [
        n.x + r + 3,
        n.y - fs * 0.6,
        n.x + r + 5 + half * 2,
        n.y + fs * 0.6,
      ]
      const left: [number, number, number, number] = [
        n.x - r - 5 - half * 2,
        n.y - fs * 0.6,
        n.x - r - 3,
        n.y + fs * 0.6,
      ]
      const options: [Side, [number, number, number, number]][] = [
        ['below', below],
        ['above', above],
        ['right', right],
        ['left', left],
      ]
      const free = options.find(([, box]) => !hits(box))
      const [side, box] = free ?? (prio === 3 ? options[0] : [null, null])
      if (!side || !box) continue
      placed.push(box)
      labelSide.set(n.id, side)
    }
  }

  return (
    <div className={HERO_ROOT_CLASS}>
      <div className={HERO_INNER_CLASS}>
        {intro && (
          <div
            ref={introRef}
            className="relative z-10 order-1 xl:pointer-events-auto xl:order-none xl:col-start-1 xl:row-start-1"
          >
            {/* A soft patch of the canvas color, so the text stays readable over the map */}
            <div
              aria-hidden
              className="absolute -inset-8 -z-10 hidden rounded-[3rem] bg-gray-50/80 blur-2xl dark:bg-gray-900/80 xl:block"
            />
            {intro}
          </div>
        )}

        {/* Map controls: on wide screens at the bottom right of the hero. (The tour buttons sit
            at the top of the panel they control.) */}
        <div
          ref={routesRef}
          className="relative z-10 hidden xl:col-span-2 xl:col-start-1 xl:row-start-3 xl:flex xl:items-end xl:justify-end"
        >
          <div className="pointer-events-auto relative">
            {searchOpen && wide && searchBox('absolute bottom-full right-0 z-30 mb-2 w-80', true)}
            {controls(`flex rounded-xl ${GLASS}`, true)}
          </div>
        </div>

        {/* Canvas: a full-width band in the stacked layout, the whole hero on wide screens */}
        <div
          ref={containerRef}
          className={`pointer-events-auto order-3 scroll-mt-20 overflow-hidden border-y border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900 xl:order-none ${HERO_CANVAS_CLASS}`}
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
            aria-label="Interactive knowledge graph of my work, tools and interests. The sections below cover the same ground in text."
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
                    strokeWidth={1.25}
                    className="stroke-gray-400 transition-opacity duration-300 motion-reduce:transition-none dark:stroke-gray-600"
                    opacity={linkOpacity(l)}
                  />
                ))}
              {/* The route, drawn hop by hop on top of the faded edges */}
              {laidOut &&
                path &&
                path.slice(0, -1).map((id, i) => {
                  const a = byId.get(id)!
                  const b = byId.get(path[i + 1])!
                  if (!visibleIds.has(a.id) || !visibleIds.has(b.id)) return null
                  return (
                    <line
                      key={`${drawId}-${i}`}
                      data-route-edge
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={routeDrawn ? 0 : 1}
                      strokeWidth={3}
                      className="pointer-events-none stroke-gray-900 motion-reduce:!transition-none dark:stroke-gray-100"
                      style={{
                        transition: `stroke-dashoffset ${drawStep}ms linear ${i * drawStep}ms`,
                      }}
                    />
                  )
                })}
              {/* A spotlight's links, hub to satellite, fading in once the layout settles */}
              {laidOut &&
                spot &&
                spot.hubs.flatMap((hub) =>
                  (spot.sats.get(hub) ?? []).map((id) => {
                    const a = byId.get(hub)!
                    const b = byId.get(id)!
                    if (!visibleIds.has(a.id) || !visibleIds.has(b.id)) return null
                    const strong = spotStrong(id) && (!spotFocus || spotFocus === hub)
                    const o = !routeDrawn
                      ? 0
                      : spotFocus && spotFocus !== hub
                        ? 0.2
                        : strong
                          ? 1
                          : 0.65
                    return (
                      <line
                        key={`${drawId}-${hub}-${id}`}
                        data-route-edge
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        strokeWidth={strong ? 2.5 : 1.5}
                        opacity={o}
                        className="pointer-events-none stroke-gray-900 transition-opacity duration-500 motion-reduce:transition-none dark:stroke-gray-100"
                      />
                    )
                  })
                )}
              {laidOut &&
                nodes
                  .filter((n) => visibleIds.has(n.id))
                  .map((n) => {
                    const r = radiusFor(n)
                    const d = DOMAIN_OF[n.type] ?? 'craft'
                    // Ring both ends of a route (the start is also the selection).
                    const ringed =
                      n.id === selectedId ||
                      (!!path && n.id === path[path.length - 1]) ||
                      (!!spot && spot.hubs.includes(n.id))
                    const side = labelSide.get(n.id)
                    return (
                      <g
                        key={n.id}
                        data-node={n.id}
                        transform={`translate(${n.x},${n.y})`}
                        opacity={nodeOpacity(n.id)}
                        className="cursor-pointer transition-opacity duration-300 motion-reduce:transition-none"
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
                          strokeWidth={ringed ? 3 : 2}
                          className={ringed ? 'stroke-gray-900 dark:stroke-white' : undefined}
                          style={ringed ? undefined : { stroke: DOMAIN_STROKE[d] }}
                        />
                        {side && (
                          <text
                            x={side === 'right' ? r + 4 : side === 'left' ? -(r + 4) : 0}
                            y={
                              side === 'below'
                                ? r + labelSize(n) + 1
                                : side === 'above'
                                  ? -(r + 5)
                                  : labelSize(n) * 0.35
                            }
                            textAnchor={
                              side === 'right' ? 'start' : side === 'left' ? 'end' : 'middle'
                            }
                            className={`pointer-events-none ${
                              spot?.hubs.includes(n.id) ? 'font-bold' : 'font-medium'
                            } ${
                              isSecondary(n.id)
                                ? 'fill-gray-600 dark:fill-gray-300'
                                : 'fill-gray-800 dark:fill-gray-200'
                            }`}
                            style={{ paintOrder: 'stroke', fontSize: labelSize(n) }}
                            stroke="var(--kg-halo)"
                            strokeWidth={3}
                          >
                            {labelText(n)}
                          </text>
                        )}
                      </g>
                    )
                  })}
            </g>
          </svg>
          {!laidOut && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">
              Laying out the graph…
            </div>
          )}
          {/* Legend, top left, in the stacked layout */}
          {!searchOpen &&
            legend('absolute left-2 top-2 flex max-w-[calc(100%_-_3.5rem)] xl:hidden')}

          {/* Search, opened from the magnifier in the controls (stacked layout) */}
          {searchOpen && !wide && searchBox('absolute left-2 right-12 top-2 z-30')}

          {pickingFrom && (
            <div
              role="status"
              className="pointer-events-none absolute bottom-2 left-1/2 max-w-[calc(100%_-_1rem)] -translate-x-1/2 truncate whitespace-nowrap rounded-full bg-gray-900/90 px-3 py-1 text-xs text-white dark:bg-white/90 dark:text-gray-900 xl:bottom-24"
            >
              Click a node to connect it to {byId.get(pickingFrom)?.label} · Esc to cancel
            </div>
          )}
          {wheelHint && !pickingFrom && (
            <div
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-gray-900/90 px-3 py-1.5 text-xs text-white dark:bg-white/90 dark:text-gray-900"
            >
              Hold Ctrl or ⌘ and scroll to zoom
            </div>
          )}
          {controls(
            'absolute right-2 top-2 flex flex-col rounded-md border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-gray-950/90 xl:hidden'
          )}
          {!pickingFrom && (
            <div className="pointer-events-none absolute bottom-2 left-3 text-[11px] text-gray-500 dark:text-gray-400 xl:hidden">
              <span className="[@media(pointer:coarse)]:hidden">
                Ctrl/⌘ + scroll to zoom · drag to pan
              </span>
              <span className="hidden [@media(pointer:coarse)]:inline">
                Two fingers to pan and zoom
              </span>
            </div>
          )}
        </div>

        {/* Side panel, with no card at any size: below the canvas when stacked; on wide screens
            it sits on the map behind a hairline on its left, over a soft patch of the canvas
            color that keeps the text readable. */}
        <aside
          ref={panelRef}
          className="pointer-events-auto relative z-10 order-4 mt-6 flex min-h-0 flex-col xl:order-none xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:mt-0 xl:max-h-full xl:self-start xl:border-l xl:border-gray-300 xl:pl-6 dark:xl:border-gray-700"
        >
          <div
            aria-hidden
            className="absolute -inset-y-6 -right-8 left-0 -z-10 hidden bg-gray-50/80 blur-2xl dark:bg-gray-900/80 xl:block"
          />
          {/* The tours, as tabs at the top of the panel they change. Clicking the active one
              returns to the whole map. */}
          <div className="mb-5 shrink-0 xl:pt-1">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Take a tour
              </p>
              {/* The opening view has no button of its own; this returns to it. */}
              {activeRoute?.id !== DEFAULT_ROUTE.id && (
                <button
                  type="button"
                  onClick={() => showRoute(DEFAULT_ROUTE.stops)}
                  className="text-xs font-medium text-gray-500 underline-offset-2 hover:text-gray-900 hover:underline dark:text-gray-400 dark:hover:text-gray-100"
                >
                  ↺ Back to the start
                </button>
              )}
            </div>
            {/* A selector: one row of pills sized to their labels, the active tour filled */}
            <div className="flex flex-wrap gap-1">
              {ROUTES.map((r) => {
                const on = activeRoute?.id === r.id
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={on}
                    title={on ? 'Back to the whole map' : undefined}
                    onClick={() => (on ? showOverview() : showRoute(r.stops))}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${
                      on
                        ? 'border-primary-500 bg-primary-500 text-on-primary'
                        : 'border-gray-300 text-gray-800 hover:border-primary-500/40 hover:bg-primary-500/10 dark:border-gray-600 dark:text-gray-100'
                    }`}
                  >
                    {r.label}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto pb-2 text-sm xl:pb-5">
            {spot && activeRoute ? (
              <SpotlightView
                route={activeRoute}
                spot={spot}
                byId={byId}
                focus={spotFocus}
                pinned={spotPinned}
                onFocus={setSpotFocus}
                onPin={pinSpot}
                onPick={(id) => selectNode(id, true)}
              />
            ) : path && selected ? (
              <PathView
                path={path}
                byId={byId}
                adjacency={adjacency}
                route={activeRoute}
                onPick={(id) => selectNode(id, true)}
                onHover={setHoverId}
              />
            ) : path === null && pathTarget && selected ? (
              <div className="space-y-3">
                <p className="text-gray-600 dark:text-gray-300">
                  No connection between <strong>{selected.label}</strong> and{' '}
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
                onSearch={() => setSearchOpen(true)}
                onClose={() => selectNode(null)}
                backTo={
                  returnTo
                    ? { label: routeName(returnTo), onClick: () => showRoute(returnTo) }
                    : undefined
                }
              />
            ) : (
              <Intro graph={graph} />
            )}
          </div>
          {/* What the colors mean; each one also hides or shows its family (wide screens) */}
          <div className="hidden shrink-0 border-t border-gray-300 py-3 dark:border-gray-700 xl:block">
            {legend('flex items-center justify-between gap-3', true)}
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
        {graph.stats.links} connections. Click any node to see how it ties into the rest, or take
        one of the tours. Bigger circles have more connections (blog posts don't count toward size).
      </p>
      <p className="text-xs text-gray-500 dark:text-gray-400">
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
  onSearch,
  onClose,
  backTo,
}: {
  node: GraphNode
  connections: [string, { node: GraphNode; note?: string }[]][]
  suggestions: { node: GraphNode; steps: number }[]
  picking: boolean
  onPick: (id: string) => void
  onPath: (to: string) => void
  onStartPicking: () => void
  onCancelPicking: () => void
  onSearch: () => void
  onClose: () => void
  backTo?: { label: string; onClick: () => void }
}) {
  const d = DOMAIN_OF[node.type] ?? 'craft'
  const meta = [
    node.role,
    node.author && `by ${node.author}`,
    node.artist && `by ${node.artist}`,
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
      {backTo && (
        <button
          type="button"
          onClick={backTo.onClick}
          className="-mt-1 text-xs font-medium text-primary-500 hover:underline dark:text-primary-400"
        >
          ← Back to {backTo.label}
        </button>
      )}
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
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
        {node.type === 'org' && (
          <div className="mt-1 text-sm">
            <ExperienceLink company={node.id}>See in Experience ↓</ExperienceLink>
          </div>
        )}
      </div>

      {connections.map(([rel, items]) => (
        <div key={rel}>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {rel}
          </h3>
          <ul className="space-y-1">
            {items.map(({ node: other, note }) => {
              // What I did with this node at that company, from the Experience bullets.
              const proof = PROOF.get(node.id)?.get(other.id)
              return (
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
                        <span className="block text-xs text-gray-500 dark:text-gray-400">
                          {note}
                        </span>
                      )}
                    </span>
                  </button>
                  {proof && (
                    <div className="ml-4 mt-0.5 text-xs text-gray-600 dark:text-gray-400">
                      <ul className="space-y-0.5">
                        {proof.slice(0, 2).map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                      <ExperienceLink company={other.id} node={node.id}>
                        {proof.length > 2
                          ? `See all ${proof.length} in Experience`
                          : 'See in Experience'}{' '}
                        ↓
                      </ExperienceLink>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}

      {(suggestions.length > 0 || picking) && (
        <div className="border-t border-gray-200 pt-3 dark:border-gray-800">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            How does this connect to…
          </h3>
          {picking ? (
            <div className="rounded-md border border-dashed border-primary-500/60 px-3 py-2 text-xs text-gray-700 dark:text-gray-300">
              Click any node on the map, or{' '}
              <button type="button" onClick={onSearch} className="text-primary-500 hover:underline">
                search
              </button>
              .{' '}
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
                      <span className="shrink-0 text-xs text-gray-500 dark:text-gray-400">
                        {steps} steps →
                      </span>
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

// Scrolls down to Experience (and highlights the bullets for `node`) when it is on this
// page; otherwise the href opens it on the landing page.
function ExperienceLink({
  company,
  node,
  children,
}: {
  company: string
  node?: string
  children: React.ReactNode
}) {
  return (
    <a
      href="/#experience"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        if (showInExperience(company, node)) e.preventDefault()
      }}
      className="mt-0.5 inline-block font-medium text-primary-500 hover:underline dark:text-primary-400"
    >
      {children}
    </a>
  )
}

function PathView({
  path,
  byId,
  adjacency,
  route,
  onPick,
  onHover,
}: {
  path: string[]
  route?: Route
  byId: Map<string, GraphNode>
  adjacency: Map<string, (GraphLink & { sourceNode: GraphNode; targetNode: GraphNode })[]>
  onPick: (id: string) => void
  onHover: (id: string | null) => void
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
    <div>
      {!route?.untitled && (
        <h2 className="text-lg font-bold leading-snug text-gray-900 dark:text-gray-100">
          {route ? (
            route.label
          ) : (
            <>
              {first?.label} → {last?.label}
            </>
          )}
        </h2>
      )}
      {route && (
        <p
          className={`leading-relaxed ${
            route.untitled
              ? 'text-gray-700 dark:text-gray-200'
              : 'mt-1.5 text-gray-600 dark:text-gray-300'
          }`}
        >
          {route.blurb}
        </p>
      )}
      {/* The stops as a timeline: one rail running through the dots */}
      <ol className="mt-4">
        {hops.map((h, i) => {
          const n = byId.get(h.id)!
          const note = route?.notes?.[h.id] ?? h.note
          return (
            <li key={`${h.id}-${i}`} className="relative pb-4 pl-6 last:pb-0">
              {i < hops.length - 1 && (
                <span
                  aria-hidden
                  className="absolute bottom-[-0.3rem] left-[4.5px] top-[1.15rem] w-px bg-gray-300 dark:bg-gray-700"
                />
              )}
              <span
                aria-hidden
                className={`absolute left-0 top-[0.3rem] h-2.5 w-2.5 rounded-full ${
                  DOMAIN_BG[DOMAIN_OF[n.type] ?? 'craft']
                }`}
              />
              <div className="leading-snug">
                {(route?.rels?.[h.id] ?? h.rel) && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {route?.rels?.[h.id] ?? h.rel}{' '}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onPick(h.id)}
                  onMouseEnter={() => onHover(h.id)}
                  onMouseLeave={() => onHover(null)}
                  onFocus={() => onHover(h.id)}
                  onBlur={() => onHover(null)}
                  className="text-left font-semibold text-gray-900 underline-offset-2 hover:text-primary-600 hover:underline dark:text-gray-100 dark:hover:text-primary-400"
                >
                  {n.label}
                </button>
              </div>
              {note && (
                <p className="mt-0.5 text-[13px] leading-relaxed text-gray-600 dark:text-gray-400">
                  {note}
                </p>
              )}
            </li>
          )
        })}
      </ol>
      {route?.detail && <DetailLink detail={route.detail} />}
    </div>
  )
}

// Links a tour down to the section that tells its story in full. Scrolls in place when the
// section is on this page; the href covers /graph.
function DetailLink({ detail }: { detail: { label: string; section: string } }) {
  return (
    <a
      href={`/#${detail.section}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        const el = document.getElementById(detail.section)
        if (!el) return
        e.preventDefault()
        el.scrollIntoView({ behavior: 'auto', block: 'start' })
      }}
      className="mt-4 inline-block text-[13px] font-medium text-primary-500 hover:underline dark:text-primary-400"
    >
      {detail.label} ↓
    </a>
  )
}

// A spotlight tour's panel: one compact block per hub with its summary, what it is made of
// (a project's tools; an interest's books, games or artists) and any links. Hovering a block
// focuses that hub on the map.
function SpotlightView({
  route,
  spot,
  byId,
  focus,
  pinned,
  onFocus,
  onPin,
  onPick,
}: {
  route: Route
  spot: ReturnType<typeof spotlightOf>
  byId: Map<string, GraphNode>
  focus: string | null
  pinned: string | null
  onFocus: (hub: string | null) => void
  onPin: (hub: string | null) => void
  onPick: (id: string) => void
}) {
  const shared = [...spot.shared].map((id) => byId.get(id)?.label).filter(Boolean)
  return (
    <div>
      {pinned && (
        <button
          type="button"
          onClick={() => onPin(null)}
          className="mb-1 text-xs font-medium text-primary-500 hover:underline dark:text-primary-400"
        >
          ← All {route.label.replace(/^My /, '').toLowerCase()}
        </button>
      )}
      <h2 className="text-lg font-bold leading-snug text-gray-900 dark:text-gray-100">
        {route.label}
      </h2>
      <p className="mt-1.5 leading-relaxed text-gray-600 dark:text-gray-300">{route.blurb}</p>
      <ul className="mt-4 space-y-3">
        {spot.hubs.map((hub) => {
          const node = byId.get(hub)
          if (!node) return null
          const members = (spot.sats.get(hub) ?? [])
            .map((id) => byId.get(id))
            .filter(
              (n): n is GraphNode =>
                !!n && n.type !== 'concept' && n.type !== 'theme' && n.type !== 'interest'
            )
          const links = projectsData.find((p) => p.graphId === hub)?.links ?? []
          const dimmed = !!focus && focus !== hub
          return (
            <li
              key={hub}
              onMouseEnter={() => onFocus(hub)}
              onMouseLeave={() => onFocus(null)}
              onFocus={() => onFocus(hub)}
              onBlur={() => onFocus(null)}
              className={`-mx-3 rounded-lg px-3 py-2 transition ${
                focus === hub ? 'bg-gray-900/5 dark:bg-white/5' : ''
              } ${dimmed ? 'opacity-60' : ''}`}
            >
              <button
                type="button"
                onClick={() => onPin(pinned === hub ? null : hub)}
                title={pinned === hub ? 'Show them all again' : `Zoom into ${node.label}`}
                className="text-left font-semibold text-gray-900 underline-offset-2 hover:underline dark:text-gray-100"
              >
                {node.label}
                <span aria-hidden className="ml-1 text-xs font-normal text-gray-500">
                  {pinned === hub ? '−' : '+'}
                </span>
              </button>
              {route.notes?.[hub] && (
                <p className="mt-0.5 text-[13px] leading-snug text-gray-600 dark:text-gray-400">
                  {route.notes[hub]}
                </p>
              )}
              <p className="mt-1.5 text-[13px] leading-relaxed text-gray-700 dark:text-gray-300">
                {members.map((t, i) => (
                  <span key={t.id}>
                    {i > 0 && <span className="text-gray-400 dark:text-gray-500"> · </span>}
                    <span className={spot.shared.has(t.id) ? 'font-semibold' : undefined}>
                      {t.artist ?? t.label}
                    </span>
                  </span>
                ))}
              </p>
              {links.length > 0 && (
                <p className="mt-1.5 flex flex-wrap gap-x-3 text-xs font-medium">
                  {links.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      className="text-primary-500 hover:underline dark:text-primary-400"
                    >
                      {l.label} {/^https?:/.test(l.href) ? '↗' : '→'}
                    </Link>
                  ))}
                </p>
              )}
            </li>
          )
        })}
      </ul>
      {shared.length > 0 && (
        <p className="mt-3 text-[13px] text-gray-600 dark:text-gray-400">
          Both are built on <span className="font-semibold">{shared.join(' and ')}</span>.
        </p>
      )}
      {route.detail && <DetailLink detail={route.detail} />}
    </div>
  )
}
