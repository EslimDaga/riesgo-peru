'use client'

import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  LinkSquare01Icon,
} from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { useState } from 'react'
import { useMarkerDetails } from '@/hooks/use-point-answer'
import type { NearbyMarker } from '@/lib/point-query'
import { describeRecord, type RecordCopy } from '@/lib/record-copy'
import { Icon } from './ui/icon'
import { ScrollArea } from './ui/scroll-area'

type IconButtonProps = {
  icon: IconSvgElement
  label: string
  disabled?: boolean
  onClick: () => void
}

const IconButton = ({ icon, label, ...props }: IconButtonProps) => (
  <button
    type="button"
    aria-label={label}
    className="grid size-11 shrink-0 place-items-center rounded-full transition-[scale,background-color] duration-200 ease-spring hover:bg-secondary active:scale-90 disabled:pointer-events-none disabled:opacity-35"
    {...props}
  >
    <Icon icon={icon} size={18} />
  </button>
)

type PagerProps = { index: number; count: number; onChange: (index: number) => void }

const Pager = ({ index, count, onChange }: PagerProps) => (
  <div className="flex items-center justify-between border-b py-0.5 pr-1.5 pl-5">
    <p aria-live="polite" className="text-[13px] font-medium text-muted-foreground">
      {index + 1} de {count} en este punto
    </p>
    <div className="flex">
      <IconButton
        icon={ArrowLeft01Icon}
        label="Caso anterior"
        disabled={index === 0}
        onClick={() => onChange(index - 1)}
      />
      <IconButton
        icon={ArrowRight01Icon}
        label="Caso siguiente"
        disabled={index === count - 1}
        onClick={() => onChange(index + 1)}
      />
    </div>
  </div>
)

const Facts = ({ facts }: Pick<RecordCopy, 'facts'>) => (
  <dl className="space-y-2.5">
    {facts.map(({ label, text }) => (
      <div key={label}>
        <dt className="text-[13px] text-muted-foreground">{label}</dt>
        <dd className="text-sm text-pretty">{text}</dd>
      </div>
    ))}
  </dl>
)

const Loading = () => (
  <div role="status" className="animate-pulse space-y-2 pb-1">
    <span className="sr-only">Cargando los detalles</span>
    <div className="h-4 w-full rounded bg-secondary" />
    <div className="h-4 w-11/12 rounded bg-secondary" />
    <div className="h-4 w-2/3 rounded bg-secondary" />
  </div>
)

const Source = ({ source, link }: Pick<RecordCopy, 'source' | 'link'>) => (
  <div className="flex min-h-11 items-center justify-between gap-3 border-t px-5 py-1">
    <p className="text-[13px] text-muted-foreground">Fuente: {source}</p>
    {link && (
      <a
        href={link.url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-brand-ink underline-offset-4 hover:underline"
      >
        {link.label}
        <Icon icon={LinkSquare01Icon} size={15} />
      </a>
    )}
  </div>
)

type RecordCardProps = { markers: readonly NearbyMarker[]; onClose?: () => void }

export const RecordCard = ({ markers, onClose }: RecordCardProps) => {
  const [index, setIndex] = useState(0)
  const marker = markers[index]
  const { data, isPending } = useMarkerDetails(marker)
  if (!marker) return null
  const { title, sector, place, body, facts, source, link } = describeRecord({
    ...marker,
    details: data ?? marker.details,
  })
  return (
    <section aria-label="Detalle del punto" className="flex min-h-0 flex-col">
      {markers.length > 1 && <Pager index={index} count={markers.length} onChange={setIndex} />}
      <div className="flex items-start justify-between gap-2 pt-3.5 pr-1.5 pl-5">
        <div className="min-w-0 pb-3">
          <h2 className="text-lg leading-6 font-semibold text-balance">{title}</h2>
          {sector && <p className="mt-0.5 text-sm font-medium">{sector}</p>}
          {place && <p className="mt-0.5 text-sm text-muted-foreground">{place}</p>}
        </div>
        {onClose && (
          <div className="-mt-2">
            <IconButton icon={Cancel01Icon} label="Cerrar el detalle" onClick={onClose} />
          </div>
        )}
      </div>
      <ScrollArea key={index} className="pb-4 [--scroll-inset:1.25rem]">
        {isPending ? (
          <Loading />
        ) : (
          <>
            {body && <p className="text-sm text-pretty not-last:mb-2.5">{body}</p>}
            <Facts facts={facts} />
          </>
        )}
      </ScrollArea>
      <Source source={source} link={link} />
    </section>
  )
}
