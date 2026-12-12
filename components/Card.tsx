'use client'

import React, { useState, type ReactNode } from 'react'
import Image from './Image'
import Link from './Link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface CardProps {
  title: string
  description: string
  imgSrcs?: string[]
  // Named destinations ("GitHub", "Dashboard"…); the first one is the primary button.
  links?: { label: string; href: string }[]
  children?: ReactNode
}

const isExternal = (href: string) => /^https?:\/\//.test(href)

const Card: React.FC<CardProps> = ({ title, description, imgSrcs = [], links = [], children }) => {
  const href = links[0]?.href
  const [currentIndex, setCurrentIndex] = useState(0)

  const handlePrevImage = () => {
    setCurrentIndex((prevIndex) => (prevIndex === 0 ? imgSrcs.length - 1 : prevIndex - 1))
  }

  const handleNextImage = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % imgSrcs.length)
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900">
      {imgSrcs.length > 0 && (
        <div className="relative aspect-video w-full overflow-hidden">
          <Image
            alt={title}
            src={imgSrcs[currentIndex]}
            className="h-full w-full object-cover object-left transition-all duration-300 hover:scale-105"
            width={800}
            height={450}
          />
          {imgSrcs.length > 1 && (
            <>
              <button
                aria-label="Previous image"
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black bg-opacity-50 p-2 text-white transition-opacity duration-300 hover:bg-opacity-75"
                onClick={handlePrevImage}
              >
                <ChevronLeft size={24} />
              </button>
              <button
                aria-label="Next image"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black bg-opacity-50 p-2 text-white transition-opacity duration-300 hover:bg-opacity-75"
                onClick={handleNextImage}
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="mb-3 text-lg font-bold tracking-tight text-gray-900 dark:text-white">
          {href ? (
            <Link href={href} className="hover:text-primary-400">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        <p className="mb-4 text-[15px] leading-relaxed text-gray-600 dark:text-gray-300">
          {description}
        </p>
        {children}
        {links.length > 0 && (
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
            {links.map((l, i) => (
              <Link
                key={l.href}
                href={l.href}
                className={
                  i === 0
                    ? 'inline-flex items-center rounded-md bg-primary-500 px-2.5 py-2 text-xs font-medium text-on-primary transition-colors hover:bg-primary-600'
                    : 'inline-flex items-center rounded-md border border-gray-300 px-2.5 py-2 text-xs font-medium text-gray-800 transition-colors hover:border-primary-500 hover:text-primary-600 dark:border-gray-700 dark:text-gray-200 dark:hover:text-primary-400'
                }
              >
                {l.label}
                <span aria-hidden className="ml-1.5">
                  {isExternal(l.href) ? '↗' : '→'}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Card
