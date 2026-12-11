'use client'

import { ArrowDown, ArrowRight, ArrowUp } from '@gravity-ui/icons'
import { tv } from 'tailwind-variants'
import type { DomProps } from '../_dom/dom'

const trend = tv({
  base: 'inline-flex items-center gap-0.5 font-medium tabular-nums',
  variants: {
    tone: { up: 'text-success', down: 'text-danger', flat: 'text-default' },
    size: { sm: 'text-xs [&>svg]:size-3', md: 'text-sm [&>svg]:size-3.5', lg: 'text-base [&>svg]:size-4' },
  },
  defaultVariants: { size: 'md' },
})

export interface TrendingProps extends DomProps {
  /** Change in percent, e.g. 12.5 or -3. */
  value: number
  /** A rise is bad (error rate, latency, churn): colors flip. */
  invert?: boolean
  size?: 'sm' | 'md' | 'lg'
  /** Digits after the decimal point. */
  precision?: number
  className?: string
}

/** Signed percentage with arrow and good/bad color (Tabler trending, AntD Statistic prefix). */
export function Trending({ value, invert, size, precision = 1, className, ...rest }: TrendingProps) {
  const dir = value > 0 ? 'up' : value < 0 ? 'down' : 'flat'
  const good = dir === 'flat' ? 'flat' : (dir === 'up') !== Boolean(invert) ? 'up' : 'down'
  const Icon = dir === 'up' ? ArrowUp : dir === 'down' ? ArrowDown : ArrowRight
  const text = `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(precision)}%`
  const word = dir === 'flat' ? 'no change' : `${dir === 'up' ? 'up' : 'down'} ${Math.abs(value).toFixed(precision)} percent`
  return (
    <span {...rest} className={trend({ tone: good, size, className })} data-trend={dir}>
      <Icon aria-hidden />
      <span aria-hidden>{text}</span>
      <span className="sr-only">{word}</span>
    </span>
  )
}
