// Work history for the landing page's Experience section, newest first. Taken from the résumé.
//
// `graphIds` link a company to its node in data/graph/nodes.yml: the section shows a
// "Show in graph" link and lists the tools that node `uses` in edges.yml, so tools are
// maintained in one place (the graph).
//
// Each highlight lists the graph `nodes` it is evidence for. When a visitor opens one of
// those nodes in the graph, its card shows the `short` line under the company and a
// "See in Experience" link that scrolls here and highlights the bullet. Tag only nodes the
// company is connected to in edges.yml, so the line has a company row to sit under.

export type Highlight = {
  text: string
  short: string // one line for the graph card
  featured?: boolean // show this highlight in the compact company timeline
  nodes: string[] // graph node ids this bullet is evidence for
}

export type Role = {
  title: string
  start: string // e.g. 'Oct 2024'
  end?: string // omit for a current role
  highlights: Highlight[]
}

export type ExperienceEntry = {
  company: string
  graphIds: string[]
  location: string
  roles: Role[] // newest first
}

const experience: ExperienceEntry[] = [
  {
    company: 'Churchill Downs Incorporated',
    graphIds: ['churchill-downs'],
    location: 'Louisville, KY',
    roles: [
      {
        title: 'Business Intelligence Quality Analyst',
        start: 'Oct 2024',
        highlights: [
          {
            text: 'Own the release process across development, UAT and production for an enterprise Snowflake warehouse with 3,800+ dbt models, coordinating 95 production deployments in 2026 with CI and dbt Cloud deployment jobs.',
            featured: true,
            short: 'Coordinated 95 production deployments in 2026 across 3,800+ dbt models.',
            nodes: ['dbt', 'snowflake', 'ci-cd', 'data-warehousing', 'analytics-engineering'],
          },
          {
            text: 'Established BI data observability from the initial Metaplane rollout through the migration to Datadog, alerting on late or incomplete data in Snowflake and dbt while cutting metadata syncs from hourly to daily to lower Snowflake costs.',
            short: 'Set up Snowflake and dbt alerting, from Metaplane through to Datadog',
            nodes: [
              'datadog',
              'data-observability',
              'data-quality',
              'snowflake',
              'dbt',
              'data-migration',
            ],
          },
          {
            text: 'Led QA validation for moving a daily slot machine feed used in executive reporting and revenue audits from SFTP, SSIS and SQL Server to S3 and Snowflake, running both pipelines in parallel to within 1% variance before cutover.',
            featured: true,
            short:
              'Verified that the new slot machine feed matched the old one within 1% before switching to Snowflake.',
            nodes: ['aws', 'snowflake', 'data-quality', 'sql', 'data-migration'],
          },
          {
            text: 'Diagnosed double-counted hotel occupancy after a system cutover by tracing the metric from MicroStrategy through the warehouse to overlapping legacy and new-system bookings, giving engineering a reproducible case for the fix.',
            short: 'Traced double-counted hotel occupancy to overlapping bookings',
            nodes: [
              'microstrategy',
              'data-quality',
              'data-warehousing',
              'sql',
              'root-cause-analysis',
            ],
          },
          {
            text: 'Partner with business stakeholders to refine data requirements and deliver automated MicroStrategy reporting, analyzing historical data in SQL to recommend revised reporting criteria the business adopted.',
            short: 'Recommended MicroStrategy reporting criteria the business adopted',
            nodes: ['microstrategy', 'sql', 'data-visualization', 'business-intelligence'],
          },
          {
            text: 'Used Python to extract custom T-SQL from 120 MicroStrategy reports and OLAP cubes and converted it to Snowflake SQL during a warehouse migration, preserving property-level marketing reporting.',
            featured: true,
            short:
              'Used Python to migrate SQL from 120 MicroStrategy reports and cubes to Snowflake.',
            nodes: [
              'python',
              'microstrategy',
              'snowflake',
              'sql',
              'data-migration',
              'business-intelligence',
            ],
          },
          {
            text: 'Restored production reporting for two properties after a vendor feed misstated historical wagers and machine counts, reconciling replacement files against independent sources, backfilling the affected dates and delivering validated, corrected reports to revenue auditors.',
            short:
              'Restored reporting after a vendor feed misstated wagers, reconciling and backfilling',
            nodes: ['data-quality', 'root-cause-analysis'],
          },
        ],
      },
    ],
  },
  {
    company: 'Yum! Brands',
    graphIds: ['yum-brands'],
    location: 'Louisville, KY',
    roles: [
      {
        title: 'Business Intelligence Analyst',
        start: 'Feb 2024',
        end: 'Oct 2024',
        highlights: [
          {
            text: 'Refactored the Cloud FinOps reporting pipeline to an Azure-native design using Cost Management exports, Azure Data Factory, SQL Server and Power BI, standardizing cloud cost ingestion and reducing maintenance.',
            featured: true,
            short: 'Rebuilt cloud cost reporting with Azure Data Factory and Power BI.',
            nodes: [
              'cloud-finops',
              'azure-data-factory',
              'sql-server',
              'power-bi',
              'data-migration',
              'business-intelligence',
            ],
          },
          {
            text: 'Led the migration of BI reporting from Domo to Power BI, introducing Git, Azure DevOps CI/CD pipelines and documentation standards for BI assets.',
            featured: true,
            short:
              'Led the move from Domo to Power BI and introduced Git and CI/CD for BI reports.',
            nodes: [
              'domo',
              'power-bi',
              'azure-devops',
              'ci-cd',
              'data-visualization',
              'data-migration',
              'business-intelligence',
            ],
          },
          {
            text: 'Joined Azure cost data to ServiceNow ownership records, so cloud spend could be analyzed by business unit, application and environment.',
            short: 'Joined cloud costs to ServiceNow ownership records',
            nodes: ['cloud-finops'],
          },
        ],
      },
      {
        title: 'Data Steward',
        start: 'Jan 2022',
        end: 'Feb 2024',
        highlights: [
          {
            text: 'Built an end-to-end Azure cloud cost reporting pipeline covering $1M+ in annual spend across global markets: Python batch ingestion on Azure DevOps pipelines, SQL Server for storage, and Domo for reporting.',
            featured: true,
            short: 'Built a pipeline to track $1M+ in annual cloud spending across global markets.',
            nodes: ['cloud-finops', 'python', 'azure-devops', 'sql-server', 'domo'],
          },
          {
            text: 'Developed SQL Server stored procedures and layered staging and curated tables for Azure consumption, reservation and billing data.',
            short: 'Wrote SQL Server stored procedures and layered staging tables',
            nodes: ['sql-server', 'sql'],
          },
        ],
      },
    ],
  },
  {
    company: 'KFC US',
    graphIds: ['kfc'],
    location: 'Louisville, KY',
    roles: [
      {
        title: 'Site Reliability Engineer',
        start: 'Jan 2020',
        end: 'Dec 2021',
        highlights: [
          {
            text: 'Built a network operations center scorecard tracking help desk ticket response and resolution times, giving leadership the trend data they used to improve both.',
            featured: true,
            short: 'Built a scorecard to track help desk response and resolution times.',
            nodes: ['data-visualization', 'business-intelligence'],
          },
          {
            text: 'Developed a multi-source Power BI dashboard using SQL and Power Automate to track an infrastructure upgrade across 3,800+ restaurants.',
            featured: true,
            short: 'Tracked an infrastructure upgrade across 3,800+ restaurants in Power BI.',
            nodes: [
              'power-bi',
              'sql',
              'power-automate',
              'data-visualization',
              'business-intelligence',
            ],
          },
        ],
      },
      { title: 'Intern', start: 'Mar 2019', end: 'Jan 2020', highlights: [] },
    ],
  },
]

export const education = {
  school: 'University of Louisville',
  degree: 'B.S.B.A., Computer Information Systems; Business Process Management',
  end: 'Dec 2019',
}

export const certifications = [
  'Microsoft Data Analyst Associate (2020)',
  'Scientific Computing with Python (freeCodeCamp)',
  'Data Engineering Zoomcamp (DataTalks.Club)',
]

export default experience
