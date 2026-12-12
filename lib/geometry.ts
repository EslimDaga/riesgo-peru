export type Ring = readonly (readonly number[])[]

const EARTH_DIAMETER_METERS = 12_742_000

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

const crossesRay = (a: readonly number[], b: readonly number[], x: number, y: number) => {
  const [ax = 0, ay = 0] = a
  const [bx = 0, by = 0] = b
  return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax
}

export const isInsideRing = (x: number, y: number, ring: Ring): boolean =>
  ring.reduce((inside, point, index) => {
    const previous = ring[index === 0 ? ring.length - 1 : index - 1]
    return previous && crossesRay(previous, point, x, y) ? !inside : inside
  }, false)

export const isInsideRings = (x: number, y: number, rings: readonly Ring[]): boolean =>
  rings.filter((ring) => isInsideRing(x, y, ring)).length % 2 === 1

export const distanceInMeters = (
  from: { lng: number; lat: number },
  to: { lng: number; lat: number },
) => {
  const latitude = Math.sin(toRadians(to.lat - from.lat) / 2) ** 2
  const longitude = Math.sin(toRadians(to.lng - from.lng) / 2) ** 2
  const scale = Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat))
  return EARTH_DIAMETER_METERS * Math.asin(Math.sqrt(latitude + scale * longitude))
}
