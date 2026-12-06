// Work history for the landing page's Experience section, newest first. Taken from the résumé.
//
// `graphIds` link a company to its node in data/graph/nodes.yml: the section shows a
// "Show in graph" link and lists the tools that node `uses` in edges.yml, so tools are
// maintained in one place (the graph).

export type Role = {
  title: string
  start: string // e.g. 'Oct 2024'
  end?: string // omit for a current role
  highlights: string[]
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
          'Own the release process across development, UAT and production for an enterprise Snowflake warehouse with 3,800+ dbt models, coordinating 95 production deployments in 2026 with CI and dbt Cloud deployment jobs.',
          'Established BI data observability from the initial Metaplane rollout through the migration to Datadog, alerting on late or incomplete data in Snowflake and dbt while cutting metadata syncs from hourly to daily to lower Snowflake costs.',
          'Led QA validation for moving a daily slot machine feed used in executive reporting and revenue audits from SFTP, SSIS and SQL Server to S3 and Snowflake, running both pipelines in parallel to within 1% variance before cutover.',
          'Diagnosed double-counted hotel occupancy after a system cutover by tracing the metric from MicroStrategy through the warehouse to overlapping legacy and new-system bookings, giving engineering a reproducible case for the fix.',
          'Used Python to extract custom T-SQL from 120 MicroStrategy reports and OLAP cubes and converted it to Snowflake SQL during a warehouse migration, preserving property-level marketing reporting.',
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
          'Refactored the Cloud FinOps reporting pipeline to an Azure-native design using Cost Management exports, Azure Data Factory, SQL Server and Power BI, standardizing cloud cost ingestion and reducing maintenance.',
          'Led the migration of BI reporting from Domo to Power BI, introducing Git, Azure DevOps CI/CD pipelines and documentation standards for BI assets.',
          'Joined Azure cost data to ServiceNow ownership records, so cloud spend could be analyzed by business unit, application and environment.',
        ],
      },
      {
        title: 'Data Steward',
        start: 'Jan 2022',
        end: 'Feb 2024',
        highlights: [
          'Built an end-to-end Azure cloud cost reporting pipeline covering $1M+ in annual spend across global markets: Python batch ingestion on Azure DevOps pipelines, SQL Server for storage, and Domo for reporting.',
          'Developed SQL Server stored procedures and layered staging and curated tables for Azure consumption, reservation and billing data.',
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
          'Built a network operations center scorecard tracking help desk ticket response and resolution times, giving leadership the trend data they used to improve both.',
          'Developed a multi-source Power BI dashboard using SQL and Power Automate to track an infrastructure upgrade across 3,800+ restaurants.',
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
