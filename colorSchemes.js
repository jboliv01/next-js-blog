// Color schemes for the whole site. Change ACTIVE to switch; tailwind.config.js reads it.
//
// A scheme sets:
//   gray    - the neutral family behind everything (backgrounds, borders, text)
//   primary - the accent for links and buttons. 500 is the link and button color and must
//             reach 4.5:1 against the page (button text, links); 400 is the link color in
//             dark mode. `primaryDark` (optional) replaces the whole ramp in dark mode.
//   graph   - the knowledge graph's three colors (work, craft, life), per mode. Each trio
//             was checked for colorblind separation and contrast against the scheme's
//             gray-50 (light) and gray-900 (dark), which are the graph's backgrounds.
//             An optional `<domain>Ring` outlines that domain's nodes (for hollow nodes).
// and optionally:
//   white, black - what `bg-white` / `text-black` and friends mean (default pure white/black)
//   onPrimary    - text on a primary-colored button, per mode (default white)
const colors = require('tailwindcss/colors')

/** @type {'teal' | 'earth' | 'gold' | 'violet' | 'duo'} */
const ACTIVE = 'duo'

// ---- "duo": two colors only -------------------------------------------------------------
// Deep teal and buttercream (11.3:1 against each other). Light mode is teal on buttercream,
// dark mode is buttercream on teal, and every in-between tone is a mix of the two.
const TEAL = '#02343f'
const CREAM = '#f0edcc'
const mix = (from, to, t) => {
  const ch = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [a, b] = [ch(from), ch(to)]
  return (
    '#' +
    a
      .map((v, i) =>
        Math.round(v + (b[i] - v) * t)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  )
}
// How far each gray sits from buttercream toward teal. 500 and darker reach 4.5:1 on the
// light backgrounds; 400 and lighter reach 4.5:1 on the dark ones.
const DUO_STOPS = {
  50: 0.035,
  100: 0.08,
  200: 0.16,
  300: 0.27,
  400: 0.38,
  500: 0.72,
  600: 0.8,
  700: 0.87,
  800: 0.92,
  900: 0.96,
  950: 1,
}
const duoGray = Object.fromEntries(
  Object.entries(DUO_STOPS).map(([stop, t]) => [stop, mix(CREAM, TEAL, t)])
)

const schemes = {
  // The original: teal accent on cool blue-grays.
  teal: {
    gray: colors.gray,
    primary: colors.teal,
    graph: {
      light: { work: '#257de0', craft: '#00b894', life: '#f47230' },
      dark: { work: '#338ced', craft: '#00a888', life: '#e76624' },
    },
  },
  // Warm grays with a terracotta accent.
  earth: {
    gray: colors.stone,
    primary: {
      50: '#fdf4ef',
      100: '#fbe5d9',
      200: '#f6c8b1',
      300: '#f0a581',
      400: '#e88356',
      500: '#c2512a',
      600: '#a5431f',
      700: '#86361b',
      800: '#6c2d19',
      900: '#5a2718',
      950: '#30120a',
    },
    graph: {
      light: { work: '#4a6fcf', craft: '#0f9482', life: '#c75a2e' },
      dark: { work: '#6f8fe0', craft: '#2fa596', life: '#e07a4d' },
    },
  },
  // Navy-tinted grays with a gold accent.
  gold: {
    gray: colors.slate,
    primary: {
      50: '#fefbea',
      100: '#fdf3c4',
      200: '#fbe58a',
      300: '#f5cf58',
      400: '#e5b13a',
      500: '#a16207',
      600: '#854d0e',
      700: '#713f12',
      800: '#5c330f',
      900: '#422006',
      950: '#2a1503',
    },
    graph: {
      light: { work: '#2f6fdb', craft: '#0f9b88', life: '#b97a0a' },
      dark: { work: '#5b93f5', craft: '#2fb5a0', life: '#c98f1e' },
    },
  },
  // Neutral near-blacks with a violet accent.
  violet: {
    gray: colors.zinc,
    primary: {
      50: '#f5f3ff',
      100: '#ede9fe',
      200: '#ddd6fe',
      300: '#c4b5fd',
      400: '#a78bfa',
      500: '#7c3aed',
      600: '#6d28d9',
      700: '#5b21b6',
      800: '#4c1d95',
      900: '#3b1a78',
      950: '#2e1065',
    },
    graph: {
      light: { work: '#6d5ae6', craft: '#0e97b0', life: '#d9456f' },
      dark: { work: '#8b7cf6', craft: '#1fa8be', life: '#f0668a' },
    },
  },
}

// With no third hue, the accent is the foreground color itself: teal in light mode,
// buttercream in dark. The graph tells its three domains apart by fill, not hue: solid,
// mid-tone, and hollow (the canvas color with an outline).
schemes.duo = {
  gray: duoGray,
  white: CREAM,
  black: TEAL,
  primary: { ...duoGray, 400: duoGray[700], 500: TEAL, 600: duoGray[800], 700: TEAL },
  primaryDark: {
    50: duoGray[900],
    100: duoGray[800],
    200: duoGray[700],
    300: duoGray[200],
    400: CREAM,
    500: CREAM,
    600: duoGray[100],
    700: duoGray[200],
    800: duoGray[300],
    900: duoGray[300],
    950: duoGray[300],
  },
  onPrimary: { light: CREAM, dark: TEAL },
  graph: {
    light: { work: TEAL, craft: mix(CREAM, TEAL, 0.6), life: duoGray[50], lifeRing: TEAL },
    dark: { work: CREAM, craft: mix(CREAM, TEAL, 0.42), life: duoGray[900], lifeRing: CREAM },
  },
}

module.exports = { ACTIVE, schemes, scheme: schemes[ACTIVE] }
