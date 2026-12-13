import { levelLabel, SCALES } from '@/lib/hazard-levels'
import { toneOf, type ZonedLayerId } from '@/lib/layers'
import { formatPercent, levelShares, unmarkedShare, type LevelSummary } from '@/lib/level-summary'
import { LevelMeter } from './level-meter'

type LevelBreakdownProps = { layer: ZonedLayerId; summary: LevelSummary }

export const LevelBreakdown = ({ layer, summary }: LevelBreakdownProps) => {
  const levels = levelShares(summary)
  const unmarked = unmarkedShare(summary)
  return (
    <div data-tone={toneOf(layer)}>
      <div aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-secondary">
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
          <div className="flex items-center gap-2.5 text-[15px] text-muted-foreground">
            <span aria-hidden="true" className="h-3 w-5 rounded-full bg-secondary" />
            <dt className="flex-1">{SCALES[layer].unmarked}</dt>
            <dd className="font-semibold tabular-nums">{formatPercent(unmarked)}</dd>
          </div>
        )}
      </dl>
    </div>
  )
}
