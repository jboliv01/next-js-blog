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
    description: `Analytics engineering on NYC taxi trip data (2019–2020 green and yellow, plus FHV). Raw files are ingested into Google Cloud Storage and BigQuery with Mage pipelines that use dynamic blocks to stay within memory limits. dbt staging and core models, with tests, join the trips into a single fact table, deployed through dbt Cloud jobs with CI, and visualized in a Looker Studio dashboard.`,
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
      { label: 'Pipeline code', href: 'https://github.com/jboliv01/MagePipelines' },
    ],
    graphId: 'nyc-taxi-analytics',
  },
  {
    title: 'Yelp Review Trends Pipeline',
    description: `A batch pipeline over the ~8GB Yelp academic dataset. Dagster orchestrates the full flow: it pulls the data from Kaggle into AWS S3, spins up an EMR cluster to partition the 5GB reviews file with PySpark, loads the results into MotherDuck with DuckDB, and runs dbt staging and mart models. A Streamlit dashboard shows review trends by category and over time.`,
    imgSrcs: [
      '/static/images/de-zc-capstone-dag.png',
      '/static/images/de-zc/w5/spark-job-complete.png',
      '/static/images/de-zc/w4/dashboard_yelp.png',
    ],
    links: [
      { label: 'GitHub', href: 'https://github.com/jboliv01/yelp_end_to_end_batch_pipeline' },
    ],
    graphId: 'yelp-pipeline',
  },
]

export default projectsData
