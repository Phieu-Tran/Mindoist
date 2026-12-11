'use client'

import { useEffect, useState } from 'react'
import { useKitI18n } from '../_i18n/i18n'

/**
 * Shared Recharts styling, following how HeroUI Pro themes its Recharts charts:
 * hidden axis and tick lines, muted 11px ticks, faint horizontal dashed grid,
 * dashed cursor for areas, a soft filled cursor for bars, surface-ringed active dots.
 */
export const axisTick = { fill: 'var(--default)', fontSize: 11 }

export const xAxisProps = {
  tickLine: false,
  axisLine: false,
  tickMargin: 10,
  tick: axisTick,
  minTickGap: 24,
} as const

export const yAxisProps = {
  tickLine: false,
  axisLine: false,
  tickMargin: 8,
  tick: axisTick,
  width: 48,
} as const

export const gridProps = {
  vertical: false,
  stroke: 'var(--separator)',
  strokeDasharray: '4 4',
} as const

export const areaCursor = { stroke: 'var(--default)', strokeOpacity: 0.5, strokeDasharray: '4 4' }
export const barCursor = { fill: 'var(--default)', fillOpacity: 0.6, radius: 8 }
export const activeDot = { r: 5, strokeWidth: 2.5, stroke: 'var(--surface)' }

/** Charts animate once on mount unless the user prefers reduced motion. */
export function useChartMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    const on = () => setReduced(mq.matches)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])
  return { isAnimationActive: !reduced, animationDuration: 750, animationEasing: 'ease-out' as const }
}

interface TooltipEntry {
  dataKey?: unknown
  name?: unknown
  value?: unknown
  color?: string
  stroke?: unknown
  payload?: unknown
}

/** The subset of Recharts tooltip props the card reads. */
interface TooltipLikeProps {
  active?: boolean
  payload?: ReadonlyArray<TooltipEntry>
  label?: unknown
}

/** Tooltip body in HeroUI's overlay style: muted header, pill indicators, semibold values. */
export function TooltipCard({
  active,
  payload,
  label,
  formatValue,
  formatLabel,
  indicator = 'line',
  hideHeader,
  showTotal,
}: TooltipLikeProps & {
  formatValue: (v: number) => string
  formatLabel?: (l: string) => string
  indicator?: 'line' | 'dot'
  hideHeader?: boolean
  /** Add a Total row: only for series that are parts of one whole (stacked). */
  showTotal?: boolean
}) {
  const { t } = useKitI18n()
  if (!active || !payload?.length) return null
  const rows = payload.filter((p) => p.value !== undefined && p.value !== null)
  const total = showTotal && rows.length > 1 ? rows.reduce((a, p) => a + Number(p.value), 0) : null
  return (
    <div className="min-w-40 rounded-2xl border border-separator bg-overlay px-3 py-2.5 text-xs text-overlay-foreground shadow-overlay">
      {!hideHeader && label !== undefined && <div className="mb-2 font-medium text-default">{formatLabel ? formatLabel(String(label)) : String(label)}</div>}
      <ul className="flex flex-col gap-1.5">
        {rows.map((p) => (
          <li key={String(p.dataKey)} className="flex items-center gap-2">
            <span
              className={indicator === 'dot' ? 'size-2 shrink-0 rounded-full' : 'h-3 w-1 shrink-0 rounded-full'}
              style={{ background: ((p.payload as { fill?: string } | undefined)?.fill ?? p.color ?? (p.stroke as string)) || 'var(--default)' }}
              aria-hidden
            />
            <span className="text-default">{String(p.name)}</span>
            <span className="ms-auto ps-4 font-semibold tabular-nums">{formatValue(Number(p.value))}</span>
          </li>
        ))}
      </ul>
      {total !== null && (
        <div className="mt-2 flex items-center justify-between border-t border-separator pt-2">
          <span className="text-default">{t('chart.total')}</span>
          <span className="font-semibold tabular-nums">{formatValue(total)}</span>
        </div>
      )}
    </div>
  )
}
