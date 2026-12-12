'use client'

import { Location01Icon, MapsIcon, TsunamiIcon } from '@hugeicons/core-free-icons'
import { LevelBreakdown } from '@/components/level-breakdown'
import { countMarkers, describeTsunami, placeStatus } from '@/lib/hazard-copy'
import { isHazardLevel, SCALES } from '@/lib/hazard-levels'
import { HAZARD_LABELS, hasZones, type HazardId } from '@/lib/hazards'
import { useMapStore } from '@/lib/map-store'
import type { PlaceHazard, PlaceProfile } from '@/lib/places'
import { Fact } from './fact'
import { HazardRow, OtherHazards } from './other-hazards'
import { PanelFooter } from './panel-footer'
import { PanelHeader } from './panel-header'
import { SourceNote } from './source-note'

const Levels = ({ hazard, levels }: { hazard: HazardId; levels: PlaceHazard['levels'] }) => {
  if (!hasZones(hazard)) return null
  return (
    <section className="mt-5 mb-5">
      <h2 className="mb-3 text-base font-medium">{SCALES[hazard].caption}</h2>
      {levels ? (
        <LevelBreakdown hazard={hazard} summary={levels} />
      ) : (
        <p className="text-base text-pretty text-muted-foreground">
          Sin datos. INGEMMET casi no marcó zonas aquí. Que falte el dato no significa que sea
          seguro.
        </p>
      )}
    </section>
  )
}

const FaultCount = ({ hazard, count }: { hazard: HazardId; count: number }) =>
  hasZones(hazard) ? null : (
    <p className="mt-4 mb-5 text-lg font-semibold">{countMarkers(hazard, count)}</p>
  )

export const PlacePanel = ({ place }: { place: PlaceProfile }) => {
  const hazard = useMapStore((state) => state.hazard)
  const { levels, markers, tsunami } = place.hazards[hazard]
  const markerCount = hasZones(hazard) && markers ? countMarkers(hazard, markers) : null
  return (
    <div>
      <div key={`${place.code}-${hazard}`} className="stagger">
        <PanelHeader title={place.name} detail={place.detail} />
        <Levels hazard={hazard} levels={levels} />
        <FaultCount hazard={hazard} count={markers ?? 0} />
        {isHazardLevel(tsunami) && (
          <Fact icon={TsunamiIcon} title={describeTsunami(tsunami).title}>
            {describeTsunami(tsunami).body}
          </Fact>
        )}
        {markerCount && (
          <Fact icon={MapsIcon} title={markerCount}>
            Están marcados en el mapa.
          </Fact>
        )}
        <Fact icon={Location01Icon} title="¿Y tu casa?">
          Toca el mapa o busca tu dirección para ver un punto exacto.
        </Fact>
      </div>
      <OtherHazards title="Otros peligros aquí">
        {(id) => <HazardRow key={id} id={id} status={placeStatus(id, place.hazards[id])} />}
      </OtherHazards>
      <SourceNote />
      <PanelFooter title={place.name} detail={HAZARD_LABELS[hazard]} />
    </div>
  )
}
