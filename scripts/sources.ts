export const HAZARD_GROUPS = [
  'flood',
  'landslide',
  'earthquake_tsunami',
  'neotectonics',
  'volcanism',
  'cold',
  'heavy_rain',
  'other_geological',
  'human_induced',
] as const

export type LayerGroup = (typeof HAZARD_GROUPS)[number] | 'boundaries'
export type Producer = 'INGEMMET' | 'ANA' | 'SENAMHI' | 'IGP' | 'CISMID-UNI'

type LayerBase = {
  id: string
  group: LayerGroup
  producer: Producer
  name: string
  url: string
  live?: boolean
}

export type ArcgisLayer = LayerBase & { kind: 'arcgis'; fields?: readonly string[] }
export type WfsLayer = LayerBase & {
  kind: 'wfs'
  typeName: string
  pageSize?: number
}
export type RasterLayer = LayerBase & {
  kind: 'raster'
  sublayer: number
  box: readonly [west: number, south: number, east: number, north: number]
  cell: number
}
export type GeoPdfLayer = LayerBase & {
  kind: 'geo-pdf'
  groups: RegExp
  colors: Readonly<Record<string, string>>
  count: number
}
export type LayerSource = ArcgisLayer | WfsLayer | RasterLayer | GeoPdfLayer

const INGEMMET_ROOT = 'https://geocatmin.ingemmet.gob.pe/arcgis/rest/services'
const ANA_ROOT = 'https://geosnirh.ana.gob.pe/server/rest/services/P%C3%BAblico'
const SENAMHI_WFS = 'https://idesep.senamhi.gob.pe/geoserver/ows'
const IGP_ROOT = 'https://ide.igp.gob.pe/arcgis/rest/services'
const IGP_CATALOGS = 'https://ide.igp.gob.pe/geoserver'

const ingemmet = (
  id: string,
  group: LayerGroup,
  name: string,
  path: string,
  fields?: readonly string[],
): ArcgisLayer => ({
  kind: 'arcgis',
  id: `ingemmet-${id}`,
  group,
  producer: 'INGEMMET',
  name,
  url: `${INGEMMET_ROOT}/${path}`,
  ...(fields ? { fields } : {}),
})

const ana = (id: string, group: LayerGroup, name: string, path: string): ArcgisLayer => ({
  kind: 'arcgis',
  id: `ana-${id}`,
  group,
  producer: 'ANA',
  name,
  url: `${ANA_ROOT}/${path}`,
})

const senamhi = (id: string, group: LayerGroup, name: string, typeName: string): WfsLayer => ({
  kind: 'wfs',
  id: `senamhi-${id}`,
  group,
  producer: 'SENAMHI',
  name,
  url: SENAMHI_WFS,
  typeName,
})

const igpCatalog = (id: string, name: string, workspace: string, table: string): WfsLayer => ({
  kind: 'wfs',
  id: `igp-${id}`,
  group: 'earthquake_tsunami',
  producer: 'IGP',
  name,
  url: `${IGP_CATALOGS}/${workspace}/wfs`,
  typeName: `${workspace}:${table}`,
  pageSize: 500,
})

const SEISMIC_HAZARD = `${IGP_ROOT}/monitoreocensis/PeligroSismico/MapServer`

const FLOOD = 'SERV_SUSCEPTIBILIDAD_INUNDACION_FLUVIAL_MIL1/MapServer'
const LANDSLIDE = 'SERV_SUSCEPTIBLE_MOV_MASA_REGIONAL/MapServer'
const GEOHAZARDS = 'SERV_PELIGROS_GEOLOGICOS/MapServer'
const NEOTECTONICS = 'SERV_NEOTECTONICO/MapServer'
const VOLCANOES = 'SERV_VOLCANES/MapServer'
const BOUNDARIES = 'SERV_CARTOGRAFIA_DEMARCACION_WGS84/MapServer'

export const LAYERS: readonly LayerSource[] = [
  ingemmet('flood-susceptibility', 'flood', 'Susceptibilidad a inundación fluvial', `${FLOOD}/0`, [
    'OBJECTID',
    'GRIDCODE',
    'CD_DIST',
  ]),
  ana('critical-points', 'flood', 'Puntos críticos', 'PuntosCriticos/MapServer/125'),
  ingemmet(
    'landslide-susceptibility',
    'landslide',
    'Susceptibilidad a movimientos en masa',
    `${LANDSLIDE}/1`,
    ['OBJECTID', 'GRIDCODE', 'LEYENDA', 'CD_DIST'],
  ),
  ingemmet(
    'geological-hazards',
    'landslide',
    'Peligros geológicos inventariados',
    `${GEOHAZARDS}/0`,
  ),
  ingemmet('critical-zones', 'landslide', 'Zonas críticas', `${GEOHAZARDS}/2`),
  ingemmet('hazard-mapping', 'landslide', 'Cartografía de peligros', `${GEOHAZARDS}/6`),
  ingemmet(
    'photointerpreted-hazards',
    'landslide',
    'Peligros fotointerpretados',
    `${GEOHAZARDS}/7`,
  ),
  ingemmet('other-hazards', 'other_geological', 'Otros peligros geológicos', `${GEOHAZARDS}/1`),
  {
    kind: 'arcgis',
    id: 'igp-reported-earthquakes',
    group: 'earthquake_tsunami',
    producer: 'IGP',
    name: 'Sismos reportados este año',
    url: `${IGP_ROOT}/monitoreocensis/SismosReportados/MapServer/0`,
    live: true,
  },
  {
    kind: 'arcgis',
    id: 'igp-shaking-contours',
    group: 'earthquake_tsunami',
    producer: 'IGP',
    name: 'Aceleración del suelo en 500 años',
    url: `${SEISMIC_HAZARD}/0`,
  },
  {
    kind: 'raster',
    id: 'igp-plate-coupling',
    group: 'earthquake_tsunami',
    producer: 'IGP',
    name: 'Acoplamiento sísmico',
    url: SEISMIC_HAZARD,
    sublayer: 3,
    box: [-82.4, -19.4, -69.8, -2.1],
    cell: 0.02,
  },
  {
    kind: 'arcgis',
    id: 'igp-city-soils',
    group: 'earthquake_tsunami',
    producer: 'IGP',
    name: 'Zonificación sísmica de ciudades',
    url: `${IGP_ROOT}/cienciastierrasolida/EstudiosZonificacion/MapServer/9`,
    fields: ['objectid', 'zona', 'ciudad', 'departamen', 'fecha'],
  },
  {
    kind: 'geo-pdf',
    id: 'cismid-lima-soils',
    group: 'earthquake_tsunami',
    producer: 'CISMID-UNI',
    name: 'Microzonificación sísmica de Lima',
    url: 'https://www.cismid.uni.edu.pe/wp-content/uploads/2026/07/Mapa_Microzonificacion.pdf',
    groups: /^Map_/,
    colors: {
      '0.20392 0.72941 0': 'I',
      '1 1 0.7451': 'II',
      '1 0.74902 0': 'III',
      '1 0 0': 'IV',
      '1 0.16078 0.8902': 'V',
    },
    count: 363,
  },
  {
    kind: 'geo-pdf',
    id: 'cismid-lima-damage',
    group: 'earthquake_tsunami',
    producer: 'CISMID-UNI',
    name: 'Riesgo sísmico de Lima por manzana',
    url: 'https://www.cismid.uni.edu.pe/wp-content/uploads/2026/06/R01_RIESGO_SISMICO_LIMA_A0-ultimo.pdf',
    groups: / - 20\d\d$/,
    colors: {
      '0.14902 0.45098 0': 'I',
      '0.33333 1 0': 'II',
      '1 1 0': 'III',
      '1 0.66667 0': 'IV',
      '1 0 0': 'V',
    },
    count: 86_826,
  },
  igpCatalog(
    'historic-earthquakes',
    'Catálogo sísmico histórico',
    'CTS_sismohistorico',
    'catalogo_historico',
  ),
  igpCatalog(
    'instrumental-earthquakes',
    'Catálogo sísmico instrumental',
    'CTS_sismoinstrumental',
    'catalogo_instrumental',
  ),
  ingemmet('faults', 'neotectonics', 'Fallas neotectónicas', `${NEOTECTONICS}/1`),
  ingemmet(
    'vertical-motion-coast',
    'neotectonics',
    'Movimiento vertical en la costa',
    `${NEOTECTONICS}/2`,
  ),
  ingemmet(
    'vertical-motion-inland',
    'neotectonics',
    'Movimiento vertical en el continente',
    `${NEOTECTONICS}/3`,
  ),
  ingemmet('active-volcanoes', 'volcanism', 'Volcanes activos', `${VOLCANOES}/0`),
  ingemmet('other-volcanoes', 'volcanism', 'Otros volcanes', `${VOLCANOES}/1`),
  ingemmet('ubinas-hazard', 'volcanism', 'Peligro del volcán Ubinas', `${VOLCANOES}/4`),
  ingemmet('sabancaya-hazard', 'volcanism', 'Peligro del volcán Sabancaya', `${VOLCANOES}/7`),
  ingemmet('misti-hazard', 'volcanism', 'Peligro del volcán Misti', `${VOLCANOES}/17`),
  ingemmet('ticsani-low', 'volcanism', 'Peligro bajo del volcán Ticsani', `${VOLCANOES}/30`),
  ingemmet(
    'ticsani-moderate',
    'volcanism',
    'Peligro moderado del volcán Ticsani',
    `${VOLCANOES}/31`,
  ),
  ingemmet('ticsani-high', 'volcanism', 'Peligro alto del volcán Ticsani', `${VOLCANOES}/32`),
  ingemmet(
    'ticsani-mudflow-high',
    'volcanism',
    'Peligro alto por lahares del volcán Ticsani',
    `${VOLCANOES}/34`,
  ),
  ingemmet(
    'ticsani-mudflow-moderate',
    'volcanism',
    'Peligro moderado por lahares del volcán Ticsani',
    `${VOLCANOES}/35`,
  ),
  ingemmet(
    'ticsani-mudflow-low',
    'volcanism',
    'Peligro bajo por lahares del volcán Ticsani',
    `${VOLCANOES}/36`,
  ),
  senamhi(
    'annual-frost',
    'cold',
    'Frecuencia anual de heladas',
    'g_08_01:08_01_013_03_001_532_0000_00_00',
  ),
  senamhi(
    'minimum-temperature-may',
    'cold',
    'Temperatura mínima extrema en mayo (P10)',
    'g_01_01:01_01_005_03_001_512_0000_00_00',
  ),
  senamhi(
    'minimum-temperature-june',
    'cold',
    'Temperatura mínima extrema en junio (P10)',
    'g_01_01:01_01_006_03_001_512_0000_00_00',
  ),
  senamhi(
    'minimum-temperature-july',
    'cold',
    'Temperatura mínima extrema en julio (P10)',
    'g_01_01:01_01_007_03_001_512_0000_00_00',
  ),
  senamhi(
    'minimum-temperature-august',
    'cold',
    'Temperatura mínima extrema en agosto (P10)',
    'g_01_01:01_01_008_03_001_512_0000_00_00',
  ),
  senamhi(
    'annual-precipitation',
    'heavy_rain',
    'Precipitación anual',
    'g_05_02:05_02_013_03_001_512_0000_00_00',
  ),
  senamhi(
    'summer-precipitation',
    'heavy_rain',
    'Precipitación en verano',
    'g_05_02:05_02_014_03_001_512_0000_00_00',
  ),
  {
    ...senamhi(
      'precipitation-thresholds',
      'heavy_rain',
      'Umbrales de precipitación',
      'g_umbrales:umbrales_precipitacion',
    ),
    live: true,
  },
  ingemmet('departments', 'boundaries', 'Departamentos', `${BOUNDARIES}/0`),
  ingemmet('provinces', 'boundaries', 'Provincias', `${BOUNDARIES}/1`),
  ingemmet('districts', 'boundaries', 'Distritos', `${BOUNDARIES}/2`),
]

export type ManualLayer = {
  id: string
  producer: string
  url: string
  archive: string
  entry: string
  count: number
}

export const SEISMIC_DISTRICTS: ManualLayer = {
  id: 'cenepred-seismic-districts',
  producer: 'CENEPRED',
  url: 'https://sigrid.cenepred.gob.pe/sigridv3/escenarios',
  archive: '3_shape.zip',
  entry: 'SHAPEFILE/ER_Plansis.dbf',
  count: 1891,
}
