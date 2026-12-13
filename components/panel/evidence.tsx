'use client'

import { ArrowDown01Icon, CheckmarkBadge01Icon, LinkSquare01Icon } from '@hugeicons/core-free-icons'
import Image from 'next/image'
import { useManifest } from '@/components/app-providers'
import { Icon } from '@/components/ui/icon'
import { formatDate, joinNames } from '@/lib/format'
import type { DataSource } from '@/lib/manifest'
import { oldestDownload, producersOf, sourcesOf } from '@/lib/manifest-sources'
import { useMapStore } from '@/lib/map-store'
import { coverUrl, reportUrl, type Report } from '@/lib/reports'
import { PanelSection } from './panel-section'

const COVER = { width: 72, height: 102 }
const OPEN_SOURCES = 3
const SOURCES_ID = 'panel-sources'

const ReportCard = ({ report }: { report: Report }) => (
  <a
    href={reportUrl(report)}
    target="_blank"
    rel="noreferrer"
    className="group flex gap-4 rounded-2xl border p-3 transition-[scale,background-color] duration-200 ease-spring hover:bg-secondary active:scale-[0.985]"
  >
    <Image
      src={coverUrl(report)}
      alt=""
      {...COVER}
      unoptimized
      className="h-25.5 w-18 shrink-0 rounded-md border bg-secondary object-cover object-top"
    />
    <span className="flex min-w-0 flex-col">
      <span className="text-sm leading-4.5 font-semibold text-pretty">{report.title}</span>
      <span className="mt-1 text-[13px] leading-4.5 text-muted-foreground">
        {report.author}. Publicado en {report.year}
      </span>
      <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-brand-ink underline-offset-4 group-hover:underline">
        Ver el informe
        <Icon icon={LinkSquare01Icon} size={15} />
      </span>
    </span>
  </a>
)

const SourceLink = ({ title, producer, sourceUrl, retrievedAt }: DataSource) => (
  <li className="border-b last:border-b-0">
    <a
      href={sourceUrl}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-14 items-center gap-3 px-3.5 py-2 transition-colors duration-150 hover:bg-secondary"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-5 font-medium text-pretty">{title}</span>
        <span className="block text-[13px] leading-4.5 text-muted-foreground">
          {producer}. Descargado el {formatDate(retrievedAt)}
        </span>
      </span>
      <Icon icon={LinkSquare01Icon} size={16} className="shrink-0 text-brand-ink" />
    </a>
  </li>
)

export const SourceLinks = ({ sources }: { sources: readonly DataSource[] }) => (
  <ul className="overflow-hidden rounded-2xl border">
    {sources.map((source) => (
      <SourceLink key={source.id} {...source} />
    ))}
  </ul>
)

const MoreSources = ({ sources }: { sources: readonly DataSource[] }) => (
  <details className="group/more">
    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-brand-ink [&::-webkit-details-marker]:hidden">
      Ver {sources.length} fuentes más
      <Icon
        icon={ArrowDown01Icon}
        size={16}
        className="transition-transform duration-300 ease-spring group-open/more:rotate-180"
      />
    </summary>
    <SourceLinks sources={sources} />
  </details>
)

const showSources = () =>
  document.getElementById(SOURCES_ID)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

export const SourceNote = () => {
  const manifest = useManifest()
  const layer = useMapStore((state) => state.layer)
  return (
    <button
      type="button"
      onClick={showSources}
      className="mt-4 flex min-h-12 w-full items-center gap-2.5 rounded-2xl bg-secondary px-3.5 py-2 text-left transition-colors duration-150 hover:bg-border"
    >
      <Icon icon={CheckmarkBadge01Icon} size={20} className="shrink-0 text-brand-ink" />
      <span className="min-w-0 flex-1 text-sm leading-5 text-pretty">
        Datos de {joinNames(producersOf(manifest, layer))}, descargados el{' '}
        {formatDate(oldestDownload(manifest, layer))}
      </span>
      <span className="shrink-0 text-sm font-semibold text-brand-ink">Ver fuentes</span>
    </button>
  )
}

export const Reports = ({ reports }: { reports: readonly Report[] }) =>
  reports.length > 0 && (
    <PanelSection title={reports.length > 1 ? 'Informes originales' : 'Informe original'}>
      <div className="space-y-2.5">
        {reports.map((report) => (
          <ReportCard key={report.id} report={report} />
        ))}
      </div>
    </PanelSection>
  )

export const Sources = () => {
  const manifest = useManifest()
  const layer = useMapStore((state) => state.layer)
  const sources = sourcesOf(manifest, layer)
  const open = sources.length > OPEN_SOURCES + 1 ? OPEN_SOURCES : sources.length
  return (
    <PanelSection id={SOURCES_ID} title="Compruébalo en la fuente">
      <SourceLinks sources={sources.slice(0, open)} />
      {open < sources.length && <MoreSources sources={sources.slice(open)} />}
    </PanelSection>
  )
}

export const Disclaimer = () => (
  <div className="space-y-1.5 pt-5 pb-5 text-[13px] text-pretty text-muted-foreground">
    <p>
      Sitio no oficial. Para evaluar tu vivienda, pregunta en el área de Gestión del Riesgo de
      Desastres de tu municipalidad.
    </p>
    <p>Mapa: © Mapbox © OpenStreetMap.</p>
  </div>
)
