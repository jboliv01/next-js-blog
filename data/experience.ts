// Work history for the landing page's Experience section, newest first.
//
// `graphIds` link an entry to company nodes in data/graph/nodes.yml: the section shows a
// "Show in graph" link and lists the tools those nodes `use` in edges.yml, so tools are
// maintained in one place (the graph).
//
// TODO(résumé): Jonah is supplying titles, dates and highlights. Until then this holds only
// what the About page already says; nothing here is invented.

export type ExperienceEntry = {
  company: string
  graphIds: string[]
  title: string
  start?: string // e.g. 'Mar 2023'
  end?: string // omit for a current role
  current?: boolean
  location?: string
  highlights: string[]
}

const experience: ExperienceEntry[] = [
  {
    company: 'Churchill Downs Incorporated',
    graphIds: ['churchill-downs'],
    title: 'BI Engineer',
    current: true,
    location: 'Louisville, Kentucky',
    highlights: [
      'Data engineering and data quality across a 3,800+ model dbt and Snowflake warehouse that powers MicroStrategy reporting.',
      'Migrating pipelines, building Python tooling and automating CI/CD checks.',
      'Designing the validation frameworks that keep the data trustworthy.',
    ],
  },
  {
    // TODO(résumé): split into one entry per role, with titles and dates.
    company: 'Yum! Brands and KFC',
    graphIds: ['yum-brands', 'kfc'],
    title: 'BI analyst and site reliability roles',
    highlights: [],
  },
]

export default experience
