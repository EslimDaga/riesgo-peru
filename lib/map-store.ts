import { create } from 'zustand'
import type { HazardId } from './hazards'
import type { PlaceBox, PlaceProfile } from './places'
import { DEFAULT_URL_STATE, type LayerId, type LngLat, type MapView } from './url-state'

export type CameraCommand =
  | { kind: 'box'; box: PlaceBox }
  | { kind: 'point'; point: LngLat; zoom?: number }
  | { kind: 'zoom'; delta: 1 | -1 }

export type SheetSize = 'peek' | 'half' | 'full'
export type PanelId = 'layers' | 'image'

export type SharedMap = {
  view: MapView | null
  point: LngLat | null
  place: PlaceProfile | null
  hazard: HazardId
  layers: readonly LayerId[]
  opacity: number
}

type MapStore = SharedMap & {
  address: string | null
  ready: boolean
  mapWaits: boolean
  zoom: number | null
  flying: boolean
  camera: CameraCommand | null
  sheet: SheetSize
  panel: PanelId | null
  hydrate: (shared: SharedMap) => void
  startMap: () => void
  setView: (view: MapView) => void
  setZoom: (zoom: number) => void
  setFlying: (flying: boolean) => void
  selectHazard: (hazard: HazardId) => void
  selectPoint: (point: LngLat) => void
  visitPoint: (point: LngLat, address?: string) => void
  lookAt: (point: LngLat, zoom: number) => void
  selectPlace: (place: PlaceProfile) => void
  clearSelection: () => void
  zoomBy: (delta: 1 | -1) => void
  toggleLayer: (id: LayerId) => void
  setOpacity: (opacity: number) => void
  setSheet: (sheet: SheetSize) => void
  setPanel: (panel: PanelId | null) => void
}

const toggled = (layers: readonly LayerId[], id: LayerId) =>
  layers.includes(id) ? layers.filter((layer) => layer !== id) : [...layers, id]

export const useMapStore = create<MapStore>((set) => ({
  view: null,
  point: null,
  place: null,
  hazard: DEFAULT_URL_STATE.hazard,
  layers: DEFAULT_URL_STATE.layers,
  opacity: DEFAULT_URL_STATE.opacity,
  address: null,
  ready: false,
  mapWaits: false,
  zoom: null,
  flying: false,
  camera: null,
  sheet: 'peek',
  panel: null,
  hydrate: (shared) =>
    set({
      ...shared,
      ready: true,
      mapWaits: shared.point !== null,
      sheet: shared.point || shared.place ? 'half' : 'peek',
    }),
  startMap: () => set({ mapWaits: false }),
  setView: (view) => set({ view, zoom: view.zoom }),
  setZoom: (zoom) => set({ zoom }),
  setFlying: (flying) => set({ flying }),
  selectHazard: (hazard) => set({ hazard }),
  selectPoint: (point) => set({ point, address: null, sheet: 'half' }),
  visitPoint: (point, address) =>
    set({
      point,
      address: address ?? null,
      place: null,
      sheet: 'half',
      camera: { kind: 'point', point },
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
  toggleLayer: (id) => set(({ layers }) => ({ layers: toggled(layers, id) })),
  setOpacity: (opacity) => set({ opacity }),
  setSheet: (sheet) => set({ sheet }),
  setPanel: (panel) => set({ panel }),
}))
