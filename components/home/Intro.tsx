import type { Authors } from 'contentlayer/generated'
import Image from '@/components/Image'
import Link from '@/components/Link'
import { INTRO_NAME_ID } from '@/components/HeaderWordmark'
import SocialIcon from '@/components/social-icons'

export default function Intro({ author }: { author: Authors }) {
  const { name, avatar, email, github, linkedin } = author
  return (
    <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-4 py-6 sm:gap-x-7 sm:py-9 xl:py-0">
      {avatar && (
        <Image
          src={avatar}
          alt={`Portrait of ${name}`}
          width={144}
          height={144}
          priority
          className="h-16 w-16 rounded-full object-cover min-[370px]:h-20 min-[370px]:w-20 sm:row-span-3 sm:h-28 sm:w-28 sm:self-start"
        />
      )}
      <div>
        <h1
          id={INTRO_NAME_ID}
          className="text-[clamp(1.625rem,9vw,2.25rem)] font-bold leading-none tracking-tight text-gray-900 dark:text-gray-100 sm:text-5xl"
        >
          {name}
        </h1>
        <p className="text-balance mt-1 text-base font-medium text-gray-700 dark:text-gray-300 sm:text-lg">
          Analytics engineering &amp; data quality
        </p>
      </div>
      <p className="col-span-full max-w-xl leading-relaxed text-gray-700 dark:text-gray-300 sm:col-start-2">
        I manage releases for 3,800+ dbt models at Churchill Downs, and I’m the first stop when the
        business has questions about the numbers. When something doesn’t add up, I trace it through
        our warehouse and pipelines to explain what changed and why it matters.
      </p>
      <div className="col-span-full flex items-center gap-5 sm:col-start-2">
        <Link
          href="/#experience"
          className="rounded-md bg-primary-500 px-4 py-2.5 text-sm font-medium text-on-primary transition-colors hover:bg-primary-600"
        >
          Explore my work ↓
        </Link>
        <SocialIcon kind="github" href={github} size={6} />
        <SocialIcon kind="linkedin" href={linkedin} size={6} />
        <SocialIcon kind="mail" href={email ? `mailto:${email}` : undefined} size={6} />
      </div>
    </div>
  )
}
