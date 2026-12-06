import { formatDate } from 'pliny/utils/formatDate'
import Link from '@/components/Link'
import siteMetadata from '@/data/siteMetadata'

type Post = { slug: string; title: string; date: string; summary?: string }

// Multi-part series collapse into one row, so a run of course notes doesn't crowd out
// everything else. Match on the slug prefix.
const SERIES = [{ prefix: 'de-zc-w', title: 'Data Engineering Zoomcamp notes' }]

const monthYear = (date: string) =>
  new Date(date).toLocaleDateString(siteMetadata.locale, { month: 'short', year: 'numeric' })

const rowClass = 'flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-6'
const dateClass = 'w-40 shrink-0 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400'
const titleClass =
  'font-medium text-gray-900 hover:text-primary-500 dark:text-gray-100 dark:hover:text-primary-400'

// A short list of published posts. The blog itself still lives at /blog.
export default function Writing({ posts, max = 6 }: { posts: Post[]; max?: number }) {
  if (posts.length === 0)
    return <p className="text-gray-500 dark:text-gray-400">Nothing published yet.</p>

  // Newest first; a series takes the place of its newest part.
  type Row = { post: Post } | { series: string; parts: Post[] }
  const rows: Row[] = []
  for (const post of posts) {
    const series = SERIES.find((s) => post.slug.startsWith(s.prefix))
    if (!series) {
      rows.push({ post })
      continue
    }
    const existing = rows.find((r) => 'series' in r && r.series === series.title)
    if (existing && 'parts' in existing) existing.parts.push(post)
    else rows.push({ series: series.title, parts: [post] })
  }

  return (
    <div>
      <ul className="divide-y divide-gray-200 dark:divide-gray-800">
        {rows.slice(0, max).map((row) => {
          if ('post' in row) {
            const { post } = row
            return (
              <li key={post.slug} className={rowClass}>
                <time dateTime={post.date} className={dateClass}>
                  {formatDate(post.date, siteMetadata.locale)}
                </time>
                <Link href={`/blog/${post.slug}`} className={titleClass}>
                  {post.title}
                </Link>
              </li>
            )
          }
          const parts = [...row.parts].reverse() // oldest first, as a series reads
          const first = monthYear(parts[0].date)
          const last = monthYear(parts[parts.length - 1].date)
          return (
            <li key={row.series} className={rowClass}>
              <span className={dateClass}>{first === last ? first : `${first} – ${last}`}</span>
              <details className="group flex-1">
                <summary className="cursor-pointer list-none font-medium text-gray-900 hover:text-primary-500 dark:text-gray-100 dark:hover:text-primary-400 [&::-webkit-details-marker]:hidden">
                  {row.series}{' '}
                  <span className="font-normal text-gray-500 dark:text-gray-400">
                    · {parts.length}-part series
                  </span>
                  <span
                    aria-hidden
                    className="ml-1 inline-block text-gray-400 transition-transform group-open:rotate-90"
                  >
                    ›
                  </span>
                </summary>
                <ol className="mt-2 space-y-1 border-l border-gray-200 pl-4 text-sm dark:border-gray-800">
                  {parts.map((p) => (
                    <li key={p.slug}>
                      <Link
                        href={`/blog/${p.slug}`}
                        className="text-gray-700 hover:text-primary-500 dark:text-gray-300 dark:hover:text-primary-400"
                      >
                        {p.title.replace(/^Data Engineering Zoomcamp, /, '')}
                      </Link>
                    </li>
                  ))}
                </ol>
              </details>
            </li>
          )
        })}
      </ul>
      <Link
        href="/blog"
        className="mt-4 inline-block text-sm font-medium text-primary-500 hover:underline dark:text-primary-400"
      >
        All posts →
      </Link>
    </div>
  )
}
