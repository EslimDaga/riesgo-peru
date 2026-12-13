import type { Metadata } from 'next'
import Link from 'next/link'
import { BrandMark } from '@/components/brand-mark'
import { LayerTile } from '@/components/layer-tile'
import { formatCount, formatDate, formatLimaTime } from '@/lib/format'
import {
  CITY_DAMAGE_REPORT,
  DAMAGE_REPORTS,
  DISTRICT_LEVELS_REPORT,
  LIMA_SOIL_REPORT,
  reportUrl,
  SHAKING_REPORT,
  type Report,
} from '@/lib/reports'
import { HAZARD_IDS, HAZARD_LABELS, type HazardId } from '@/lib/hazards'
import type { DataSource } from '@/lib/manifest'
import { readManifest } from '@/lib/server/read-manifest'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Fuentes',
  description: 'De dónde salen los datos de Riesgo Perú y qué límites tienen.',
}

const LIMITS = [
  'El nivel dice qué tan propenso es el terreno. No dice cuándo va a pasar.',
  'Un lugar sin color no está libre de peligro: solo no fue marcado.',
  'En inundación y deslizamientos, los distritos rayados casi no tienen zonas marcadas en la fuente.',
  'Los porcentajes por distrito son aproximados: los calculamos con celdas de 37 metros.',
  'Los casos registrados son los que INGEMMET inspeccionó. Mostramos su texto, recortado si es muy largo. Nueve zonas críticas no tienen ubicación en la fuente, así que no salen en el mapa.',
  'El mapa de sismos muestra la sacudida esperada en tierra y, de cerca, el tipo de suelo de las ciudades.',
  'El mapa de energía en el mar muestra qué tan trabadas están las placas frente a la costa y los sismos de magnitud 7 o más. Solo pintamos el mar del Perú, y frente a Piura y Tumbes no pintamos nada porque la fuente llega cortada.',
  'El tipo de suelo solo existe para Lima, Callao y otras 58 ciudades. De cerca lo verás en vez de la sacudida. Donde dos estudios se cruzan, mostramos el suelo más delicado.',
  'Los suelos de Lima y Callao salen del mapa en PDF de CISMID-UNI. Sus bordes son aproximados.',
  'Riesgo sísmico muestra el daño que tendría la casa típica de cada manzana en un sismo severo, según CISMID-UNI. Es el mismo estudio que usa SIGRID. Solo cubre Lima y Callao, y no dice cómo está tu casa.',
  'Cada distrito se estudió en un año distinto, de 2010 a 2021, así que una manzana puede haber cambiado. Al tocarla te decimos el año.',
  'Donde dos estudios de riesgo sísmico se cruzan, mostramos el que se ve encima en el mapa de CISMID-UNI.',
  'Sismos dice qué tan fuerte se movería el suelo. Riesgo sísmico dice cuánto daño tendrían las casas.',
  'La sacudida sale de la aceleración del suelo que IGP calcula para 500 años. La agrupamos en cuatro niveles con los límites de la escala de Mercalli. El mapa de intensidades de SIGRID no es público.',
  'Al sismo de 1604 le ponemos magnitud 8.4, la del informe de IGP, porque su catálogo dice 9.4.',
  'Las zonas A1 a A5 son las asperezas que IGP identificó frente a la costa. Su ubicación en el mapa es aproximada.',
  'Tsunami y Sismos por distrito tienen un solo nivel por distrito. No mostramos hasta dónde llegaría el agua.',
  'De lejos mostramos solo una parte de los puntos críticos, los huaicos y los sismos históricos. Acércate para verlos todos.',
  'Los sismos llegan hasta 2023 y desde enero de 2026. De 2024 y 2025 no tenemos datos.',
  'Solo hay mapas de peligro de cuatro volcanes: Ubinas, Sabancaya, Misti y Ticsani.',
  'En frío y lluvias agrupamos los rangos de SENAMHI en cuatro niveles. Son promedios, no pronósticos.',
  'ANA repite cada punto crítico por año. Aquí sale una sola vez, con todos sus años.',
]

const SourceItem = ({ title, producer, count, retrievedAt, sourceUrl }: DataSource) => (
  <li className="border-b py-4 last:border-b-0">
    <h3 className="text-base font-medium">{title}</h3>
    <p className="mt-0.5 text-sm text-muted-foreground">
      {producer}. {formatCount(count)} registros, descargados el {formatDate(retrievedAt)}.
    </p>
    <a
      href={sourceUrl}
      className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-ink underline underline-offset-4"
    >
      Ver el servicio original
    </a>
  </li>
)

const REPORTS: readonly Report[] = [
  SHAKING_REPORT,
  LIMA_SOIL_REPORT,
  DISTRICT_LEVELS_REPORT,
  CITY_DAMAGE_REPORT,
  ...Object.values(DAMAGE_REPORTS).toSorted((a, b) => b.year - a.year),
]

const ReportItem = ({ report }: { report: Report }) => (
  <li className="border-b last:border-b-0">
    <a
      href={reportUrl(report)}
      className="block py-3.5 text-[15px] leading-5.5 font-medium text-pretty underline-offset-4 hover:underline"
    >
      {report.title}
      <span className="mt-0.5 block text-sm font-normal text-muted-foreground">
        {report.author}. Publicado en {report.year}
      </span>
    </a>
  </li>
)

const HazardSources = ({ hazard, sources }: { hazard: HazardId; sources: DataSource[] }) => (
  <section className="rounded-3xl bg-card px-6 pt-5 shadow-float">
    <h2 className="flex items-center gap-3 text-[22px] font-semibold">
      <LayerTile id={hazard} />
      {HAZARD_LABELS[hazard]}
    </h2>
    <ul className="mt-1">
      {sources.map((source) => (
        <SourceItem key={source.id} {...source} />
      ))}
    </ul>
  </section>
)

const SourcesPage = async () => {
  const manifest = await readManifest()
  return (
    <>
      <header className="sticky top-0 z-10 border-b bg-card">
        <div className="mx-auto flex h-19 max-w-2xl items-center justify-between px-5">
          <Link href="/" aria-label="Riesgo Perú, inicio" className="rounded-xl">
            <BrandMark className="h-11 w-auto" />
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-full bg-secondary px-5 text-[15px] font-semibold transition-colors duration-200 hover:bg-border"
          >
            Ver el mapa
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-5 pb-12">
        <h1 className="mt-10 text-[32px] leading-10 font-semibold tracking-tight">
          De dónde salen los datos
        </h1>
        <p className="mt-3 text-pretty">
          Este sitio no es oficial y no reemplaza una evaluación de riesgo. Muestra datos públicos
          de sus autores. Última actualización: {formatLimaTime(manifest.updatedAt)}
        </p>
        <div className="mt-8 space-y-4 stagger">
          {HAZARD_IDS.map((hazard) => (
            <HazardSources
              key={hazard}
              hazard={hazard}
              sources={manifest.sources.filter((source) => source.hazard === hazard)}
            />
          ))}
        </div>
        <h2 className="mt-10 text-[22px] font-semibold">Informes para comprobarlo</h2>
        <p className="mt-3 text-pretty">
          Están en la biblioteca pública de SIGRID. Los distritos de Lima y Callao sin informe
          propio salen en el mapa de riesgo sísmico de toda la ciudad.
        </p>
        <ul className="mt-4 rounded-3xl bg-card px-6 py-1.5 shadow-float">
          {REPORTS.map((report) => (
            <ReportItem key={report.id} report={report} />
          ))}
        </ul>
        <h2 className="mt-10 text-[22px] font-semibold">Cómo leer el mapa</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          {LIMITS.map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>
        <h2 className="mt-10 text-[22px] font-semibold">Búsqueda de direcciones</h2>
        <p className="mt-3 text-pretty">
          Buscamos las direcciones en OpenStreetMap con el servicio Photon, que recibe el texto que
          escribes. Muchas calles del Perú no tienen números ahí: si falta tu casa, busca la calle y
          toca el mapa.
        </p>
        <p className="mt-10 text-sm text-muted-foreground">
          Mapa base:{' '}
          <a
            href="https://www.openstreetmap.org/copyright"
            className="underline underline-offset-4"
          >
            © OpenStreetMap
          </a>
          , con teselas de Protomaps.
        </p>
      </main>
    </>
  )
}

export default SourcesPage
