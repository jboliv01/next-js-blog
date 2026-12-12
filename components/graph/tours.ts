// Path tours follow real edges. Only stops with a story get a paragraph in the
// panel. Spotlight tours instead show each hub and its immediate connections.
export type Route = {
  id: string
  label: string
  title: string
  stops: string[]
  // Offsets from the center of the desktop graph, in stop order.
  layout?: [number, number][]
  notes: Record<string, string>
  detail?: { label: string; section: string }
  spotlight?: boolean
}

const experience = { label: 'View experience', section: 'experience' }

export const ROUTES: Route[] = [
  {
    id: 'career',
    label: 'My career',
    title: 'From dashboards to data quality',
    stops: ['kfc', 'power-bi', 'yum-brands', 'ci-cd', 'dbt', 'churchill-downs'],
    layout: [
      [-161, 103],
      [-225, -4],
      [-117, -87],
      [28, -105],
      [70, -4],
      [209, 53],
    ],
    detail: experience,
    notes: {
      kfc: 'I started in operations, building a Power BI dashboard to track upgrades at 3,800+ restaurants.',
      'yum-brands':
        'I built a pipeline to track $1M+ in annual cloud costs, then led the move to Power BI and introduced CI/CD.',
      'churchill-downs':
        'Today I manage warehouse releases and trace reporting errors back to their source.',
    },
  },
  {
    id: 'projects',
    label: 'Projects',
    title: 'What I build outside work',
    stops: ['yelp-pipeline', 'nyc-taxi-analytics', 'knowledge-graph'],
    spotlight: true,
    detail: { label: 'View projects', section: 'projects' },
    notes: {
      'yelp-pipeline': 'How do reviews change over time across business categories?',
      'nyc-taxi-analytics': 'Where did New Yorkers catch a ride in 2019 and 2020?',
      'knowledge-graph': 'What connects my day job to my bookshelf?',
    },
  },
  {
    id: 'trust',
    label: 'Data quality',
    title: 'Can we trust the new feed?',
    stops: ['aws', 'snowflake', 'dbt', 'datadog', 'data-quality', 'microstrategy'],
    layout: [
      [-240, 45],
      [-154, -68],
      [-50, -32],
      [13, 94],
      [142, 63],
      [211, -86],
    ],
    detail: experience,
    notes: {
      snowflake:
        'We moved a daily slot machine feed to S3 and Snowflake. Revenue auditors depended on the numbers.',
      datadog:
        'I set up alerts for late or incomplete data in Snowflake and dbt. But even a complete file can have the wrong numbers.',
      'data-quality':
        'I ran the old and new pipelines side by side and verified that the results matched within 1% before we switched over.',
    },
  },
  {
    id: 'interests',
    label: 'Interests',
    title: 'Off the clock',
    stops: ['reading', 'video-games', 'music'],
    spotlight: true,
    detail: { label: 'See all interests', section: 'off-the-clock' },
    notes: {
      reading: 'On my shelf, data modeling sits alongside Greek mythology.',
      'video-games': 'I like getting lost in the worlds of Hades and Elden Ring.',
      music: 'I collect vinyl, from MJ Lenderman to Fontaines D.C.',
    },
  },
]

export const DEFAULT_ROUTE: Route = {
  id: 'opening',
  label: 'Overview',
  title: 'From data warehouses to the underworld',
  stops: [
    'churchill-downs',
    'data-warehousing',
    'dimensional-modeling',
    'mixed-model-arts',
    'reading',
    'the-odyssey',
    'greek-mythology',
    'hades',
  ],
  layout: [
    [-349, 52],
    [-306, -84],
    [-77, -102],
    [-71, 4],
    [61, 98],
    [163, 72],
    [217, -46],
    [340, -90],
  ],
  notes: {
    'churchill-downs': 'How do you turn a hotel stay or a day at the races into a data model?',
    'mixed-model-arts':
      'That question followed me home. I’m reading Joe Reis’s book on data modeling.',
    'the-odyssey': 'On the same shelf is Homer. I read the Fagles translation of The Odyssey.',
    hades: 'Odysseus visits the underworld. In one of my favorite games, I’m trying to get out.',
  },
}
