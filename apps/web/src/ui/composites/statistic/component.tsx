'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Skeleton } from '@heroui/react'
import { tv } from 'tailwind-variants'
import { Trending } from '../trending/component'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

const stat = tv({
  slots: {
    root: 'flex flex-col gap-1',
    label: 'text-sm text-default',
    value: 'flex items-baseline gap-1 font-semibold tabular-nums text-foreground',
    affix: 'text-default font-normal',
    footer: 'flex items-center gap-2 text-xs text-default',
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

function useCountUp(target: number, enabled: boolean, duration = 800) {
  const [n, setN] = useState(enabled ? 0 : target)
  const raf = useRef(0)
  useEffect(() => {
    if (!enabled || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setN(target)
      return
    }
    const start = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration)
      setN(target * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [target, enabled, duration])
  return n
}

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
  loading?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/** Labelled number with prefix/suffix, formatting, count-up and trend (AntD Statistic). */
export function Statistic({ label, value, prefix, suffix, precision, format, locale, trend, invertTrend, caption, countUp, loading, size, className, ...rest }: StatisticProps) {
  const pageLocale = useKitI18n().locale
  const s = stat({ size })
  const numeric = typeof value === 'number'
  const animated = useCountUp(numeric ? value : 0, Boolean(countUp && numeric))
  const shown = numeric
    ? new Intl.NumberFormat(locale ?? pageLocale, { minimumFractionDigits: precision, maximumFractionDigits: precision ?? 2, ...format }).format(countUp ? animated : value)
    : value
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
