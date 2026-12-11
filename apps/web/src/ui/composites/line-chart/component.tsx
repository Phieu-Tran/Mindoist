'use client'

import { useId, useMemo, useState, type ReactNode } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartLegend } from '../chart-legend/component'
import { ChartFrame, defaultFormat, seriesColor } from '../_chart/core'
import { activeDot, areaCursor, gridProps, TooltipCard, useChartMotion, xAxisProps, yAxisProps } from '../_chart/recharts'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export interface LineSeries {
  id: string
  name: string
  data: number[]
  /** Fixed palette slot (0–7). Defaults to the series index; keep it stable when filtering. */
  slot?: number
  /** Comparison series (e.g. the previous period): dashed line, no fill. */
  dashed?: boolean
}

export interface LineChartProps extends DomProps {
  series: LineSeries[]
  /** X labels, one per data point. */
  labels: string[]
  title?: ReactNode
  description?: ReactNode
  height?: number
  /** Gradient fill under each line (area chart). */
  area?: boolean
  /** Stack areas on top of each other (parts of a total, like the nextui-dashboard-template "Statistics" chart). */
  stacked?: boolean
  /** Horizontal reference line, e.g. an SLO. */
  threshold?: { value: number; label: string }
  formatValue?: (v: number) => string
  /** Start the y axis at zero (default) or fit the data. */
  zeroBaseline?: boolean
  /** Legend items toggle series. */
  toggleable?: boolean
  /** smooth: monotone curve that never overshoots the data (default) · linear: straight segments. */
  curve?: 'smooth' | 'linear'
  /** Hide axes and grid (card-sized trends). */
  minimal?: boolean
  actions?: ReactNode
}

/**
 * Line / area chart on Recharts (the library HeroUI Pro builds its charts on), styled with HeroUI tokens:
 * smooth monotone curves, gradient areas, dashed horizontal grid, HeroUI tooltip, legend toggles, table view.
 */
export function LineChart({
  series,
  labels,
  title,
  description,
  height = 260,
  area,
  stacked,
  threshold,
  formatValue = defaultFormat,
  zeroBaseline = true,
  toggleable = true,
  curve = 'smooth',
  minimal = false,
  actions,
  ...rest
}: LineChartProps) {
  const { t } = useKitI18n()
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const gid = useId().replace(/:/g, '')
  const motion = useChartMotion()
  const visible = series.filter((s) => !hidden.has(s.id))
  const slotOf = (s: LineSeries) => s.slot ?? series.indexOf(s)
  const rows = useMemo(() => labels.map((l, i) => Object.fromEntries([['label', l], ...series.map((s) => [s.id, s.data[i]])])), [labels, series])
  const type = curve === 'smooth' ? 'monotone' : 'linear'

  const table = {
    columns: [t('chart.time'), ...series.map((s) => s.name)],
    rows: labels.map((l, i) => [l, ...series.map((s) => formatValue(s.data[i]))]),
  }

  return (
    <ChartFrame {...rest} title={title} description={description} table={table} actions={actions}>
      <div role="img" aria-label={`${typeof title === 'string' ? title : t('chart.line')}: ${visible.map((s) => s.name).join(', ')}`} className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height }}>
          <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <defs>
              {visible.map((s) => (
                <linearGradient key={s.id} id={`${gid}-${s.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={seriesColor(slotOf(s))} stopOpacity={stacked ? 0.55 : visible.length > 2 ? 0.18 : 0.35} />
                  <stop offset="95%" stopColor={seriesColor(slotOf(s))} stopOpacity={stacked ? 0.08 : 0.01} />
                </linearGradient>
              ))}
            </defs>
            {!minimal && <CartesianGrid {...gridProps} />}
            <XAxis dataKey="label" {...xAxisProps} hide={minimal} />
            <YAxis {...yAxisProps} hide={minimal} tickFormatter={(v: number) => formatValue(v)} domain={zeroBaseline ? [0, 'auto'] : ['auto', 'auto']} />
            <Tooltip cursor={areaCursor} content={(p) => <TooltipCard active={p.active} payload={p.payload} label={p.label} formatValue={formatValue} showTotal={stacked} />} />
            {threshold && (
              <ReferenceLine
                y={threshold.value}
                stroke="var(--foreground)"
                strokeOpacity={0.45}
                strokeDasharray="6 4"
                label={{ value: threshold.label, position: 'insideTopRight', fill: 'var(--default)', fontSize: 11 }}
              />
            )}
            {visible.map((s) =>
              (area || stacked) && !s.dashed ? (
                <Area
                  key={s.id}
                  dataKey={s.id}
                  name={s.name}
                  type={type}
                  stackId={stacked ? 'a' : undefined}
                  stroke={seriesColor(slotOf(s))}
                  strokeWidth={2}
                  fill={`url(#${gid}-${s.id})`}
                  fillOpacity={1}
                  dot={false}
                  activeDot={{ ...activeDot, fill: seriesColor(slotOf(s)) }}
                  {...motion}
                />
              ) : (
                <Line
                  key={s.id}
                  dataKey={s.id}
                  name={s.name}
                  type={type}
                  stroke={seriesColor(slotOf(s))}
                  strokeWidth={s.dashed ? 1.75 : 2.25}
                  strokeDasharray={s.dashed ? '5 5' : undefined}
                  strokeOpacity={s.dashed ? 0.85 : 1}
                  dot={false}
                  activeDot={{ ...activeDot, fill: seriesColor(slotOf(s)) }}
                  {...motion}
                />
              ),
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {series.length > 1 && (
        <ChartLegend
          shape="dot"
          items={series.map((s) => ({ id: s.id, name: s.name, color: seriesColor(slotOf(s)) }))}
          hidden={hidden}
          onToggle={
            toggleable
              ? (id) =>
                  setHidden((h) => {
                    const n = new Set(h)
                    if (n.has(id)) n.delete(id)
                    else if (series.length - n.size > 1) n.add(id)
                    return n
                  })
              : undefined
          }
        />
      )}
    </ChartFrame>
  )
}
