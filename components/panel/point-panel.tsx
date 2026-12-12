'use client'

import { InformationCircleIcon, Location01Icon, TsunamiIcon } from '@hugeicons/core-free-icons'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { useDistrict, useHazardAnswer } from '@/hooks/use-point-answer'
import {
  answerStatus,
  describeDistrict,
  describeHazard,
  describeMarker,
  describeTsunami,
} from '@/lib/hazard-copy'
import { HAZARD_LABELS, type HazardId } from '@/lib/hazards'
import { loadPlaceProfile } from '@/lib/load-places'
import { useMapStore } from '@/lib/map-store'
import type { District, HazardAnswer } from '@/lib/point-query'
import type { LngLat } from '@/lib/url-state'
import { Fact } from './fact'
import { HazardRow, OtherHazards } from './other-hazards'
import { PanelFooter } from './panel-footer'
import { PanelHeader } from './panel-header'
import { SourceNote } from './source-note'

const Loading = () => (
  <div role="status" className="animate-pulse space-y-3 py-1 pb-6">
    <span className="sr-only">Consultando este punto</span>
    <div className="h-8 w-4/5 rounded-lg bg-secondary" />
    <div className="h-5 w-3/5 rounded-lg bg-secondary" />
    <div className="h-24 rounded-xl bg-secondary" />
  </div>
)

const Failure = ({ onRetry }: { onRetry: () => void }) => (
  <div role="alert" className="pb-5">
    <PanelHeader title="No pudimos consultar este punto" detail="Revisa tu conexión." />
    <Button variant="secondary" onClick={onRetry} className="mt-4 w-full">
      Reintentar
    </Button>
  </div>
)

const DistrictButton = ({ code, name }: District) => {
  const selectPlace = useMapStore((state) => state.selectPlace)
  const showDistrict = () => loadPlaceProfile(code).then(selectPlace, () => undefined)
  return (
    <Button variant="tertiary" onClick={() => void showDistrict()} className="my-4 w-full">
      <span className="truncate">Ver todo {name}</span>
    </Button>
  )
}

const PointHazardRow = ({ id, point }: { id: HazardId; point: LngLat }) => {
  const { data, isError } = useHazardAnswer(id, point)
  const waiting = { text: isError ? 'No se pudo consultar' : 'Consultando', level: null }
  return <HazardRow id={id} status={data ? answerStatus(id, data) : waiting} />
}

const OutsidePeru = () => (
  <div className="pb-5">
    <PanelHeader title="Este punto está fuera del Perú" detail="Toca un punto dentro del país." />
  </div>
)

type AnswerProps = { point: LngLat; district: District; answer: HazardAnswer }

const Answer = ({ point, district, answer }: AnswerProps) => {
  const hazard = useMapStore((state) => state.hazard)
  const address = useMapStore((state) => state.address)
  const { title, body } = describeHazard(hazard, answer)
  const marker = answer.zone && describeMarker(hazard, answer)
  const tsunami = answer.overlayLevel && describeTsunami(answer.overlayLevel)
  const place = describeDistrict(district)
  return (
    <div>
      <div key={hazard} className="stagger">
        <PanelHeader
          title={title}
          detail={address ? `${address}. ${place}` : place}
          level={answer.zone?.kind === 'level' ? answer.zone.level : null}
        />
        <DistrictButton {...district} />
        <Fact icon={InformationCircleIcon} title="Qué significa">
          {body}
        </Fact>
        {tsunami && (
          <Fact icon={TsunamiIcon} title={tsunami.title}>
            {tsunami.body}
          </Fact>
        )}
        {marker && (
          <Fact icon={Location01Icon} title={marker.title}>
            {marker.body}
          </Fact>
        )}
      </div>
      <OtherHazards title="Otros peligros en este punto">
        {(id) => <PointHazardRow key={id} id={id} point={point} />}
      </OtherHazards>
      <SourceNote />
      <PanelFooter title={district.name} detail={HAZARD_LABELS[hazard]} />
    </div>
  )
}

export const PointPanel = ({ point }: { point: LngLat }) => {
  const hazard = useMapStore((state) => state.hazard)
  const district = useDistrict(point)
  const answer = useHazardAnswer(hazard, point)
  const startMap = useMapStore((state) => state.startMap)
  const settled = [district, answer].every(
    ({ isPending, failureCount }) => !isPending || failureCount > 0,
  )

  useEffect(() => {
    if (settled) startMap()
  }, [settled, startMap])

  if (district.data === null) return <OutsidePeru />
  if (district.data && answer.data)
    return <Answer point={point} district={district.data} answer={answer.data} />
  const retry = () => void Promise.all([district.refetch(), answer.refetch()])
  return district.isError || answer.isError ? <Failure onRetry={retry} /> : <Loading />
}
