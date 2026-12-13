'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { useManifest } from '@/components/app-providers'
import { NAV_FORWARD } from '@/components/page-transition'
import { SourceLinks } from '@/components/panel/evidence'
import { Modal } from '@/components/ui/modal'
import { formatLimaTime } from '@/lib/format'
import { levelLabel, levelsOf, SCALES } from '@/lib/hazard-levels'
import { legendNote, levelNote } from '@/lib/layer-copy'
import { isZoned, LAYERS, type ZonedLayerId } from '@/lib/layers'
import { sourcesOf } from '@/lib/manifest-sources'
import { useMapStore } from '@/lib/map-store'
import { keysOf, SOIL_KEYS, Swatch, type Key } from './legend'
import { LevelMeter } from './level-meter'

const CREDITS = [
  { label: '© Mapbox', href: 'https://www.mapbox.com/about/maps/' },
  { label: '© OpenStreetMap', href: 'https://www.openstreetmap.org/copyright' },
  { label: 'Mejorar este mapa', href: 'https://www.mapbox.com/map-feedback/' },
]

type GuideRowProps = { mark: ReactNode; label: string; detail?: string | null }

const GuideRow = ({ mark, label, detail }: GuideRowProps) => (
  <li className="flex min-h-12 items-center gap-3 border-b px-3.5 py-2 last:border-b-0">
    <span className="grid w-7 shrink-0 place-items-center">{mark}</span>
    <span className="min-w-0">
      <span className="block text-[15px] leading-5 font-semibold">{label}</span>
      {detail && (
        <span className="block text-[13px] leading-4.5 text-pretty text-muted-foreground">
          {detail}
        </span>
      )}
    </span>
  </li>
)

const Guide = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="pt-5">
    <h3 className="mb-2 text-base leading-6 font-semibold">{title}</h3>
    <ul className="overflow-hidden rounded-2xl border">{children}</ul>
  </section>
)

const KeyRows = ({ keys }: { keys: readonly Key[] }) =>
  keys.map(({ label, detail, ...swatch }) => (
    <GuideRow key={label} mark={<Swatch {...swatch} />} label={label} detail={detail} />
  ))

const LevelRows = ({ layer }: { layer: ZonedLayerId }) => (
  <>
    {levelsOf(layer).map((level) => (
      <GuideRow
        key={level}
        mark={<LevelMeter layer={layer} level={level} className="h-4 w-5.5" />}
        label={levelLabel(layer, level)}
        detail={levelNote(layer, level)}
      />
    ))}
    <GuideRow
      mark={<span className="h-3.5 w-5 rounded-[3px] border border-dashed border-input" />}
      label="Sin color"
      detail={`${SCALES[layer].unmarked}. No significa que no haya peligro.`}
    />
  </>
)

export const LegendDialog = () => {
  const manifest = useManifest()
  const layer = useMapStore((state) => state.layer)
  const setLegendOpen = useMapStore((state) => state.setLegendOpen)
  const note = legendNote(layer)
  const keys = keysOf(layer)
  return (
    <Modal title="Cómo leer este mapa" onClose={() => setLegendOpen(false)}>
      <div className="pb-5">
        <p className="text-base leading-6 font-semibold">{LAYERS[layer].title}</p>
        {note && <p className="mt-1 text-sm text-pretty text-muted-foreground">{note}</p>}
        {isZoned(layer) && (
          <Guide title="Niveles">
            <LevelRows layer={layer} />
          </Guide>
        )}
        {layer === 'earthquake' && (
          <Guide title="De cerca, el tipo de suelo">
            <KeyRows keys={SOIL_KEYS} />
          </Guide>
        )}
        {keys.length > 0 && (
          <Guide title="Símbolos">
            <KeyRows keys={keys} />
          </Guide>
        )}
        <section className="pt-5">
          <h3 className="mb-2 text-base leading-6 font-semibold">Datos y fecha</h3>
          <SourceLinks sources={sourcesOf(manifest, layer)} />
          <p className="mt-2.5 text-[13px] text-muted-foreground">
            Última actualización del sitio: {formatLimaTime(manifest.updatedAt)}
          </p>
        </section>
        <Link
          href="/sources"
          transitionTypes={NAV_FORWARD}
          className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand-ink underline underline-offset-4"
        >
          Ver todas las fuentes y sus límites
        </Link>
        <p className="mt-2 border-t pt-3.5 text-[13px] text-pretty text-muted-foreground">
          Mapa base:{' '}
          {CREDITS.map(({ label, href }) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="mr-2 underline underline-offset-4"
            >
              {label}
            </a>
          ))}
        </p>
      </div>
    </Modal>
  )
}
