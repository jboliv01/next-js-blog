import React from 'react'
import projectsData from '@/data/projectsData'
import Card from '@/components/Card'
import { genPageMetadata } from 'app/seo'
import SectionContainer from '@/components/SectionContainer'

export const metadata = genPageMetadata({ title: 'Projects' })

export default function Projects() {
  return (
    <div className="bg-gray-100 dark:bg-gray-900">
      <div className="py-16">
        <h1 className="mb-6 px-4 text-3xl font-extrabold text-gray-900 dark:text-gray-100 sm:text-4xl sm:leading-10 md:text-6xl md:leading-14">
          Projects
        </h1>
        <div className="grid gap-6 px-4 md:grid-cols-2 lg:grid-cols-3">
          {projectsData.map((project) => (
            <Card
              key={project.title}
              title={project.title}
              description={project.description}
              imgSrcs={project.imgSrcs}
              href={project.href}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
