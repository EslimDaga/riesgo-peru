import { clsx } from 'cn/lite'
import type { ReactNode } from 'react'
import { LevelScale } from '@/components/level-scale'
import type { HazardLevel } from '@/lib/hazard-levels'
import { isZoned, toneOf, type LayerId } from '@/lib/layers'

type VerdictCardProps = { layer: LayerId; level?: HazardLevel | null; children: ReactNode }

export const VerdictCard = ({ layer, level = null, children }: VerdictCardProps) => (
  <div
    data-tone={toneOf(layer)}
    style={level ? { '--verdict': `var(--level-${level})` } : undefined}
    className={clsx('rounded-3xl p-4 md:p-5', level ? 'bg-verdict' : 'bg-secondary')}
  >
    {children}
  </div>
)

type VerdictProps = VerdictCardProps & { title: string; body: string }

export const Verdict = ({ layer, level = null, title, body, children }: VerdictProps) => (
  <VerdictCard layer={layer} level={level}>
    <h1 className="text-[23px] leading-7 font-bold md:text-[27px] md:leading-8 tracking-tight text-balance">
      {title}
    </h1>
    {level && isZoned(layer) && <LevelScale layer={layer} level={level} />}
    {body && <p className="mt-3 text-[15px] leading-5.5 text-pretty">{body}</p>}
    {children}
  </VerdictCard>
)
