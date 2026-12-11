'use client'

import { useId, useMemo } from 'react'
import { Area, AreaChart, Bar, BarChart, Line, LineChart, ReferenceArea, ResponsiveContainer, YAxis } from 'recharts'
import { seriesColor } from '../_chart/core'
import { useChartMotion } from '../_chart/recharts'
import type { DomProps } from '../_dom/dom'

export interface SparklineProps extends DomProps {
  data: number[]
  type?: 'line' | 'area' | 'bar'
  /** Palette slot (0–7) or any CSS color. */
  color?: number | string
  /** Pixels, or "100%" to fill the parent's width. */
  width?: number | '100%'
  height?: number
  /** Mark the last point. */
  showLast?: boolean
  /** Accessible summary; defaults to first → last values. */
  'aria-label'?: string
  className?: string
  curve?: 'smooth' | 'linear'
  /** Shade a window of points [from, to] (a selection, an incident). */
  highlight?: [number, number]
}

/** Word-sized trend without axes (Tabler sparkline), on Recharts. */
export function Sparkline({ data, type = 'line', color = 0, width = 120, height = 32, showLast, 'aria-label': ariaLabel, className, curve = 'smooth', highlight, ...rest }: SparklineProps) {
  const gid = useId().replace(/:/g, '')
  const motion = useChartMotion()
  const c = typeof color === 'number' ? seriesColor(color) : color
  const rows = useMemo(() => data.map((v, i) => ({ i, v })), [data])
  const label = ariaLabel ?? `Trend from ${data[0]} to ${data[data.length - 1]}`
  const lineType = curve === 'smooth' ? 'monotone' : 'linear'
  const last = rows.length - 1
  const lastDot = (p: { cx?: number; cy?: number; index?: number }) =>
    showLast && p.index === last && p.cx !== undefined && p.cy !== undefined ? <circle key="last" cx={p.cx} cy={p.cy} r={3} fill={c} stroke="var(--surface)" strokeWidth={2} /> : <g key={p.index} />
  const margin = { top: 3, right: 3, bottom: 1, left: 3 }
  // Lines and areas fit the data's own range (a sparkline shows shape, not magnitude); bars keep a zero base.
  const lo = Math.min(...data)
  const hi = Math.max(...data)
  const pad = hi === lo ? Math.abs(hi) * 0.1 || 1 : (hi - lo) * 0.12
  const fit = <YAxis hide domain={[lo - pad, hi + pad]} />
  const shade = highlight && <ReferenceArea x1={highlight[0]} x2={highlight[1]} fill="var(--accent)" fillOpacity={0.14} ifOverflow="hidden" />

  return (
    <div {...rest} role="img" aria-label={label} className={className} style={{ width, height, ...rest.style }}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: typeof width === 'number' ? width : 200, height }}>
        {type === 'bar' ? (
          <BarChart data={rows} margin={margin} barCategoryGap="18%" accessibilityLayer={false}>
            <Bar dataKey="v" fill={c} radius={[2, 2, 0, 0]} {...motion} />
          </BarChart>
        ) : type === 'area' ? (
          <AreaChart data={rows} margin={margin} accessibilityLayer={false}>
            {fit}
            {shade}
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={c} stopOpacity={0.35} />
                <stop offset="95%" stopColor={c} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area dataKey="v" type={lineType} stroke={c} strokeWidth={2} fill={`url(#${gid})`} dot={lastDot} activeDot={false} {...motion} />
          </AreaChart>
        ) : (
          <LineChart data={rows} margin={margin} accessibilityLayer={false}>
            {fit}
            {shade}
            <Line dataKey="v" type={lineType} stroke={c} strokeWidth={2} dot={lastDot} activeDot={false} {...motion} />
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}
