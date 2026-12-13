import { ArrowDown01Icon, ArrowLeft02Icon, LinkSquare01Icon } from '@hugeicons/core-free-icons'
import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { AUTHOR } from '@/components/author-credit'
import { BrandMark } from '@/components/brand-mark'
import { LayerIcon } from '@/components/layer-icon'
import { LayerTile } from '@/components/layer-tile'
import { NAV_BACK, PageTransition, SharedBrand } from '@/components/page-transition'
import { Icon } from '@/components/ui/icon'
import { formatCount, formatDate, formatLimaTime } from '@/lib/format'
import { HAZARD_IDS, HAZARD_LABELS, type HazardId } from '@/lib/hazards'
import { isVisibleLayerId, type LayerId } from '@/lib/layers'
import type { DataSource } from '@/lib/manifest'
import {
  CITY_DAMAGE_REPORT,
  COUPLING_REPORT,
  DAMAGE_REPORTS,
  DISTRICT_LEVELS_REPORT,
  LIMA_SOIL_REPORT,
  reportUrl,
  SHAKING_REPORT,
  type Report,
} from '@/lib/reports'
import { readManifest } from '@/lib/server/read-manifest'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Fuentes',
  description: 'De dónde salen los datos de Riesgo Perú y qué límites tienen.',
}

type Topic = { id: string; title: string; icon: LayerId | null; notes: readonly string[] }

const TOPICS: readonly Topic[] = [
  {
    id: 'general',
    title: 'En todos los mapas',
    icon: null,
    notes: [
      'El nivel dice qué tan propenso es el terreno. No dice cuándo va a pasar.',
      'Un lugar sin color no está libre de peligro: solo no fue marcado.',
      'Son mapas regionales. Sirven para orientarte, no para decidir sobre una casa o un terreno: para eso hace falta un estudio del lugar.',
      'Los límites entre distritos son referenciales. Si estás cerca de un borde, revisa también el distrito vecino.',
      'De lejos mostramos solo una parte de los puntos críticos, los huaicos y los sismos históricos. Acércate para verlos todos.',
    ],
  },
  {
    id: 'flood',
    title: 'Inundación y deslizamientos',
    icon: 'flood',
    notes: [
      'Los distritos rayados casi no tienen zonas marcadas en la fuente. Su área cuenta como «Sin datos» en los porcentajes.',
      'El mapa de deslizamientos llega con huecos rectangulares desde la fuente, como en el norte de Amazonas. Ahí no hay datos.',
      'Los porcentajes por distrito son aproximados: los calculamos con celdas de 37 metros.',
      'Los casos registrados vienen del inventario de INGEMMET. Unos se vieron en el campo y otros en fotos aéreas o en reportes de otras entidades. Muchos no dicen cómo se registraron. Si el texto es muy largo, lo recortamos.',
      'Nueve zonas críticas no tienen ubicación en la fuente, así que no salen en el mapa. Tampoco salen unas 50 que son por otros peligros, como arena, hundimientos o erosión.',
      'ANA repite los puntos críticos cada año. Juntamos los que tienen la misma ubicación, con todos sus años. Si ANA movió un poco el punto de un año a otro, puede salir dos veces. El total suma los puntos de todos los años, de 2016 a 2026. Que un punto no salga en la última lista no significa que ya esté resuelto.',
      'Solo enlazamos las fichas de ANA de 2025 en adelante, porque los enlaces de los años anteriores ya no abren.',
    ],
  },
  {
    id: 'earthquake',
    title: 'Sismos',
    icon: 'earthquake',
    notes: [
      'El mapa de sismos muestra la sacudida esperada en tierra y, de cerca, el tipo de suelo de las ciudades.',
      'IGP publica la aceleración del suelo que se espera en promedio una vez cada 500 años. Los cuatro niveles y los daños los pusimos nosotros, con una tabla que relaciona aceleración e intensidad. No son de IGP.',
      'IGP calcula la sacudida para suelo firme. En suelo blando puede ser más fuerte que el nivel que ves.',
      'Sismos dice qué tan fuerte se movería el suelo. Riesgo sísmico dice cuánto daño tendrían las casas.',
      'Los sismos históricos vienen de los catálogos de IGP. Los de este año están en su propio mapa, y pasan a los históricos cuando termina el año. La fecha es la del Perú, aunque el catálogo usa la hora universal.',
      'Las magnitudes de los sismos antiguos son estimadas y cambian un poco según el estudio. Al de 1604 le ponemos 8.4, la del informe de IGP, porque su catálogo dice 9.4.',
    ],
  },
  {
    id: 'plate-coupling',
    title: 'Energía en el mar',
    icon: 'plate-coupling',
    notes: [
      'Este mapa muestra qué tan trabadas están las placas frente a la costa. Solo pintamos el mar del Perú, y frente a Piura y Tumbes no pintamos nada porque la fuente llega cortada.',
      'IGP publica este mapa como una imagen de colores, sin números. Nosotros agrupamos esos colores en cuatro niveles.',
      'Las zonas A1 a A5 vienen de otro estudio de IGP, de 2014. Su ubicación en el mapa es aproximada.',
      'Aquí solo salen los sismos de magnitud 7 o más y de hasta 150 km de profundidad, en el Perú y frente a su costa. Los más profundos, y los que no tienen profundidad en el catálogo, están en Sismos históricos.',
    ],
  },
  {
    id: 'soil',
    title: 'Tipo de suelo',
    icon: 'earthquake',
    notes: [
      'El tipo de suelo solo existe para Lima, Callao y otras 58 ciudades. De cerca lo verás en vez de la sacudida. Donde dos estudios se cruzan, mostramos el suelo más delicado.',
      'Los suelos de Lima y Callao salen del mapa en PDF de CISMID-UNI. Sus bordes son aproximados.',
    ],
  },
  {
    id: 'building-damage',
    title: 'Riesgo sísmico',
    icon: 'building-damage',
    notes: [
      'Riesgo sísmico muestra el daño que tendría la casa típica de cada manzana en un sismo severo, según CISMID-UNI. Es el mismo estudio que usa SIGRID. Solo cubre Lima y Callao, y no dice cómo está tu casa.',
      'Los distritos se estudiaron en años distintos, de 2010 a 2021, así que una manzana puede haber cambiado. Al tocarla te decimos el año.',
      'Donde dos estudios de riesgo sísmico se cruzan, mostramos el que se ve encima en el mapa de CISMID-UNI.',
    ],
  },
  {
    id: 'tsunami',
    title: 'Tsunami y sismos por distrito',
    icon: 'tsunami',
    notes: [
      'Tsunami y Sismos por distrito tienen un solo nivel por distrito. No mostramos hasta dónde llegaría el agua.',
      'Tsunami muy alto: la Marina tiene un mapa de inundación del distrito, o hay registros de tsunamis. Alto: está junto a esos distritos, pero no tiene ese mapa ni registros.',
    ],
  },
  {
    id: 'volcano',
    title: 'Volcanes',
    icon: 'volcano',
    notes: [
      'Mostramos los mapas de cuatro volcanes: Ubinas, Sabancaya, Misti y Ticsani. INGEMMET tiene mapas de otros, como Yucamane y Tutupaca, que aquí no están.',
      'Las zonas del Misti ya cuentan la ceniza y los flujos de lodo. Solo en el Ticsani mostramos aparte los mapas de flujos de lodo. No mostramos los mapas de caída de ceniza, que puede llegar mucho más lejos.',
      'Un volcán activo es uno que hizo erupción en los últimos 11,700 años. Algunos pueden estar en erupción ahora: el Sabancaya lo está desde 2016, según INGEMMET.',
    ],
  },
  {
    id: 'climate',
    title: 'Frío y lluvias',
    icon: 'cold',
    notes: [
      'Los cuatro grupos de frío y lluvias los hicimos nosotros con los rangos de SENAMHI. Son promedios, no pronósticos.',
      'El promedio de heladas es de 1970 a 2010. El servicio de SENAMHI no dice de qué años es el promedio de lluvia.',
    ],
  },
]

const SECTIONS = [
  { id: 'data', label: 'Datos' },
  { id: 'reports', label: 'Informes' },
  { id: 'notes', label: 'Cómo leer el mapa' },
  { id: 'credits', label: 'Mapa y búsqueda' },
  { id: 'permissions', label: 'Permisos' },
]

const MAIN_REPORTS: readonly Report[] = [
  SHAKING_REPORT,
  COUPLING_REPORT,
  LIMA_SOIL_REPORT,
  DISTRICT_LEVELS_REPORT,
  CITY_DAMAGE_REPORT,
]

const DISTRICT_REPORTS = Object.values(DAMAGE_REPORTS).toSorted((a, b) => b.year - a.year)

const CARD = 'rounded-3xl bg-card shadow-float'
const EXTERNAL = { target: '_blank', rel: 'noreferrer' }

const BOUNDARIES_URL =
  'https://geocatmin.ingemmet.gob.pe/arcgis/rest/services/SERV_CARTOGRAFIA_DEMARCACION_WGS84/MapServer'
const SENAMHI_LEGEND =
  'Información recopilada y trabajada por el Servicio Nacional de Meteorología e Hidrología del Perú. El uso que se le da a esta información es de mi (nuestra) entera responsabilidad.'

const TextLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} {...EXTERNAL} className="font-medium text-brand-ink underline underline-offset-4">
    {children}
  </a>
)

const countUnique = (values: readonly string[]) => new Set(values).size

const describeCount = ({ count, shown }: DataSource) =>
  shown === undefined
    ? `${formatCount(count)} ${count === 1 ? 'registro' : 'registros'}`
    : `${formatCount(shown)} de ${formatCount(count)} registros`

const SourceItem = (source: DataSource) => (
  <li className="border-t">
    <a
      href={source.sourceUrl}
      {...EXTERNAL}
      className="group flex min-h-15 items-center gap-3 px-5 py-2.5 transition-colors duration-150 hover:bg-secondary"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-5 font-medium text-pretty">{source.title}</span>
        <span className="mt-0.5 block text-[13px] leading-4.5 text-muted-foreground">
          {source.producer} · <span className="whitespace-nowrap">{describeCount(source)}</span> ·{' '}
          <span className="whitespace-nowrap">{formatDate(source.retrievedAt)}</span>
        </span>
      </span>
      <Icon
        icon={LinkSquare01Icon}
        size={17}
        className="shrink-0 text-brand-ink transition-transform duration-300 ease-spring group-hover:scale-115"
      />
    </a>
  </li>
)

const HazardCard = ({ hazard, sources }: { hazard: HazardId; sources: DataSource[] }) => (
  <section className={`${CARD} mb-4 break-inside-avoid overflow-hidden`}>
    <div className="flex items-center gap-3 px-5 py-4">
      <LayerTile id={hazard} />
      <div>
        <h3 className="text-lg leading-6 font-semibold">{HAZARD_LABELS[hazard]}</h3>
        <p className="text-[13px] text-muted-foreground">
          {sources.length === 1 ? '1 fuente' : `${sources.length} fuentes`} de{' '}
          {[...new Set(sources.map(({ producer }) => producer))].join(', ')}
        </p>
      </div>
    </div>
    <ul>
      {sources.map((source) => (
        <SourceItem key={`${source.id}-${source.layers.join()}`} {...source} />
      ))}
    </ul>
  </section>
)

const ReportLink = ({ report }: { report: Report }) => (
  <li>
    <a
      href={reportUrl(report)}
      {...EXTERNAL}
      className="group flex h-full min-h-16 items-center gap-3 rounded-2xl border bg-card px-4 py-3 transition-[scale,background-color] duration-200 ease-spring hover:bg-secondary active:scale-[0.985]"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-sm font-bold text-brand-ink tabular-nums">
        {String(report.year).slice(2)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-5 font-medium text-pretty">{report.title}</span>
        <span className="mt-0.5 block text-[13px] text-muted-foreground">
          {report.author} · {report.year}
        </span>
      </span>
      <Icon icon={LinkSquare01Icon} size={16} className="shrink-0 text-brand-ink" />
    </a>
  </li>
)

const ReportGrid = ({ reports }: { reports: readonly Report[] }) => (
  <ul className="grid gap-2.5 md:grid-cols-2">
    {reports.map((report) => (
      <ReportLink key={report.id} report={report} />
    ))}
  </ul>
)

const TopicCard = ({ title, icon, notes }: Topic) => (
  <section className={`${CARD} mb-4 break-inside-avoid p-5`}>
    <h3 className="flex items-center gap-2.5 text-[17px] leading-6 font-semibold">
      {icon ? <LayerIcon id={icon} size={22} filled /> : <BrandMark className="h-5.5 w-auto" />}
      {title}
    </h3>
    <ul className="mt-3 space-y-2.5">
      {notes.map((note) => (
        <li key={note} className="flex gap-2.5 text-[15px] leading-5.5 text-pretty">
          <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-ink" />
          {note}
        </li>
      ))}
    </ul>
  </section>
)

type BlockProps = { id: string; title: string; intro?: string; children: ReactNode }

const Block = ({ id, title, intro, children }: BlockProps) => (
  <section
    id={id}
    aria-labelledby={`${id}-title`}
    className="scroll-mt-32 pt-10 md:scroll-mt-40 md:pt-12"
  >
    <h2 id={`${id}-title`} className="text-[26px] leading-8 font-semibold tracking-tight">
      {title}
    </h2>
    {intro && <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">{intro}</p>}
    <div className="mt-5">{children}</div>
  </section>
)

const Stat = ({ value, label }: { value: string; label: string }) => (
  <div className="flex flex-col-reverse justify-end">
    <dt className="text-[13px] leading-4.5 text-muted-foreground">{label}</dt>
    <dd className="text-[26px] leading-8 font-bold tracking-tight tabular-nums">{value}</dd>
  </div>
)

const SourcesPage = async () => {
  const manifest = await readManifest()
  const { updatedAt } = manifest
  const sources = manifest.sources.filter(({ layers }) => layers.some(isVisibleLayerId))
  return (
    <PageTransition>
      <div className="min-h-dvh">
        <header className="sticky top-0 z-20 border-b bg-card">
          <div className="mx-auto flex h-15 max-w-5xl md:h-19 items-center justify-between px-5">
            <Link
              href="/"
              transitionTypes={NAV_BACK}
              aria-label="Riesgo Perú, inicio"
              className="grid min-h-11 place-items-center rounded-xl"
            >
              <SharedBrand>
                <BrandMark className="h-9 w-auto md:h-11" />
              </SharedBrand>
            </Link>
            <Link
              href="/"
              transitionTypes={NAV_BACK}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-secondary pr-5 pl-4 text-[15px] font-semibold transition-[scale,background-color] duration-200 ease-spring hover:bg-border active:scale-96"
            >
              <Icon icon={ArrowLeft02Icon} size={19} />
              Ver el mapa
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-5 pb-16">
          <div className="stagger">
            <h1 className="mt-7 max-w-2xl text-[30px] leading-9 font-bold tracking-[-0.025em] text-balance md:mt-14 md:text-[44px] md:leading-12">
              De dónde salen los datos
            </h1>
            <p className="mt-2.5 max-w-2xl text-base leading-6 text-pretty md:mt-3 md:text-lg md:leading-7 text-muted-foreground">
              Este sitio no es oficial y no reemplaza una evaluación de riesgo. Muestra datos
              públicos de sus autores, con el enlace a cada original.
            </p>
            <dl
              className={`${CARD} mt-5 grid md:mt-7 grid-cols-[auto_auto_auto] justify-between gap-x-3 gap-y-5 p-5 md:grid-cols-4 md:justify-normal md:gap-x-6 md:p-6`}
            >
              <Stat
                value={String(countUnique(sources.map(({ id }) => id)))}
                label="Fuentes de datos"
              />
              <Stat
                value={String(countUnique(sources.map(({ producer }) => producer)))}
                label="Instituciones"
              />
              <Stat
                value={String(MAIN_REPORTS.length + DISTRICT_REPORTS.length)}
                label="Informes enlazados"
              />
              <div className="flex flex-col-reverse max-md:col-span-3 max-md:border-t max-md:pt-4">
                <dt className="text-[13px] leading-4.5 text-muted-foreground">
                  Última actualización
                </dt>
                <dd className="text-[17px] leading-8 font-bold tracking-tight">
                  {formatLimaTime(updatedAt)}
                </dd>
              </div>
            </dl>
          </div>
          <nav
            aria-label="Secciones"
            className="sticky top-15 z-10 -mx-5 mt-5 flex gap-2 overflow-x-auto scrollbar-none bg-background px-5 py-2 md:top-19 md:mt-8 md:bg-background/90 md:py-3 md:backdrop-blur-md"
          >
            {SECTIONS.map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                className="inline-flex h-11 shrink-0 items-center rounded-full bg-card px-4 text-[15px] font-medium whitespace-nowrap shadow-float transition-[scale,color] duration-200 ease-spring hover:text-brand-ink active:scale-95"
              >
                {label}
              </a>
            ))}
          </nav>
          <Block
            id="data"
            title="Datos por peligro"
            intro="Cada fila abre el servicio original. La fecha es el día en que descargamos los datos. Si dice «6 de 391», mostramos 6 de los 391 registros que tiene la fuente."
          >
            <div className="gap-4 md:columns-2">
              {HAZARD_IDS.map((hazard) => (
                <HazardCard
                  key={hazard}
                  hazard={hazard}
                  sources={sources.filter((source) => source.hazard === hazard)}
                />
              ))}
            </div>
          </Block>
          <Block
            id="reports"
            title="Informes para comprobarlo"
            intro="Están en la biblioteca pública de SIGRID. Los distritos de Lima y Callao sin informe propio salen en el mapa de riesgo sísmico de toda la ciudad."
          >
            <ReportGrid reports={MAIN_REPORTS} />
            <details className="group/more mt-3">
              <summary className="flex min-h-12 cursor-pointer list-none items-center gap-1.5 text-[15px] font-semibold text-brand-ink [&::-webkit-details-marker]:hidden">
                Ver los {DISTRICT_REPORTS.length} informes por distrito
                <Icon
                  icon={ArrowDown01Icon}
                  size={17}
                  className="transition-transform duration-300 ease-spring group-open/more:rotate-180"
                />
              </summary>
              <div className="pt-2">
                <ReportGrid reports={DISTRICT_REPORTS} />
              </div>
            </details>
          </Block>
          <Block
            id="notes"
            title="Cómo leer el mapa"
            intro="Lo que cada mapa dice y lo que no dice."
          >
            <div className="gap-4 md:columns-2">
              {TOPICS.map((topic) => (
                <TopicCard key={topic.id} {...topic} />
              ))}
            </div>
          </Block>
          <Block id="credits" title="Mapa y búsqueda">
            <div className="grid gap-4 md:grid-cols-2">
              <section className={`${CARD} p-5`}>
                <h3 className="text-[17px] leading-6 font-semibold">Búsqueda de direcciones</h3>
                <p className="mt-2 text-[15px] leading-5.5 text-pretty">
                  Buscamos las direcciones en OpenStreetMap con el servicio Photon, que recibe el
                  texto que escribes. Muchas calles del Perú no tienen números ahí: si falta tu
                  casa, busca la calle y toca el mapa.
                </p>
              </section>
              <section className={`${CARD} p-5`}>
                <h3 className="text-[17px] leading-6 font-semibold">Mapa base</h3>
                <p className="mt-2 text-[15px] leading-5.5 text-pretty">
                  Las calles y los nombres de lugares vienen de{' '}
                  <TextLink href="https://www.mapbox.com/about/maps/">© Mapbox</TextLink> y{' '}
                  <TextLink href="https://www.openstreetmap.org/copyright">
                    © OpenStreetMap
                  </TextLink>
                  .
                </p>
              </section>
              <section className={`${CARD} p-5`}>
                <h3 className="text-[17px] leading-6 font-semibold">Límites</h3>
                <p className="mt-2 text-[15px] leading-5.5 text-pretty">
                  Los límites de departamentos, provincias y distritos son de INEI, de 2024, y los{' '}
                  <TextLink href={BOUNDARIES_URL}>publica INGEMMET</TextLink>.
                </p>
              </section>
            </div>
          </Block>
          <Block id="permissions" title="Permisos y créditos">
            <section
              className={`${CARD} max-w-3xl space-y-3 p-5 text-[15px] leading-5.5 text-pretty`}
            >
              <p>
                Los datos son de las instituciones que los publican. Riesgo Perú no tiene relación
                con ninguna de ellas.
              </p>
              <p>Sobre los datos de SENAMHI: «{SENAMHI_LEGEND}»</p>
              <p>
                No encontramos una licencia publicada para todas las fuentes. Si eres autor de un
                dato o ves un error,{' '}
                <TextLink href={AUTHOR.url}>escríbele a {AUTHOR.name} en X</TextLink>.
              </p>
            </section>
          </Block>
        </main>
      </div>
    </PageTransition>
  )
}

export default SourcesPage
