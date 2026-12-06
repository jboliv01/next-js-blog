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
        lead="My work, the tools and ideas behind it, and the rest of life, as one map. It opens on the route from my day job to Elden Ring. Click anything to explore."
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
        <Projects />
      </Section>

      <Section id="writing" title="Writing" lead="Notes from learning in public.">
        <Writing posts={posts} />
      </Section>

      <Section id="off-the-clock" title="Off the clock">
        <OffTheClock graph={graph} />
      </Section>
    </>
  )
}
