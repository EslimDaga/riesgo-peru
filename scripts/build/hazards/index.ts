import { coldSource } from './cold.ts'
import { earthquakeSource } from './earthquake.ts'
import { faultSource } from './fault.ts'
import { floodSource } from './flood.ts'
import { landslideSource } from './landslide.ts'
import { rainSource } from './rain.ts'
import type { HazardSource } from './source.ts'
import { volcanoSource } from './volcano.ts'

export const HAZARD_SOURCES: readonly HazardSource[] = [
  faultSource,
  volcanoSource,
  coldSource,
  rainSource,
  earthquakeSource,
  floodSource,
  landslideSource,
]
