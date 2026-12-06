import projectsData from '@/data/projectsData'
import Card from '@/components/Card'
import GraphLink from '@/components/graph/GraphLink'

export default function Projects() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {projectsData.map((project) => (
        <Card
          key={project.title}
          title={project.title}
          description={project.description}
          imgSrcs={project.imgSrcs}
          href={project.href}
        >
          {project.graphId && (
            <GraphLink
              node={project.graphId}
              className="ml-4 text-sm text-primary-500 hover:underline dark:text-primary-400"
            >
              Show in graph →
            </GraphLink>
          )}
        </Card>
      ))}
    </div>
  )
}
