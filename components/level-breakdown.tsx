import { levelLabel, SCALES } from '@/lib/hazard-levels'
import { describeMissing } from '@/lib/layer-copy'
import { toneOf, type ZonedLayerId } from '@/lib/layers'
import {
  formatPercent,
  levelShares,
  unmarkedWithData,
  type LevelSummary,
} from '@/lib/level-summary'
import type { MissingData } from '@/lib/places'
import { LevelMeter } from './level-meter'

type EmptyRowProps = { mark: string; label: string; share: number }

const EmptyRow = ({ mark, label, share }: EmptyRowProps) => (
  <div className="flex items-center gap-2.5 text-[15px] text-muted-foreground">
    <span aria-hidden="true" className={`h-3 w-5 ${mark}`} />
    <dt className="flex-1">{label}</dt>
    <dd className="font-semibold tabular-nums">{formatPercent(share)}</dd>
  </div>
)

type LevelBreakdownProps = { layer: ZonedLayerId; summary: LevelSummary; missing?: MissingData }

export const LevelBreakdown = ({ layer, summary, missing }: LevelBreakdownProps) => {
  const levels = levelShares(summary)
  const unmarked = unmarkedWithData(summary, missing?.share ?? 0)
  return (
    <div data-tone={toneOf(layer)}>
      <div aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-foreground/12">
        <div className="flex h-full animate-unroll">
          {levels.map(({ level, share }) => (
            <span key={level} style={{ width: `${share}%`, background: `var(--level-${level})` }} />
          ))}
        </div>
      </div>
      <dl className="mt-3 space-y-2">
        {levels.toReversed().map(({ level, share }) => (
          <div key={level} className="flex items-center gap-2.5 text-[15px]">
            <LevelMeter layer={layer} level={level} className="h-3.5 w-5" />
            <dt className="flex-1">{levelLabel(layer, level)}</dt>
            <dd className="font-semibold tabular-nums">{formatPercent(share)}</dd>
          </div>
        ))}
        {unmarked > 0 && (
          <EmptyRow
            mark="rounded-full bg-foreground/12"
            label={SCALES[layer].unmarked}
            share={unmarked}
          />
        )}
        {missing && (
          <EmptyRow
            mark="rounded-[3px] border border-muted-foreground bg-hatch"
            label="Sin datos"
            share={missing.share}
          />
        )}
      </dl>
      {missing && (
        <p className="mt-3.5 text-[13px] leading-4.5 text-pretty text-foreground/75">
          {describeMissing(layer, missing)}
        </p>
      )}
    </div>
  )
}
