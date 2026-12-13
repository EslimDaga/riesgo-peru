const GRIDS = [
  { zoom: 3, degrees: 0.17 },
  { zoom: 6, degrees: 0.06 },
  { zoom: 7, degrees: 0.025 },
] as const

const FULL_ZOOM = 8

const cellOf = ([lng = 0, lat = 0]: readonly number[], degrees: number) =>
  `${Math.floor(lng / degrees)}/${Math.floor(lat / degrees)}`

export const createThinner = () => {
  const grids = GRIDS.map((grid) => ({ ...grid, taken: new Set<string>() }))
  return (position: readonly number[]) => {
    const first = grids.find(({ degrees, taken }) => !taken.has(cellOf(position, degrees)))
    if (!first) return FULL_ZOOM
    for (const { zoom, degrees, taken } of grids)
      if (zoom >= first.zoom) taken.add(cellOf(position, degrees))
    return first.zoom
  }
}

type Located = { geometry: { type: string; coordinates: readonly unknown[] } }

const isPosition = (coordinates: readonly unknown[]): coordinates is readonly number[] =>
  coordinates.every((value) => typeof value === 'number')

export const thinOut = async function* <T extends Located>(markers: AsyncIterable<T>) {
  const firstZoomAt = createThinner()
  for await (const marker of markers) {
    const { coordinates } = marker.geometry
    yield isPosition(coordinates) ? { ...marker, firstZoom: firstZoomAt(coordinates) } : marker
  }
}
