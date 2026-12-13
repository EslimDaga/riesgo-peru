import * as polyclip from 'polyclip-ts'
import type { Pieces, Shape } from './bands.ts'
import { areaInSquareMeters } from './geometry.ts'

type Location = readonly [lng: number, lat: number]

const SEA_LIMITS = { west: -84, south: -18.35, east: -70, north: -3.4 }

const COUPLED_NORTH = -5

const { west, south, east, north } = SEA_LIMITS
const SEA_BOX: Shape = [
  [
    [
      [west, south],
      [east, south],
      [east, COUPLED_NORTH],
      [west, COUPLED_NORTH],
      [west, south],
    ],
  ],
]

export const keepAtSea = (land: Shape) => (shape: Shape) =>
  polyclip.difference(polyclip.intersection(shape, SEA_BOX), land)

const crossingsToTheWest = (ring: readonly Location[], [lng, lat]: Location) =>
  ring.slice(1).filter(([bx, by], index) => {
    const [ax, ay] = ring[index] ?? [bx, by]
    if (ay > lat === by > lat) return false
    return ax + ((lat - ay) / (by - ay)) * (bx - ax) < lng
  }).length

const mainlandOf = (land: Pieces) =>
  land
    .map(([outer = []]) => outer)
    .toSorted((a, b) => areaInSquareMeters(b) - areaInSquareMeters(a))[0] ?? []

export const createTerritory = (land: Pieces) => {
  const mainland = mainlandOf(land)
  return (location: Location) => {
    const crossings = crossingsToTheWest(mainland, location)
    const isOffshore = crossings === 0 && location[1] > south && location[1] < north
    return crossings % 2 === 1 || isOffshore
  }
}
