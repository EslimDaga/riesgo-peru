import { create } from 'zustand'
import { boxOf, type LayerId } from './layers'
import type { PlaceBox, PlaceProfile } from './places'
import { DEFAULT_URL_STATE, type LngLat, type MapView } from './url-state'

export type CameraCommand =
  | { kind: 'box'; box: PlaceBox }
  | { kind: 'point'; point: LngLat; zoom?: number }
  | { kind: 'zoom'; delta: 1 | -1 }

export type SheetSize = 'peek' | 'half' | 'full'

export type SharedMap = {
  view: MapView | null
  point: LngLat | null
  place: PlaceProfile | null
  layer: LayerId
  opacity: number
}

type MapStore = SharedMap & {
  address: string | null
  ready: boolean
  mapWaits: boolean
  mapLoaded: boolean
  zoom: number | null
  flying: boolean
  showsSoils: boolean
  camera: CameraCommand | null
  sheet: SheetSize
  sharingImage: boolean
  legendOpen: boolean
  hydrate: (shared: SharedMap) => void
  startMap: () => void
  finishLoading: () => void
  setView: (view: MapView) => void
  setZoom: (zoom: number) => void
  setFlying: (flying: boolean) => void
  setShowsSoils: (showsSoils: boolean) => void
  selectLayer: (layer: LayerId) => void
  selectPoint: (point: LngLat) => void
  visitPoint: (point: LngLat, address?: string) => void
  lookAt: (point: LngLat, zoom: number) => void
  selectPlace: (place: PlaceProfile) => void
  clearSelection: () => void
  zoomBy: (delta: 1 | -1) => void
  setOpacity: (opacity: number) => void
  setSheet: (sheet: SheetSize) => void
  setSharingImage: (sharingImage: boolean) => void
  setLegendOpen: (legendOpen: boolean) => void
}

const MAX_BROWSING_ZOOM = 8
const ADDRESS_ZOOM = 16.5

const isBrowsing = ({ layer, point, place, zoom }: MapStore, next: LayerId) =>
  boxOf(layer) !== boxOf(next) && !point && !place && (zoom ?? 0) < MAX_BROWSING_ZOOM

const showWhole = (layer: LayerId): CameraCommand => ({ kind: 'box', box: boxOf(layer) })

export const useMapStore = create<MapStore>((set) => ({
  view: null,
  point: null,
  place: null,
  layer: DEFAULT_URL_STATE.layer,
  opacity: DEFAULT_URL_STATE.opacity,
  address: null,
  ready: false,
  mapWaits: false,
  mapLoaded: false,
  zoom: null,
  flying: false,
  showsSoils: false,
  camera: null,
  sheet: 'peek',
  sharingImage: false,
  legendOpen: false,
  hydrate: (shared) =>
    set({
      ...shared,
      ready: true,
      mapWaits: shared.point !== null,
      sheet: shared.point || shared.place ? 'half' : 'peek',
    }),
  startMap: () => set({ mapWaits: false }),
  finishLoading: () => set({ mapLoaded: true }),
  setView: (view) => set({ view, zoom: view.zoom }),
  setZoom: (zoom) => set({ zoom }),
  setFlying: (flying) => set({ flying }),
  setShowsSoils: (showsSoils) => set({ showsSoils }),
  selectLayer: (layer) =>
    set((state) => ({ layer, camera: isBrowsing(state, layer) ? showWhole(layer) : state.camera })),
  selectPoint: (point) => set({ point, address: null, sheet: 'half' }),
  visitPoint: (point, address) =>
    set({
      point,
      address: address ?? null,
      place: null,
      sheet: 'half',
      camera: { kind: 'point', point, zoom: address ? ADDRESS_ZOOM : undefined },
    }),
  lookAt: (point, zoom) => set({ camera: { kind: 'point', point, zoom } }),
  selectPlace: (place) =>
    set({
      place,
      mapWaits: false,
      point: null,
      address: null,
      sheet: 'half',
      camera: { kind: 'box', box: place.box },
    }),
  clearSelection: () =>
    set({ mapWaits: false, point: null, address: null, place: null, sheet: 'peek' }),
  zoomBy: (delta) => set({ camera: { kind: 'zoom', delta } }),
  setOpacity: (opacity) => set({ opacity }),
  setSheet: (sheet) => set({ sheet }),
  setSharingImage: (sharingImage) => set({ sharingImage }),
  setLegendOpen: (legendOpen) => set({ legendOpen }),
}))
