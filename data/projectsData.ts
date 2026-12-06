const projectsData = [
  {
    title: 'End-to-End Data Engineering with dbt and Looker Studio',
    description: `Analytics engineering on NYC taxi trip data (2019–2020 green and yellow, plus FHV). Raw files are ingested into Google Cloud Storage and BigQuery with Mage pipelines that use dynamic blocks to stay within memory limits. dbt staging and core models, with tests, join the trips into a single fact table, deployed through dbt Cloud jobs with CI, and visualized in a Looker Studio dashboard.`,
    imgSrcs: [
      '/static/images/de-zc/w4/dashboard.png',
      '/static/images/de-zc/w4/dbt-dag.png',
      '/static/images/de-zc/w4/dbt-staging-dag.png',
    ],
    href: '/blog/de-zc-w4',
    graphId: 'nyc-taxi-analytics',
  },
  {
    title: 'End-to-End Data Engineering with Dagster, AWS S3, Apache Spark and dbt',
    description: `A batch pipeline over the ~8GB Yelp academic dataset. Dagster orchestrates the full flow: it pulls the data from Kaggle into AWS S3, spins up an EMR cluster to partition the 5GB reviews file with PySpark, loads the results into MotherDuck with DuckDB, and runs dbt staging and mart models. A Streamlit dashboard shows review trends by category and over time.`,
    imgSrcs: [
      '/static/images/de-zc-capstone-dag.png',
      '/static/images/de-zc/w5/spark-job-complete.png',
      '/static/images/de-zc/w4/dashboard_yelp.png',
    ],
    href: 'https://github.com/jboliv01/yelp_end_to_end_batch_pipeline?tab=readme-ov-file#yelp-data-insights-dashboard',
    graphId: 'yelp-pipeline',
  },
]

export default projectsData
