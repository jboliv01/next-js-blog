import headerNavLinks from '@/data/headerNavLinks'
import HeaderWordmark from './HeaderWordmark'
import Link from './Link'
import MobileNav from './MobileNav'
import ThemeSwitch from './ThemeSwitch'

// Sticky so the section links stay reachable on the long landing page. No backdrop blur:
// backdrop-filter would make the header the containing block for MobileNav's fixed overlay.
const Header = () => {
  return (
    <header className="sticky top-0 z-30 -mx-4 flex items-center justify-between bg-white px-4 py-5 dark:bg-gray-950 sm:-mx-6 sm:px-6 xl:-mx-0 xl:px-0">
      <HeaderWordmark />
      <div className="flex items-center space-x-4 leading-5 sm:space-x-6">
        {headerNavLinks.map((link) => (
          <Link
            key={link.title}
            href={link.href}
            className="hidden font-medium text-gray-700 hover:text-primary-500 dark:text-gray-300 dark:hover:text-primary-400 sm:block"
          >
            {link.title}
          </Link>
        ))}
        <ThemeSwitch />
        <MobileNav />
      </div>
    </header>
  )
}

export default Header
