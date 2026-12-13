'use client'

import { Layers01Icon, Location01Icon } from '@hugeicons/core-free-icons'
import { useEffect } from 'react'
import { RecordCard } from '@/components/record-card'
import { Button } from '@/components/ui/button'
import { useDistrict, useLayerAnswer } from '@/hooks/use-point-answer'
import {
  answerLevel,
  answerStatus,
  damageStats,
  describeBlock,
  describeLayer,
  describeLocation,
  describeNearest,
  describeSoil,
  hasAnswerOutside,
  nearbyStat,
} from '@/lib/layer-copy'
import {
  LAYERS,
  NEARBY_LAYERS,
  SUMMARY_LAYERS,
  withoutLayer,
  type ZonedLayerId,
} from '@/lib/layers'
import { loadPlaceProfile } from '@/lib/load-places'
import { useMapStore } from '@/lib/map-store'
import type { District, LayerAnswer } from '@/lib/point-query'
import { answerReports } from '@/lib/reports'
import type { LngLat } from '@/lib/url-state'
import { Disclaimer, Reports, SourceNote, Sources } from './evidence'
import { Fact } from './fact'
import { LayerRow } from './layer-row'
import { PanelBody } from './panel-body'
import { PanelFooter } from './panel-footer'
import { PanelHeader } from './panel-header'
import { PanelSection } from './panel-section'
import { StatTile, StatTiles, VerdictStats } from './stats'
import { Verdict } from './verdict'

const Location = ({ children }: { children: string }) => {
  const layer = useMapStore((state) => state.layer)
  return (
    <>
      <p className="truncate text-[13px] leading-4.5 text-muted-foreground">
        {LAYERS[layer].label}
      </p>
      <p className="line-clamp-2 text-[15px] leading-5 font-semibold">{children}</p>
    </>
  )
}

const Loading = () => (
  <div role="status" className="animate-pulse space-y-3.5 px-5 pb-6 md:px-6 md:pt-5">
    <span className="sr-only">Consultando este punto</span>
    <div className="flex items-center gap-3">
      <div className="size-12 rounded-full bg-secondary" />
      <div className="h-5 w-3/5 rounded-lg bg-secondary" />
    </div>
    <div className="h-52 rounded-3xl bg-secondary" />
    <div className="h-25 rounded-2xl bg-secondary" />
  </div>
)

const Message = ({
  title,
  body,
  onRetry,
}: {
  title: string
  body: string
  onRetry?: () => void
}) => {
  const layer = useMapStore((state) => state.layer)
  return (
    <div role={onRetry && 'alert'}>
      <PanelHeader>
        <Location>Punto en el mapa</Location>
      </PanelHeader>
      <div className="px-5 pb-5 md:px-6">
        <Verdict layer={layer} title={title} body={body}>
          {onRetry && (
            <Button onClick={onRetry} className="mt-4 w-full">
              Reintentar
            </Button>
          )}
        </Verdict>
      </div>
    </div>
  )
}

const DistrictButton = ({ code }: District) => {
  const selectPlace = useMapStore((state) => state.selectPlace)
  const showDistrict = () => loadPlaceProfile(code).then(selectPlace, () => undefined)
  return (
    <Button
      variant="tertiary"
      size="compact"
      onClick={() => void showDistrict()}
      className="flex-1"
    >
      Ver el distrito
    </Button>
  )
}

type PointItemProps<T> = { id: T; point: LngLat }

const PointLayerRow = ({ id, point }: PointItemProps<ZonedLayerId>) => {
  const { data, isError } = useLayerAnswer(id, point)
  const waiting = { text: isError ? 'No se pudo consultar' : 'Consultando', level: null }
  return <LayerRow id={id} status={data ? answerStatus(id, data) : waiting} />
}

const NearbyTile = ({ id, point }: PointItemProps<(typeof NEARBY_LAYERS)[number]>) => {
  const { data } = useLayerAnswer(id, point)
  return (
    <StatTile layer={id} stat={data ? nearbyStat(id, data) : { value: '…', label: 'Midiendo' }} />
  )
}

const Surroundings = ({ point }: { point: LngLat }) => {
  const layer = useMapStore((state) => state.layer)
  return (
    <>
      <PanelSection title="Otros peligros en este punto">
        <ul>
          {withoutLayer(SUMMARY_LAYERS, layer).map((id) => (
            <PointLayerRow key={id} id={id} point={point} />
          ))}
        </ul>
      </PanelSection>
      <PanelSection title="Lo más cercano">
        <StatTiles>
          {withoutLayer(NEARBY_LAYERS, layer).map((id) => (
            <NearbyTile key={id} id={id} point={point} />
          ))}
        </StatTiles>
      </PanelSection>
    </>
  )
}

type AnswerProps = { point: LngLat; district: District | null; answer: LayerAnswer }

const PointVerdict = ({ answer }: Pick<AnswerProps, 'answer'>) => {
  const layer = useMapStore((state) => state.layer)
  const level = answerLevel(answer)
  return (
    <Verdict layer={layer} level={level} {...describeLayer(layer, answer)}>
      {level && answer.block && <VerdictStats stats={damageStats(level, answer.block)} />}
    </Verdict>
  )
}

const PointFacts = ({ answer }: Pick<AnswerProps, 'answer'>) => {
  const layer = useMapStore((state) => state.layer)
  const soil = answer.soil && describeSoil(answer.soil)
  const place = answer.block ? describeBlock(answer.block) : describeNearest(layer, answer)
  return (
    <div>
      {soil && (
        <Fact icon={Layers01Icon} title={soil.title}>
          {soil.body}
        </Fact>
      )}
      {place && (
        <Fact icon={Location01Icon} title={place.title}>
          {place.body}
        </Fact>
      )}
    </div>
  )
}

const Answer = ({ point, district, answer }: AnswerProps) => {
  const layer = useMapStore((state) => state.layer)
  const address = useMapStore((state) => state.address)
  const place = describeLocation(district)
  return (
    <>
      <PanelHeader>
        <Location>{address ? `${address}. ${place}` : place}</Location>
      </PanelHeader>
      <PanelBody
        key={`${point.lng}-${point.lat}-${layer}`}
        className="max-md:group-data-[size=peek]/sheet:hidden"
      >
        <div className="stagger">
          <PointVerdict answer={answer} />
          {answer.touched.length > 0 && (
            <div className="mt-4 rounded-2xl border lg:hidden">
              <RecordCard markers={answer.touched} />
            </div>
          )}
          <PointFacts answer={answer} />
          <SourceNote />
          <Reports reports={answerReports(layer, answer)} />
          {district && <Surroundings point={point} />}
          <Sources />
          <Disclaimer />
        </div>
      </PanelBody>
      <PanelFooter>{district && <DistrictButton {...district} />}</PanelFooter>
    </>
  )
}

export const PointPanel = ({ point }: { point: LngLat }) => {
  const layer = useMapStore((state) => state.layer)
  const district = useDistrict(point)
  const answer = useLayerAnswer(layer, point)
  const startMap = useMapStore((state) => state.startMap)
  const settled = [district, answer].every(
    ({ isPending, failureCount }) => !isPending || failureCount > 0,
  )

  useEffect(() => {
    if (settled) startMap()
  }, [settled, startMap])

  if (district.data === null && answer.data && !hasAnswerOutside(layer, answer.data))
    return <Message title="Este punto está fuera del Perú" body="Toca un punto dentro del país." />
  if (district.data !== undefined && answer.data)
    return <Answer point={point} district={district.data} answer={answer.data} />
  const retry = () => void Promise.all([district.refetch(), answer.refetch()])
  return district.isError || answer.isError ? (
    <Message title="No pudimos consultar este punto" body="Revisa tu conexión." onRetry={retry} />
  ) : (
    <Loading />
  )
}
