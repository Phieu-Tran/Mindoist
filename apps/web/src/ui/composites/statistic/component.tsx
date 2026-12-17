'use client'

import type { ReactNode } from 'react'
import { Skeleton } from '@heroui/react'
import { tv } from 'tailwind-variants'
import { NumberValue, type NumberAnimation } from '../number-value/component'
import { Trending } from '../trending/component'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

const stat = tv({
  slots: {
    root: 'flex flex-col gap-1',
    label: 'text-sm text-muted',
    value: 'flex items-baseline gap-1 font-semibold tabular-nums text-foreground',
    affix: 'text-muted font-normal',
    footer: 'flex items-center gap-2 text-xs text-muted',
  },
  variants: {
    size: {
      sm: { value: 'text-xl', affix: 'text-sm' },
      md: { value: 'text-3xl', affix: 'text-base' },
      lg: { value: 'text-5xl', affix: 'text-xl' },
    },
  },
  defaultVariants: { size: 'md' },
})

export interface StatisticProps extends DomProps {
  label: ReactNode
  value: number | string
  prefix?: ReactNode
  suffix?: ReactNode
  /** Decimals for numeric values. */
  precision?: number
  /** Intl number format options for numeric values (currency, compact...). */
  format?: Intl.NumberFormatOptions
  locale?: string
  /** Percent change rendered with Trending. */
  trend?: number
  invertTrend?: boolean
  /** Text after the trend, e.g. "vs last week". */
  caption?: ReactNode
  /** Animate numbers from 0 (Tabler countup). Respects reduced motion. */
  countUp?: boolean
  /** How a later change of a numeric value is shown (NumberValue): digits roll (default), count, or swap. */
  animate?: NumberAnimation
  loading?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/** Labelled number with prefix/suffix, formatting, count-up, animated changes (NumberValue) and trend (AntD Statistic). */
export function Statistic({ label, value, prefix, suffix, precision, format, locale, trend, invertTrend, caption, countUp, animate = 'roll', loading, size, className, ...rest }: StatisticProps) {
  const pageLocale = useKitI18n().locale
  const s = stat({ size })
  const shown =
    typeof value === 'number' ? (
      <NumberValue
        value={value}
        locale={locale ?? pageLocale}
        format={{ minimumFractionDigits: precision, maximumFractionDigits: precision ?? 2, ...format }}
        animate={countUp ? 'count' : animate}
        from={countUp ? 0 : undefined}
        duration={countUp ? 800 : undefined}
      />
    ) : (
      value
    )
  return (
    <div {...rest} className={s.root({ className })}>
      <span className={s.label()}>{label}</span>
      {loading ? (
        <Skeleton className="h-9 w-32 rounded-lg" />
      ) : (
        <span className={s.value()}>
          {prefix && <span className={s.affix()}>{prefix}</span>}
          <span>{shown}</span>
          {suffix && <span className={s.affix()}>{suffix}</span>}
        </span>
      )}
      {(trend !== undefined || caption) && !loading && (
        <span className={s.footer()}>
          {trend !== undefined && <Trending value={trend} invert={invertTrend} size="sm" />}
          {caption}
        </span>
      )}
    </div>
  )
}
