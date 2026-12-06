'use client'

import React, { useState, type ReactNode } from 'react'
import Image from './Image'
import Link from './Link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface CardProps {
  title: string
  description: string
  href?: string
  imgSrcs?: string[]
  children?: ReactNode
}

const Card: React.FC<CardProps> = ({ title, description, imgSrcs = [], href, children }) => {
  const [currentIndex, setCurrentIndex] = useState(0)

  const handlePrevImage = () => {
    setCurrentIndex((prevIndex) => (prevIndex === 0 ? imgSrcs.length - 1 : prevIndex - 1))
  }

  const handleNextImage = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % imgSrcs.length)
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900">
      {imgSrcs.length > 0 && (
        <div className="relative aspect-video w-full overflow-hidden">
          <Image
            alt={title}
            src={imgSrcs[currentIndex]}
            className="h-full w-full object-cover object-center transition-all duration-300 hover:scale-105"
            width={800}
            height={450}
          />
          {imgSrcs.length > 1 && (
            <>
              <button
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black bg-opacity-50 p-2 text-white transition-opacity duration-300 hover:bg-opacity-75"
                onClick={handlePrevImage}
              >
                <ChevronLeft size={24} />
              </button>
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black bg-opacity-50 p-2 text-white transition-opacity duration-300 hover:bg-opacity-75"
                onClick={handleNextImage}
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}
        </div>
      )}
      <div className="p-6">
        <h3 className="mb-3 text-xl font-bold text-gray-900 dark:text-white">
          {href ? (
            <Link href={href} className="hover:text-primary-400">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        <p className="mb-4 text-gray-600 dark:text-gray-300">{description}</p>
        {href && (
          <Link
            href={href}
            className="inline-flex items-center rounded-md bg-primary-500 px-4 py-2 text-sm font-medium text-white transition-colors duration-300 hover:bg-primary-600"
          >
            Learn more
            <ChevronRight size={16} className="ml-2" />
          </Link>
        )}
        {children}
      </div>
    </div>
  )
}

export default Card
