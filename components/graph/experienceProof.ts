import experience from '@/data/experience'

// Links the graph down to the Experience section. data/experience.ts tags each bullet with
// the graph nodes it is evidence for; this indexes those tags by node, then by company, so a
// node's card can show "what I actually did with this" under each company it connects to.

// node id -> company node id -> the bullets' one-line summaries, in résumé order
export const PROOF = new Map<string, Map<string, string[]>>()
for (const job of experience) {
  const company = job.graphIds[0]
  for (const role of job.roles) {
    for (const h of role.highlights) {
      for (const node of h.nodes) {
        const byCompany = PROOF.get(node) ?? new Map<string, string[]>()
        byCompany.set(company, [...(byCompany.get(company) ?? []), h.short])
        PROOF.set(node, byCompany)
      }
    }
  }
}

// Scroll to a company in Experience and briefly highlight the bullets tagged with `node`.
// Returns false when Experience is not on this page (the standalone /graph view), so the
// caller can fall back to following its /#experience link.
export function showInExperience(company: string, node?: string): boolean {
  const block = document.querySelector<HTMLElement>(`[data-exp-company="${CSS.escape(company)}"]`)
  if (!block) return false
  const hits = node
    ? [...block.querySelectorAll<HTMLElement>(`[data-nodes~="${CSS.escape(node)}"]`)]
    : []
  for (const hit of hits) {
    const details = hit.closest('details')
    if (details) details.open = true
  }
  // `auto` follows the CSS scroll-behavior, which honours reduced motion.
  ;(hits[0] ?? block).scrollIntoView({ behavior: 'auto', block: hits[0] ? 'center' : 'start' })
  for (const el of hits) {
    el.classList.remove('exp-flash')
    void el.offsetWidth // restart the animation if it is already running
    el.classList.add('exp-flash')
    el.addEventListener('animationend', () => el.classList.remove('exp-flash'), { once: true })
  }
  return true
}
