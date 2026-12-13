'use client'

import { ArrowDown01Icon, LinkSquare01Icon } from '@hugeicons/core-free-icons'
import Image from 'next/image'
import { useManifest } from '@/components/app-providers'
import { Icon } from '@/components/ui/icon'
import { formatDate } from '@/lib/format'
import type { DataSource } from '@/lib/manifest'
import { sourcesOf } from '@/lib/manifest-sources'
import { useMapStore } from '@/lib/map-store'
import { coverUrl, reportUrl, type Report } from '@/lib/reports'
import { PanelSection } from './panel-section'

const COVER = { width: 72, height: 102 }
const OPEN_SOURCES = 2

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
  <li>
    <a
      href={sourceUrl}
      target="_blank"
      rel="noreferrer"
      className="-mx-2 flex min-h-13 items-center gap-3 rounded-xl px-2 py-1.5 transition-colors duration-150 hover:bg-secondary"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-5 font-medium">{title}</span>
        <span className="block text-[13px] text-muted-foreground">
          {producer}. Descargado el {formatDate(retrievedAt)}
        </span>
      </span>
      <Icon icon={LinkSquare01Icon} size={16} className="shrink-0 text-brand-ink" />
    </a>
  </li>
)

const SourceLinks = ({ sources }: { sources: readonly DataSource[] }) => (
  <ul>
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

export const Evidence = ({ reports }: { reports: readonly Report[] }) => {
  const manifest = useManifest()
  const layer = useMapStore((state) => state.layer)
  const sources = sourcesOf(manifest, layer)
  const open = sources.length > OPEN_SOURCES + 1 ? OPEN_SOURCES : sources.length
  return (
    <PanelSection title="Compruébalo en la fuente">
      <div className="space-y-2.5">
        {reports.map((report) => (
          <ReportCard key={report.id} report={report} />
        ))}
      </div>
      <div className="pt-1.5">
        <SourceLinks sources={sources.slice(0, open)} />
        {open < sources.length && <MoreSources sources={sources.slice(open)} />}
      </div>
    </PanelSection>
  )
}

export const Disclaimer = () => (
  <p className="pt-5 pb-5 text-[13px] text-pretty text-muted-foreground">
    Sitio no oficial: no reemplaza una evaluación de riesgo. Mapa: © OpenStreetMap.
  </p>
)
