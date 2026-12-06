import { formatDate } from 'pliny/utils/formatDate'
import Link from '@/components/Link'
import siteMetadata from '@/data/siteMetadata'

type Post = { slug: string; title: string; date: string; summary?: string }

// A short list of published posts. The blog itself still lives at /blog.
export default function Writing({ posts, max = 6 }: { posts: Post[]; max?: number }) {
  if (posts.length === 0) return <p className="text-gray-500">Nothing published yet.</p>
  return (
    <div>
      <ul className="divide-y divide-gray-200 dark:divide-gray-800">
        {posts.slice(0, max).map((post) => (
          <li
            key={post.slug}
            className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-6"
          >
            <time
              dateTime={post.date}
              className="w-40 shrink-0 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400"
            >
              {formatDate(post.date, siteMetadata.locale)}
            </time>
            <Link
              href={`/blog/${post.slug}`}
              className="font-medium text-gray-900 hover:text-primary-500 dark:text-gray-100 dark:hover:text-primary-400"
            >
              {post.title}
            </Link>
          </li>
        ))}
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
