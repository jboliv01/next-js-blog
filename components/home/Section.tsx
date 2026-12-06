import type { ReactNode } from 'react'

type Props = {
  id: string
  title: string
  lead?: ReactNode
  children: ReactNode
}

// One landing-page section: the anchor target for the header links (scroll-margin-top in
// css/tailwind.css keeps the heading clear of the sticky header).
export default function Section({ id, title, lead, children }: Props) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="border-t border-gray-200 py-14 dark:border-gray-800"
    >
      <h2
        id={`${id}-title`}
        className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100 sm:text-3xl"
      >
        {title}
      </h2>
      {lead && <p className="mt-2 max-w-2xl text-gray-500 dark:text-gray-400">{lead}</p>}
      <div className="mt-8">{children}</div>
    </section>
  )
}
