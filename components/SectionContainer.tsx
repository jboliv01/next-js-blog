import { ReactNode } from 'react'

interface Props {
  children: ReactNode
  fullWidth?: boolean
}

export default function SectionContainer({ children, fullWidth = false }: Props) {
  return (
    <section
      className={`mx-auto ${
        fullWidth
          ? 'max-w-full px-4'
          : 'max-w-3xl px-4 sm:px-6 xl:max-w-5xl xl:px-0'
      }`}
    >
      {children}
    </section>
  )
}