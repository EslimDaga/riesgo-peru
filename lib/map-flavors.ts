import { DARK, LIGHT, type Flavor } from '@protomaps/basemaps'
import type { Theme } from './theme'

const recolor = (flavor: Flavor, pattern: RegExp, color: string): Partial<Flavor> =>
  Object.fromEntries(
    Object.keys(flavor)
      .filter((key) => pattern.test(key))
      .map((key) => [key, color]),
  )

const SAND: Flavor = {
  ...LIGHT,
  ...recolor(LIGHT, /casing/, '#DDD6C8'),
  ...recolor(LIGHT, /(other|minor|link|major|service|minor_a|minor_b)$/, '#FFFDF8'),
  ...recolor(LIGHT, /highway$/, '#FFF4D6'),
  ...recolor(LIGHT, /(hospital|industrial|school|aerodrome|runway|zoo|military)$/, '#EEE9DF'),
  ...recolor(LIGHT, /(park|wood|scrub)_[ab]$/, '#DCE9CC'),
  ...recolor(LIGHT, /halo$/, '#FFFDF8'),
  background: '#F4F1EA',
  earth: '#F4F1EA',
  water: '#B4DAE8',
  sand: '#F7F0DF',
  beach: '#F7F0DF',
  buildings: '#E4DED1',
  boundaries: '#8A8171',
  ocean_label: '#2F6C80',
  subplace_label: '#39433F',
  city_label: '#1B2322',
  state_label: '#6B6455',
  country_label: '#6B6455',
  roads_label_minor: '#39433F',
  roads_label_major: '#39433F',
  landcover: {
    barren: '#F5F0E6',
    farmland: '#EDEDDC',
    forest: '#DCE8CC',
    glacier: '#F7F5EF',
    grassland: '#E8EBD6',
    scrub: '#ECEADA',
    urban_area: '#EEE9DF',
  },
}

const NIGHT: Flavor = {
  ...DARK,
  ...recolor(DARK, /casing/, '#14171A'),
  ...recolor(DARK, /(other|minor|link|service|minor_a|minor_b)$/, '#353C42'),
  ...recolor(DARK, /major$/, '#444D54'),
  ...recolor(DARK, /highway$/, '#4D5459'),
  ...recolor(DARK, /(hospital|industrial|school|aerodrome|runway|zoo|military)$/, '#22272B'),
  ...recolor(DARK, /(park|wood|scrub)_[ab]$/, '#1E2A26'),
  ...recolor(DARK, /halo$/, '#14171A'),
  background: '#1B1F22',
  earth: '#1B1F22',
  water: '#173747',
  sand: '#23231F',
  beach: '#23231F',
  buildings: '#262C30',
  boundaries: '#7C858A',
  ocean_label: '#7FB4C8',
  subplace_label: '#ABB0B3',
  city_label: '#F2F1EE',
  state_label: '#8F979B',
  country_label: '#8F979B',
  roads_label_minor: '#ABB0B3',
  roads_label_major: '#ABB0B3',
  landcover: {
    barren: '#1F2221',
    farmland: '#1D2723',
    forest: '#1A2823',
    glacier: '#2B3135',
    grassland: '#1D2622',
    scrub: '#1E2522',
    urban_area: '#22272B',
  },
}

export const FLAVORS: Record<Theme, Flavor> = { light: SAND, dark: NIGHT }
