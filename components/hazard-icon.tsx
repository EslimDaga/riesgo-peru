import {
  CloudAngledRainIcon,
  MountainIcon,
  Pulse01Icon,
  SnowIcon,
  WavesIcon,
} from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { Icon } from '@/components/ui/icon'
import type { HazardId } from '@/lib/hazards'

const drawIcon = (...paths: string[]): IconSvgElement =>
  paths.map((d) => [
    'path',
    { d, key: d, stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' },
  ])

const VolcanoIcon = drawIcon(
  'm3 20 6-9h6l6 9Z',
  'M9 11c1 1.600 2 1.600 3 .4 1 1.200 2 1.200 3-.4',
  'M12 7V3M8.500 6 7 4M15.500 6 17 4',
)

const FaultIcon = drawIcon('M2 9h7l2-6', 'M22 14h-7l-4 7', 'm13 3-4 18', 'M2 14h6M16 9h6')

const ICONS: Record<HazardId, IconSvgElement> = {
  flood: WavesIcon,
  landslide: MountainIcon,
  earthquake: Pulse01Icon,
  fault: FaultIcon,
  volcano: VolcanoIcon,
  cold: SnowIcon,
  rain: CloudAngledRainIcon,
}

export const HazardIcon = ({ id, size = 22 }: { id: HazardId; size?: number }) => (
  <Icon icon={ICONS[id]} size={size} />
)
