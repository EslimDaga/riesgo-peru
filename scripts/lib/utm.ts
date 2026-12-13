export type Projected = readonly [east: number, north: number]
export type Geographic = readonly [lng: number, lat: number]

const RADIUS = 6_378_137
const FLATTENING = 1 / 298.257223563
const SCALE = 0.9996
const FALSE_EAST = 500_000
const FALSE_NORTH = 10_000_000
const E2 = FLATTENING * (2 - FLATTENING)
const E2_PRIME = E2 / (1 - E2)
const ARC = 1 - E2 / 4 - (3 * E2 ** 2) / 64 - (5 * E2 ** 3) / 256

const toRadians = (degrees: number) => (degrees * Math.PI) / 180
const toDegrees = (radians: number) => (radians * 180) / Math.PI

const meridianArc = (lat: number) =>
  RADIUS *
  (ARC * lat -
    ((3 * E2) / 8 + (3 * E2 ** 2) / 32 + (45 * E2 ** 3) / 1024) * Math.sin(2 * lat) +
    ((15 * E2 ** 2) / 256 + (45 * E2 ** 3) / 1024) * Math.sin(4 * lat) -
    ((35 * E2 ** 3) / 3072) * Math.sin(6 * lat))

const footpointLatitude = (north: number) => {
  const angle = (north - FALSE_NORTH) / SCALE / (RADIUS * ARC)
  const e = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2))
  return (
    angle +
    ((3 * e) / 2 - (27 * e ** 3) / 32) * Math.sin(2 * angle) +
    ((21 * e ** 2) / 16 - (55 * e ** 4) / 32) * Math.sin(4 * angle) +
    ((151 * e ** 3) / 96) * Math.sin(6 * angle)
  )
}

export const toUtm = ([lng, lat]: Geographic, centralMeridian: number): Projected => {
  const phi = toRadians(lat)
  const n = RADIUS / Math.sqrt(1 - E2 * Math.sin(phi) ** 2)
  const t = Math.tan(phi) ** 2
  const c = E2_PRIME * Math.cos(phi) ** 2
  const a = toRadians(lng - centralMeridian) * Math.cos(phi)
  const east =
    a + ((1 - t + c) * a ** 3) / 6 + ((5 - 18 * t + t ** 2 + 72 * c - 58 * E2_PRIME) * a ** 5) / 120
  const north =
    a ** 2 / 2 +
    ((5 - t + 9 * c + 4 * c ** 2) * a ** 4) / 24 +
    ((61 - 58 * t + t ** 2 + 600 * c - 330 * E2_PRIME) * a ** 6) / 720
  return [
    FALSE_EAST + SCALE * n * east,
    FALSE_NORTH + SCALE * (meridianArc(phi) + n * Math.tan(phi) * north),
  ]
}

export const fromUtm = ([east, north]: Projected, centralMeridian: number): Geographic => {
  const phi = footpointLatitude(north)
  const shrink = 1 - E2 * Math.sin(phi) ** 2
  const n = RADIUS / Math.sqrt(shrink)
  const r = (RADIUS * (1 - E2)) / shrink ** 1.5
  const t = Math.tan(phi) ** 2
  const c = E2_PRIME * Math.cos(phi) ** 2
  const d = (east - FALSE_EAST) / (n * SCALE)
  const lat =
    phi -
    ((n * Math.tan(phi)) / r) *
      (d ** 2 / 2 -
        ((5 + 3 * t + 10 * c - 4 * c ** 2 - 9 * E2_PRIME) * d ** 4) / 24 +
        ((61 + 90 * t + 298 * c + 45 * t ** 2 - 252 * E2_PRIME - 3 * c ** 2) * d ** 6) / 720)
  const lng =
    (d -
      ((1 + 2 * t + c) * d ** 3) / 6 +
      ((5 - 2 * c + 28 * t - 3 * c ** 2 + 8 * E2_PRIME + 24 * t ** 2) * d ** 5) / 120) /
    Math.cos(phi)
  return [centralMeridian + toDegrees(lng), toDegrees(lat)]
}
