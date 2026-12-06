import siteMetadata from '@/data/siteMetadata'
import SocialIcon from '@/components/social-icons'

export default function Footer() {
  return (
    <footer className="mt-24 flex flex-col items-center border-t border-gray-200 pb-10 pt-8 dark:border-gray-800">
      <div className="mb-3 flex space-x-4">
        <SocialIcon kind="mail" href={`mailto:${siteMetadata.email}`} size={6} />
        <SocialIcon kind="github" href={siteMetadata.github} size={6} />
        <SocialIcon kind="linkedin" href={siteMetadata.linkedin} size={6} />
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        © {new Date().getFullYear()} {siteMetadata.author}
      </p>
    </footer>
  )
}
