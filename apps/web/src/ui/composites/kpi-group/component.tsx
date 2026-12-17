'use client'

import type { ReactNode } from 'react'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'
import { NumberValue, type NumberAnimation } from '../number-value/component'
import { Sparkline } from '../sparkline/component'
import { Trending } from '../trending/component'

export type KpiTone = 'default' | 'success' | 'warning' | 'danger'

export interface Kpi {
  id: string
  label: ReactNode
  /** A number is formatted (and animates when it changes); `null` is "No data"; a string shows as is. */
  value: number | null | string
  format?: Intl.NumberFormatOptions
  prefix?: ReactNode
  suffix?: ReactNode
  /** The whole the value is part of, written after it: 24 "/ 30" hosts up. */
  of?: number
  /** Change in percent against the comparison period. */
  trend?: number
  /** A rise is bad (latency, errors, cost). */
  invertTrend?: boolean
  /** What the trend compares with, or a line of context. */
  caption?: ReactNode
  /** What the number means now, decided by you (alert rules, SLOs): the value takes the colour and a dot leads the label. */
  tone?: KpiTone
  /** Recent values, drawn as a small line at the end. */
  data?: number[]
  /** Palette slot of the sparkline. */
  slot?: number
  /** Mindoist: attributes on the KPI's cell, such as `data-testid`. */
  attributes?: Record<`data-${string}`, string>
}

export interface KpiGroupProps extends DomProps {
  items: Kpi[]
  /** `horizontal` puts the KPIs side by side (2 per row on phones); `vertical` stacks them (a sidebar). */
  orientation?: 'horizontal' | 'vertical'
  /** `default` is a raised surface; `secondary` a quiet fill inside a card or Widget. */
  variant?: 'default' | 'secondary'
  size?: 'sm' | 'md'
  /** A fixed number of columns at every width (a narrow card, a popover); by default the row wraps to 2 on phones. */
  columns?: number
  /** How value changes are shown (NumberValue). */
  animate?: NumberAnimation
  'aria-label'?: string
  className?: string
}

const TONE: Record<Exclude<KpiTone, 'default'>, { text: string; dot: string }> = {
  success: { text: 'text-success', dot: 'bg-success' },
  warning: { text: 'text-warning', dot: 'bg-warning' },
  danger: { text: 'text-danger', dot: 'bg-danger' },
}
const COLS: Record<number, string> = { 1: '', 2: 'grid-cols-2', 3: 'grid-cols-2 lg:grid-cols-3', 4: 'grid-cols-2 lg:grid-cols-4', 5: 'grid-cols-2 lg:grid-cols-5', 6: 'grid-cols-2 lg:grid-cols-6' }

/**
 * Several KPIs on one surface, split by hairlines (HeroUI Pro KPI Group, Stripe and Vercel summary strips): label,
 * value that animates when it changes, "of" total, trend, caption and an optional sparkline per KPI. Lighter than a row
 * of cards (StatsRow) for the summary at the top of a page or inside a Widget. Hairlines follow the wrap on phones.
 */
export function KpiGroup({ items, orientation = 'horizontal', variant = 'default', size = 'md', columns, animate = 'roll', 'aria-label': ariaLabel, className, style, ...rest }: KpiGroupProps) {
  const { t, number } = useKitI18n()
  const n = Math.min(items.length, 6)
  // The 1px gap over a separator-coloured background draws the hairlines wherever the cells wrap.
  const layout = orientation === 'vertical' || columns ? '' : `${COLS[n] ?? COLS[6]} ${n % 2 ? 'max-lg:[&>*:last-child]:col-span-2' : ''}`
  const cols = orientation === 'vertical' ? 1 : columns
  return (
    <dl {...rest} aria-label={ariaLabel ?? t('stats.label')} style={cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, ...style } : style} className={['grid gap-px overflow-hidden rounded-2xl bg-separator', variant === 'default' ? 'shadow-surface' : '', layout, className].filter(Boolean).join(' ')}>
      {items.map((k) => {
        const tone = k.tone && k.tone !== 'default' ? TONE[k.tone] : null
        return (
          // A dl may hold dt / dd pairs wrapped in one div each, so every cell is a div with its dt and dd directly inside.
          <div key={k.id} {...k.attributes} className={`@container flex min-w-0 flex-col gap-1 ${variant === 'default' ? 'bg-surface' : 'bg-surface-secondary'} ${size === 'sm' ? 'px-3 py-2.5' : 'p-4'}`}>
            <dt className="flex items-center gap-1.5 text-xs text-muted">
              {tone && <span className={`size-1.5 shrink-0 rounded-full ${tone.dot}`} aria-hidden />}
              <span className="truncate">{k.label}</span>
              {tone && <span className="sr-only">, {t(`stats.tone.${k.tone}` as 'stats.tone.danger')}</span>}
            </dt>
            {/* Narrow cells (dashboards with many KPIs, hover cards) put the sparkline under the number so it never covers the unit. */}
            <dd className="flex min-w-0 flex-col gap-1.5 @[15rem]:flex-row @[15rem]:items-end @[15rem]:justify-between @[15rem]:gap-3">
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className={`flex items-baseline gap-1 font-semibold tracking-tight ${size === 'sm' ? 'text-lg' : 'text-2xl'} ${tone?.text ?? ''}`}>
                  {typeof k.value === 'string' ? (
                    <span className="tabular-nums">{k.value}</span>
                  ) : (
                    <NumberValue value={k.value} format={k.format} prefix={k.prefix} suffix={k.of === undefined ? k.suffix : undefined} animate={animate} />
                  )}
                  {k.of !== undefined && (
                    <span className="text-sm font-normal text-muted tabular-nums">
                      / {number(k.of)}
                      {k.suffix && <span className="ms-1">{k.suffix}</span>}
                    </span>
                  )}
                </span>
                {(k.trend !== undefined || k.caption) && (
                  <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    {k.trend !== undefined && <Trending value={k.trend} invert={k.invertTrend} size="sm" />}
                    {k.caption}
                  </span>
                )}
              </span>
              {k.data && k.data.length > 1 && (
                <span className="block w-full max-w-48 shrink-0 @[15rem]:w-16">
                  <Sparkline data={k.data} color={k.slot ?? 0} type="area" width="100%" height={28} aria-hidden />
                </span>
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
