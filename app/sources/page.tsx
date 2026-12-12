import type { Metadata } from 'next'
import Link from 'next/link'
import { BrandMark } from '@/components/brand-mark'
import { HazardIcon } from '@/components/hazard-icon'
import { formatCount, formatDate, formatLimaTime } from '@/lib/format'
import { HAZARD_IDS, HAZARD_LABELS, type HazardId } from '@/lib/hazards'
import type { ManifestLayer } from '@/lib/manifest'
import { layersOf } from '@/lib/manifest-layers'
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
  'Sismos y tsunami tienen un solo nivel por distrito. No mostramos hasta dónde llegaría el agua.',
  'Los sismos llegan hasta 2023 y desde enero de 2026. De 2024 y 2025 no tenemos datos.',
  'Solo hay mapas de peligro de cuatro volcanes: Ubinas, Sabancaya, Misti y Ticsani.',
  'En frío y lluvias agrupamos los rangos de SENAMHI en cuatro niveles. Son promedios, no pronósticos.',
  'ANA repite cada punto crítico por año. Aquí sale una sola vez, con todos sus años.',
]

const SourceItem = ({ title, producer, count, retrievedAt, sourceUrl }: ManifestLayer) => (
  <li className="border-b py-4 last:border-b-0">
    <h3 className="text-base font-medium">{title}</h3>
    <p className="mt-0.5 text-sm text-muted-foreground">
      {producer}. {formatCount(count)} registros, descargados el {formatDate(retrievedAt)}.
    </p>
    <a
      href={sourceUrl}
      className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4"
    >
      Ver el servicio original
    </a>
  </li>
)

const HazardSources = ({ hazard, layers }: { hazard: HazardId; layers: ManifestLayer[] }) => (
  <section className="rounded-xl bg-card px-5 pt-5 shadow-float">
    <h2 className="flex items-center gap-3 text-[22px] font-semibold">
      <HazardIcon id={hazard} size={24} />
      {HAZARD_LABELS[hazard]}
    </h2>
    <ul className="mt-1">
      {layers.map((layer) => (
        <SourceItem key={layer.id} {...layer} />
      ))}
    </ul>
  </section>
)

const SourcesPage = async () => {
  const manifest = await readManifest()
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-5 py-8">
      <Link href="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
        <BrandMark className="size-7.5 text-primary" />
        Riesgo Perú
      </Link>
      <h1 className="mt-10 text-[32px] leading-10 font-semibold tracking-tight">
        De dónde salen los datos
      </h1>
      <p className="mt-3 text-pretty">
        Este sitio no es oficial y no reemplaza una evaluación de riesgo. Muestra datos públicos de
        sus autores. Última actualización: {formatLimaTime(manifest.updatedAt)}.
      </p>
      <div className="mt-8 space-y-4 stagger">
        {HAZARD_IDS.map((hazard) => (
          <HazardSources key={hazard} hazard={hazard} layers={layersOf(manifest, hazard)} />
        ))}
      </div>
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
        <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-4">
          © OpenStreetMap
        </a>
        , con teselas de Protomaps.
      </p>
    </main>
  )
}

export default SourcesPage
