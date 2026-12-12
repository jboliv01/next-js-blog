// @ts-check
const { fontFamily } = require('tailwindcss/defaultTheme')
const plugin = require('tailwindcss/plugin')
const { scheme } = require('./colorSchemes')

// The accent is defined through CSS variables so a scheme can flip it between light and
// dark mode (see the plugin at the bottom, which sets the variables).
const STOPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
// For plain CSS values (the typography plugin does not resolve <alpha-value>).
const primaryVar = (stop) => `rgb(var(--primary-${stop}))`
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ')

/** @type {import("tailwindcss/types").Config } */
module.exports = {
  content: [
    './node_modules/pliny/**/*.js',
    './app/**/*.{js,ts,jsx,tsx}',
    './pages/**/*.{js,ts,tsx}',
    './components/**/*.{js,ts,tsx}',
    './layouts/**/*.{js,ts,tsx}',
    './data/**/*.mdx',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      lineHeight: {
        11: '2.75rem',
        12: '3rem',
        13: '3.25rem',
        14: '3.5rem',
      },
      fontFamily: {
        sans: ['var(--font-space-grotesk)', ...fontFamily.sans],
      },
      // Grays and accent come from the active color scheme (colorSchemes.js).
      colors: {
        primary: Object.fromEntries(
          STOPS.map((s) => [s, `rgb(var(--primary-${s}) / <alpha-value>)`])
        ),
        // Text on a primary-colored button.
        'on-primary': 'rgb(var(--on-primary) / <alpha-value>)',
        gray: scheme.gray,
        white: scheme.white ?? '#ffffff',
        black: scheme.black ?? '#000000',
      },
      typography: ({ theme }) => ({
        DEFAULT: {
          css: {
            // Prose text follows the scheme's grays (the plugin defaults to Tailwind's own).
            '--tw-prose-body': theme('colors.gray.700'),
            '--tw-prose-headings': theme('colors.gray.900'),
            '--tw-prose-lead': theme('colors.gray.600'),
            '--tw-prose-bold': theme('colors.gray.900'),
            '--tw-prose-counters': theme('colors.gray.500'),
            '--tw-prose-bullets': theme('colors.gray.300'),
            '--tw-prose-hr': theme('colors.gray.200'),
            '--tw-prose-quotes': theme('colors.gray.900'),
            '--tw-prose-quote-borders': theme('colors.gray.200'),
            '--tw-prose-captions': theme('colors.gray.500'),
            '--tw-prose-th-borders': theme('colors.gray.300'),
            '--tw-prose-td-borders': theme('colors.gray.200'),
            '--tw-prose-invert-body': theme('colors.gray.300'),
            '--tw-prose-invert-headings': theme('colors.gray.100'),
            '--tw-prose-invert-lead': theme('colors.gray.400'),
            '--tw-prose-invert-bold': theme('colors.gray.100'),
            '--tw-prose-invert-counters': theme('colors.gray.400'),
            '--tw-prose-invert-bullets': theme('colors.gray.600'),
            '--tw-prose-invert-hr': theme('colors.gray.700'),
            '--tw-prose-invert-quotes': theme('colors.gray.100'),
            '--tw-prose-invert-quote-borders': theme('colors.gray.700'),
            '--tw-prose-invert-captions': theme('colors.gray.400'),
            '--tw-prose-invert-th-borders': theme('colors.gray.600'),
            '--tw-prose-invert-td-borders': theme('colors.gray.700'),
            a: {
              color: primaryVar(500),
              '&:hover': {
                color: primaryVar(600),
              },
              code: { color: primaryVar(400) },
            },
            'h1,h2': {
              fontWeight: '700',
              letterSpacing: theme('letterSpacing.tight'),
            },
            h3: {
              fontWeight: '600',
            },
            code: {
              color: theme('colors.indigo.500'),
            },
            blockquote: {
              quotes: 'none',
              '&::before': { content: 'none' },
              '&::after': { content: 'none' },
              fontStyle: 'normal',
            },
          },
        },
        invert: {
          css: {
            a: {
              color: primaryVar(500),
              '&:hover': {
                color: primaryVar(400),
              },
              code: { color: primaryVar(400) },
            },
            'h1,h2,h3,h4,h5,h6': {
              color: theme('colors.gray.100'),
            },
          },
        },
      }),
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
    // The scheme's per-mode colors as CSS variables: the accent ramp, button text, and the
    // knowledge graph's colors (see components/graph/types.ts). The halo behind node labels
    // matches the page background beneath the transparent graph.
    plugin(({ addBase, theme }) => {
      const vars = (mode, ramp, halo) => {
        const g = scheme.graph[mode]
        const out = {
          '--on-primary': channels(scheme.onPrimary?.[mode] ?? '#ffffff'),
          '--kg-work': g.work,
          '--kg-craft': g.craft,
          '--kg-life': g.life,
          '--kg-halo': halo,
        }
        for (const s of STOPS) out[`--primary-${s}`] = channels(ramp[s])
        for (const d of ['work', 'craft', 'life']) {
          if (g[`${d}Ring`]) out[`--kg-${d}-ring`] = g[`${d}Ring`]
        }
        return out
      }
      addBase({
        ':root': vars('light', scheme.primary, theme('colors.white')),
        '.dark': vars('dark', scheme.primaryDark ?? scheme.primary, theme('colors.gray.950')),
      })
    }),
  ],
}
