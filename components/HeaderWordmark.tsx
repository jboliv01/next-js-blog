'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import siteMetadata from '@/data/siteMetadata'
import Link from './Link'

// The site name in the header, linking home. On the landing page the intro already shows
// the name in large type, so the header's copy stays hidden until that heading scrolls
// under the header. Every other page shows it all the time.
export const INTRO_NAME_ID = 'intro-name'

export default function HeaderWordmark() {
  const onHome = usePathname() === '/'
  const [introVisible, setIntroVisible] = useState(true)

  useEffect(() => {
    if (!onHome) return setIntroVisible(true)
    const graph = document.getElementById('graph')
    if (!graph) return
    const header = document.querySelector('header')
    // Treat the strip under the sticky header as off-screen.
    const top = header ? Math.round(header.getBoundingClientRect().height) : 0
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.target.isConnected) setIntroVisible(entry.isIntersecting)
      },
      { rootMargin: `-${top}px 0px 0px 0px` }
    )
    // Suspense swaps the placeholder intro for a new heading when the graph loads.
    // Watch only the section's direct children, not the moving nodes in the SVG.
    const observeHeading = () => {
      io.disconnect()
      const heading = document.getElementById(INTRO_NAME_ID)
      if (heading) io.observe(heading)
    }
    const swaps = new MutationObserver(observeHeading)
    swaps.observe(graph, { childList: true })
    observeHeading()
    return () => {
      swaps.disconnect()
      io.disconnect()
    }
  }, [onHome])

  const hidden = onHome && introVisible
  return (
    <Link
      href="/"
      aria-label={`${siteMetadata.headerTitle}, home`}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      className={`text-xl font-bold tracking-tight text-gray-900 transition-opacity duration-300 motion-reduce:transition-none dark:text-gray-100 ${
        hidden ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {siteMetadata.headerTitle}
    </Link>
  )
}
