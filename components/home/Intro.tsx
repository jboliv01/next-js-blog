import type { Authors } from 'contentlayer/generated'
import Image from '@/components/Image'
import SocialIcon from '@/components/social-icons'

type Props = { author: Authors }

// First thing a visitor sees: who this is, in one glance, with ways to get in touch.
export default function Intro({ author }: Props) {
  const { name, avatar, occupation, company, email, github, linkedin } = author
  return (
    <div className="flex flex-col gap-6 pb-12 pt-8 sm:flex-row sm:items-center sm:gap-8">
      {avatar && (
        <Image
          src={avatar}
          alt={`Portrait of ${name}`}
          width={128}
          height={128}
          priority
          className="h-24 w-24 shrink-0 rounded-full object-cover sm:h-32 sm:w-32"
        />
      )}
      <div className="space-y-3">
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100 sm:text-5xl">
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
          observability for a 3,800+ model dbt and Snowflake warehouse. Below is a map of how that
          connects to everything else I'm into.
        </p>
        <div className="flex space-x-4 pt-1">
          <SocialIcon kind="mail" href={email ? `mailto:${email}` : undefined} size={6} />
          <SocialIcon kind="github" href={github} size={6} />
          <SocialIcon kind="linkedin" href={linkedin} size={6} />
        </div>
      </div>
    </div>
  )
}
