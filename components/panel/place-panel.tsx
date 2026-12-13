'use client'

import { Home03Icon } from '@hugeicons/core-free-icons'
import { LevelBreakdown } from '@/components/level-breakdown'
import { formatCount } from '@/lib/format'
import { countStat, describePlace, placeShare, placeStatus } from '@/lib/layer-copy'
import {
  isZoned,
  LAYERS,
  NEARBY_LAYERS,
  SUMMARY_LAYERS,
  withoutLayer,
  type LayerId,
  type ZonedLayerId,
} from '@/lib/layers'
import { mainLevel, type LevelSummary } from '@/lib/level-summary'
import { useMapStore } from '@/lib/map-store'
import type { PlaceLayer, PlaceProfile } from '@/lib/places'
import { placeReports } from '@/lib/reports'
import { Disclaimer, Reports, SourceNote, Sources } from './evidence'
import { Fact } from './fact'
import { LayerRow } from './layer-row'
import { PanelBody } from './panel-body'
import { PanelFooter } from './panel-footer'
import { PanelHeader } from './panel-header'
import { PanelSection } from './panel-section'
import { StatTile, StatTiles } from './stats'
import { VerdictCard } from './verdict'

type SharesProps = Pick<PlaceLayer, 'missing' | 'blocks'> & {
  layer: ZonedLayerId
  levels: LevelSummary
}

const Shares = ({ layer, levels, missing, blocks }: SharesProps) => {
  const { value, label } = placeShare(layer, levels, missing?.share)
  return (
    <VerdictCard layer={layer} level={mainLevel(levels, missing?.share)}>
      <p className="text-[30px] leading-8 font-bold md:text-[34px] md:leading-9 tracking-tight tabular-nums">
        {value}
      </p>
      <p className="mt-1 mb-4 text-[15px] leading-5 font-medium text-pretty">{label}</p>
      <LevelBreakdown layer={layer} summary={levels} missing={missing} />
      {blocks && (
        <p className="mt-3.5 text-[13px] text-foreground/75">
          Contamos {formatCount(blocks)} manzanas con estudio.
        </p>
      )}
    </VerdictCard>
  )
}

const NO_LEVELS = {
  title: 'Sin datos',
  body: 'INGEMMET casi no marcó zonas aquí. Que falte el dato no significa que sea seguro.',
}

const Summary = ({ layer, summary }: { layer: LayerId; summary: PlaceLayer }) => {
  const { levels, level, missing, blocks } = summary
  if (isZoned(layer) && levels)
    return <Shares layer={layer} levels={levels} missing={missing} blocks={blocks} />
  const copy = levels === null ? NO_LEVELS : describePlace(layer, summary)
  return (
    copy && (
      <VerdictCard layer={layer} level={level}>
        <h2 className="text-[22px] leading-7 font-bold tracking-tight text-balance">
          {copy.title}
        </h2>
        {copy.body && <p className="mt-2 text-[15px] leading-5.5 text-pretty">{copy.body}</p>}
      </VerdictCard>
    )
  )
}

export const PlacePanel = ({ place }: { place: PlaceProfile }) => {
  const layer = useMapStore((state) => state.layer)
  return (
    <>
      <PanelHeader>
        <h1 className="text-xl leading-6 font-bold tracking-tight text-balance">{place.name}</h1>
        <p className="text-[13px] leading-4.5 text-pretty text-muted-foreground">
          {LAYERS[layer].label}. {place.detail}
        </p>
      </PanelHeader>
      <PanelBody
        key={`${place.code}-${layer}`}
        className="max-md:group-data-[size=peek]/sheet:hidden"
      >
        <div className="stagger">
          <Summary layer={layer} summary={place.layers[layer]} />
          <Fact icon={Home03Icon} title="¿Y tu casa?">
            Toca el mapa o busca tu dirección para ver{' '}
            {isZoned(layer) ? 'el nivel de esa zona' : 'qué hay cerca'}.
          </Fact>
          <SourceNote />
          <Reports reports={placeReports(layer, place.code)} />
          <PanelSection title="Otros peligros en este lugar">
            <ul>
              {withoutLayer(SUMMARY_LAYERS, layer).map((id) => (
                <LayerRow key={id} id={id} status={placeStatus(id, place.layers[id])} />
              ))}
            </ul>
          </PanelSection>
          <PanelSection title="Registrado aquí">
            <StatTiles>
              {withoutLayer(NEARBY_LAYERS, layer).map((id) => (
                <StatTile key={id} layer={id} stat={countStat(id, place.layers[id].count ?? 0)} />
              ))}
            </StatTiles>
          </PanelSection>
          <Sources />
          <Disclaimer />
        </div>
      </PanelBody>
      <PanelFooter />
    </>
  )
}
