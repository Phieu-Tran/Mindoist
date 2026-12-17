'use client'

import { useMemo, type ReactNode } from 'react'
import { Bar, BarChart as RBarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartLegend } from '../chart-legend/component'
import { ChartFrame, defaultFormat, seriesColor } from '../_chart/core'
import { barCursor, gridProps, TooltipCard, useChartMotion, xAxisProps, yAxisProps } from '../_chart/recharts'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export interface BarSeries {
  id: string
  name: string
  data: number[]
  slot?: number
  /** A status colour (`var(--danger)`) when the series is a state, not an identity; overrides `slot`. */
  color?: string
}

export interface BarChartProps extends DomProps {
  categories: string[]
  series: BarSeries[]
  title?: ReactNode
  description?: ReactNode
  /** vertical: columns · horizontal: bars with labels on the left. */
  orientation?: 'vertical' | 'horizontal'
  /** Stack series (only when they sum to a whole); otherwise grouped side by side. */
  stacked?: boolean
  height?: number
  formatValue?: (v: number) => string
  /** Print values at the end of each bar (single series). */
  showValues?: boolean
  actions?: ReactNode
  /**
   * Makes each category pressable (drill down, filter the page): called with the category, its index and the series
   * bar that was clicked (the first series from the keyboard). Keyboard users get one button per category, shown on focus.
   */
  onSelect?: (category: string, index: number, seriesId: string) => void
  /** The category to keep bright; the others fade. null or undefined: none. */
  selected?: string | null
}

/** Grouped / stacked, vertical / horizontal bars on Recharts with rounded data ends and the HeroUI tooltip. */
export function BarChart({ categories, series, title, description, orientation = 'vertical', stacked, height, formatValue = defaultFormat, showValues, actions, onSelect, selected, ...rest }: BarChartProps) {
  const motion = useChartMotion()
  const horizontal = orientation === 'horizontal'
  const H = height ?? (horizontal ? Math.max(140, categories.length * (stacked ? 36 : 22 * series.length + 14) + 24) : 260)
  const rows = useMemo(() => categories.map((c, i) => Object.fromEntries([['label', c], ...series.map((s) => [s.id, s.data[i]])])), [categories, series])
  const slotOf = (s: BarSeries) => s.slot ?? series.indexOf(s)
  const colorOf = (s: BarSeries) => s.color ?? seriesColor(slotOf(s))
  const R = 6
  const radius = (i: number): [number, number, number, number] => {
    const end = !stacked || i === series.length - 1
    if (!end) return [0, 0, 0, 0]
    return horizontal ? [0, R, R, 0] : [R, R, 0, 0]
  }
  // Category labels sit left of horizontal bars: size the gutter to the longest one (12px text ≈ 7.2px a character, plus the tick margin).
  const labelWidth = Math.min(180, Math.max(48, ...categories.map((c) => Math.ceil(c.length * 7.2) + 20)))
  const { t } = useKitI18n()
  const table = { columns: [t('chart.category'), ...series.map((s) => s.name)], rows: categories.map((c, ci) => [c, ...series.map((s) => formatValue(s.data[ci]))]) }

  return (
    <ChartFrame {...rest} title={title} description={description} table={table} actions={actions}>
      <div role="img" aria-label={t('chart.barSummary', { title: typeof title === 'string' ? title : t('chart.bar'), count: categories.length })} className="w-full" style={{ height: H }}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: H }}>
          <RBarChart
            data={rows}
            layout={horizontal ? 'vertical' : 'horizontal'}
            margin={{ top: 8, right: showValues && horizontal ? 56 : 8, bottom: 0, left: 0 }}
            barGap={4}
            barCategoryGap={horizontal ? '22%' : '28%'}
            accessibilityLayer={false}
          >
            <CartesianGrid {...gridProps} vertical={horizontal} horizontal={!horizontal} />
            {horizontal ? (
              <>
                <XAxis type="number" {...xAxisProps} tickFormatter={(v: number) => formatValue(v)} />
                <YAxis type="category" dataKey="label" {...yAxisProps} width={labelWidth} tick={{ ...yAxisProps.tick, fill: 'var(--foreground)', fontSize: 12 }} />
              </>
            ) : (
              <>
                <XAxis dataKey="label" {...xAxisProps} />
                <YAxis {...yAxisProps} tickFormatter={(v: number) => formatValue(v)} />
              </>
            )}
            <Tooltip cursor={barCursor} content={(p) => <TooltipCard active={p.active} payload={p.payload} label={p.label} formatValue={formatValue} indicator="dot" showTotal={stacked} />} />
            {series.map((s, i) => (
              <Bar
                key={s.id}
                dataKey={s.id}
                name={s.name}
                fill={colorOf(s)}
                stackId={stacked ? 'a' : undefined}
                radius={radius(i)}
                maxBarSize={horizontal ? 22 : 40}
                stroke={stacked ? 'var(--surface)' : undefined}
                strokeWidth={stacked ? 2 : 0}
                style={onSelect ? { cursor: 'pointer' } : undefined}
                onClick={onSelect ? (_: unknown, index: number) => onSelect(categories[index], index, s.id) : undefined}
                {...motion}
              >
                {selected != null && categories.map((c) => <Cell key={c} fillOpacity={c === selected ? 1 : 0.35} />)}
                {showValues && series.length === 1 && (
                  <LabelList dataKey={s.id} position={horizontal ? 'right' : 'top'} offset={8} formatter={(v: unknown) => formatValue(Number(v))} style={{ fill: 'var(--foreground)', fontSize: 11, fontWeight: 500 }} />
                )}
              </Bar>
            ))}
          </RBarChart>
        </ResponsiveContainer>
      </div>
      {onSelect && (
        // One button per category for the keyboard; hidden until one has focus, so the chart stays clean for the mouse.
        <ul className="sr-only flex flex-wrap gap-1 focus-within:not-sr-only" aria-label={t('chart.categories')}>
          {categories.map((c, i) => (
            <li key={c}>
              <button
                type="button"
                aria-pressed={selected != null ? c === selected : undefined}
                onClick={() => onSelect(c, i, series[0]?.id ?? '')}
                className="rounded-full bg-default px-2.5 py-1 text-xs outline-none hover:bg-default-hover focus-visible:ring-2 focus-visible:ring-focus"
              >
                {c}
              </button>
            </li>
          ))}
        </ul>
      )}
      {series.length > 1 && <ChartLegend shape="square" items={series.map((s) => ({ id: s.id, name: s.name, color: colorOf(s) }))} />}
    </ChartFrame>
  )
}
