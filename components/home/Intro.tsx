import type { Authors } from 'contentlayer/generated'
import Image from '@/components/Image'
import Link from '@/components/Link'
import { INTRO_NAME_ID } from '@/components/HeaderWordmark'
import SocialIcon from '@/components/social-icons'

type Props = { author: Authors }

// First thing a visitor sees: who this is, in one glance, with ways to get in touch.
// The graph section lays it out: above the map on small screens, over its corner on wide ones.
export default function Intro({ author }: Props) {
  const { name, avatar, occupation, company, email, github, linkedin } = author
  return (
    <div className="flex flex-col gap-6 pb-8 pt-8 sm:flex-row sm:items-center sm:gap-8 xl:items-start xl:p-0">
      {avatar && (
        <Image
          src={avatar}
          alt={`Portrait of ${name}`}
          width={128}
          height={128}
          priority
          className="h-24 w-24 shrink-0 rounded-full object-cover sm:h-32 sm:w-32 xl:h-24 xl:w-24"
        />
      )}
      <div className="space-y-3">
        <h1
          id={INTRO_NAME_ID}
          className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100 sm:text-5xl xl:text-4xl"
        >
          {name}
        </h1>
        {occupation && (
          <p className="text-lg font-medium text-gray-700 dark:text-gray-300">
            {occupation}
            {company && ` at ${company}`}
          </p>
        )}
        <p className="max-w-2xl text-gray-600 dark:text-gray-400">
          I work in analytics engineering and data quality: I own the CI/CD releases and data
          observability for a 3,800+ model dbt and Snowflake warehouse. This map shows how that
          connects to everything else I'm into: take a tour, or click anything.
        </p>
        <div className="flex items-center space-x-4 pt-1">
          <SocialIcon kind="mail" href={email ? `mailto:${email}` : undefined} size={6} />
          <SocialIcon kind="github" href={github} size={6} />
          <SocialIcon kind="linkedin" href={linkedin} size={6} />
          <Link
            href="/#experience"
            className="rounded-md border border-gray-300 bg-white/80 px-3 py-1 text-sm font-medium text-gray-800 hover:border-primary-500 hover:text-primary-600 dark:border-gray-600 dark:bg-gray-950/70 dark:text-gray-100 dark:hover:text-primary-400"
          >
            Experience ↓
          </Link>
        </div>
      </div>
    </div>
  )
}
