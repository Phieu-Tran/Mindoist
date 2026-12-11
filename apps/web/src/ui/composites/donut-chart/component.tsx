'use client'

import { useState, type ReactNode } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { ChartLegend } from '../chart-legend/component'
import { ChartFrame, defaultFormat, seriesColor } from '../_chart/core'
import { useChartMotion } from '../_chart/recharts'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export interface DonutSegment {
  id: string
  label: string
  value: number
  slot?: number
}

export interface DonutChartProps extends DomProps {
  segments: DonutSegment[]
  title?: ReactNode
  description?: ReactNode
  size?: number
  /** Ring thickness in px. */
  thickness?: number
  /** Center text; defaults to the formatted total. */
  centerLabel?: ReactNode
  centerCaption?: ReactNode
  formatValue?: (v: number) => string
  actions?: ReactNode
}

/** Parts of a whole as a rounded ring (Recharts Pie) with a center total that follows hover, legend with shares, table view. */
export function DonutChart({ segments, title, description, size = 180, thickness = 22, centerLabel, centerCaption: centerCaptionIn, formatValue = defaultFormat, actions, ...rest }: DonutChartProps) {
  const { t } = useKitI18n()
  const centerCaption = centerCaptionIn ?? t('chart.total')
  const [hover, setHover] = useState<number | null>(null)
  const motion = useChartMotion()
  const total = segments.reduce((a, s) => a + s.value, 0) || 1
  const pct = (v: number) => `${((v / total) * 100).toFixed(1)}%`
  const slotOf = (s: DonutSegment, i: number) => s.slot ?? i
  const table = { columns: [t('chart.segment'), t('chart.value'), t('chart.share')], rows: segments.map((s) => [s.label, formatValue(s.value), pct(s.value)]) }

  return (
    <ChartFrame {...rest} title={title} description={description} table={table} actions={actions}>
      <div className="flex flex-wrap items-center justify-center gap-6">
        <div
          className="relative shrink-0"
          style={{ width: size, height: size }}
          role="img"
          aria-label={`${typeof title === 'string' ? title : t('chart.donut')}: ${segments.map((s) => `${s.label} ${pct(s.value)}`).join(', ')}`}
        >
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: size, height: size }}>
            <PieChart accessibilityLayer={false}>
              <Pie
                data={segments}
                dataKey="value"
                nameKey="label"
                innerRadius={size / 2 - thickness}
                outerRadius={size / 2 - 2}
                paddingAngle={segments.length > 1 ? 2.5 : 0}
                cornerRadius={6}
                stroke="none"
                startAngle={90}
                endAngle={-270}
                onMouseEnter={(_, i) => setHover(i)}
                onMouseLeave={() => setHover(null)}
                {...motion}
              >
                {segments.map((s, i) => (
                  <Cell key={s.id} fill={seriesColor(slotOf(s, i))} fillOpacity={hover !== null && hover !== i ? 0.35 : 1} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-semibold tracking-tight tabular-nums">{hover !== null ? pct(segments[hover].value) : centerLabel ?? formatValue(total)}</span>
            <span className="text-xs text-default">{hover !== null ? segments[hover].label : centerCaption}</span>
          </div>
        </div>
        <ChartLegend
          orientation="vertical"
          className="min-w-44 flex-1"
          items={segments.map((s, i) => ({ id: s.id, name: s.label, color: seriesColor(slotOf(s, i)), value: `${formatValue(s.value)} · ${pct(s.value)}` }))}
        />
      </div>
    </ChartFrame>
  )
}
