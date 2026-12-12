// Project cards on the landing page. Tool pills come from the project's `uses` edges in
// data/graph/edges.yml (via graphId); `links` say exactly where each button goes.
export type Project = {
  title: string
  description: string
  imgSrcs: string[]
  links: { label: string; href: string }[]
  graphId?: string
}

const projectsData: Project[] = [
  {
    title: 'NYC Taxi Analytics Warehouse',
    description:
      'I combined two years of NYC taxi and for-hire trips in one warehouse so you can compare ride volumes across services and neighborhoods.',
    imgSrcs: [
      '/static/images/de-zc/w4/dashboard.png',
      '/static/images/de-zc/w4/dbt-dag.png',
      '/static/images/de-zc/w4/dbt-staging-dag.png',
    ],
    links: [
      { label: 'Write-up', href: '/blog/de-zc-w4' },
      {
        label: 'Dashboard',
        href: 'https://lookerstudio.google.com/embed/reporting/e6b2c2a8-4d71-440c-9c9c-e7d06651eef0/page/2b9qD',
      },
      { label: 'Code', href: 'https://github.com/jboliv01/MagePipelines' },
    ],
    graphId: 'nyc-taxi-analytics',
  },
  {
    title: 'Yelp Review Trends Pipeline',
    description:
      'I processed 8 GB of Yelp data to explore how review trends vary by business category and change over time.',
    imgSrcs: [
      '/static/images/de-zc/w4/dashboard_yelp.png',
      '/static/images/de-zc-capstone-dag.png',
      '/static/images/de-zc/w5/spark-job-complete.png',
    ],
    links: [
      { label: 'GitHub', href: 'https://github.com/jboliv01/yelp_end_to_end_batch_pipeline' },
    ],
    graphId: 'yelp-pipeline',
  },
  {
    title: 'Personal Knowledge Graph',
    description:
      'I built this site’s interactive map to connect my work, books and games. Automated checks catch broken connections before each release.',
    imgSrcs: ['/static/images/knowledge-graph.svg'],
    links: [
      { label: 'Explore map', href: '/graph' },
      { label: 'Source', href: 'https://github.com/jboliv01/next-js-blog' },
    ],
    graphId: 'knowledge-graph',
  },
]

export default projectsData
