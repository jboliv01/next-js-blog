import { allAuthors, allBlogs, type Authors } from 'contentlayer/generated'
import { MDXLayoutRenderer } from 'pliny/mdx-components'
import { sortPosts } from 'pliny/utils/contentlayer'
import GraphSection from '@/components/graph/GraphSection'
import { loadGraph } from '@/components/graph/loadGraph'
import Section from '@/components/home/Section'
import Intro from '@/components/home/Intro'
import Experience from '@/components/home/Experience'
import Projects from '@/components/home/Projects'
import Writing from '@/components/home/Writing'
import OffTheClock from '@/components/home/OffTheClock'

// The whole site on one page: intro, the knowledge graph, then the detail behind it.
// Header links (data/headerNavLinks.ts) point at the section ids.
export default function Home() {
  const graph = loadGraph()
  const author = allAuthors.find((a) => a.slug === 'default') as Authors
  const posts = sortPosts(allBlogs)
    .filter((p) => p.draft !== true)
    .map(({ slug, title, date, summary }) => ({ slug, title, date, summary }))

  return (
    <>
      <Intro author={author} />

      <Section
        id="graph"
        title="How it all connects"
        lead="My work, the tools and ideas behind it, and the rest of life, as one map. Follow a route, or click anything to explore."
      >
        <GraphSection graph={graph} />
      </Section>

      <Section id="about" title="About">
        <div className="prose max-w-3xl dark:prose-invert">
          <MDXLayoutRenderer code={author.body.code} />
        </div>
      </Section>

      <Section id="experience" title="Experience">
        <Experience graph={graph} />
      </Section>

      <Section id="projects" title="Projects">
        <Projects graph={graph} />
      </Section>

      <Section id="writing" title="Writing" lead="Notes from learning in public.">
        <Writing posts={posts} />
      </Section>

      <Section id="off-the-clock" title="Off the clock">
        <OffTheClock graph={graph} />
      </Section>

      <Section id="contact" title="Get in touch">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl text-gray-700 dark:text-gray-300">
            Want to talk about dbt at scale, data quality, dimensional modeling, or what to read
            next? I'd like to hear from you.
          </p>
          {author.email && (
            <a
              href={`mailto:${author.email}`}
              className="inline-flex shrink-0 items-center justify-center rounded-md bg-primary-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-600"
            >
              Email me
            </a>
          )}
        </div>
      </Section>
    </>
  )
}
