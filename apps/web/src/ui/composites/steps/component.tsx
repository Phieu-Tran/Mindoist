'use client'

import type { ReactNode } from 'react'
import { Check, Xmark } from '@gravity-ui/icons'
import { tv } from 'tailwind-variants'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export type StepStatus = 'wait' | 'process' | 'finish' | 'error'

export interface StepItem {
  title: ReactNode
  description?: ReactNode
  /** Overrides the status derived from `current`. */
  status?: StepStatus
  icon?: ReactNode
  disabled?: boolean
}

export interface StepsProps extends DomProps {
  items: StepItem[]
  /** Index of the active step (0-based). */
  current: number
  orientation?: 'horizontal' | 'vertical'
  variant?: 'default' | 'dot' | 'progress'
  size?: 'sm' | 'md'
  /** Make steps clickable (navigation steps). */
  onChange?: (index: number) => void
  'aria-label'?: string
  className?: string
}

const steps = tv({
  slots: {
    list: 'flex',
    item: 'relative flex min-w-0 flex-1 last:flex-none',
    marker: 'relative z-10 flex shrink-0 items-center justify-center rounded-full font-medium tabular-nums transition-colors',
    title: 'font-medium text-foreground',
    desc: 'text-xs text-default',
    line: 'bg-separator',
    button: 'flex min-w-0 items-start gap-3 rounded-lg text-start outline-none focus-visible:ring-2 focus-visible:ring-focus',
  },
  variants: {
    orientation: {
      horizontal: { list: 'flex-row items-start gap-2', item: 'flex-row', line: 'mx-3 mt-4 h-px min-w-6 flex-1' },
      vertical: { list: 'flex-col', item: 'flex-row pb-6 last:pb-0', line: 'absolute start-4 top-10 bottom-1 w-px' },
    },
    size: { sm: { marker: 'size-6 text-xs', title: 'text-sm' }, md: { marker: 'size-8 text-sm', title: 'text-sm' } },
    status: {
      wait: { marker: 'border border-separator bg-surface text-default', title: 'text-default' },
      process: { marker: 'bg-accent text-accent-foreground' },
      finish: { marker: 'bg-accent-soft text-accent-soft-foreground' },
      error: { marker: 'bg-danger text-danger-foreground', title: 'text-danger' },
    },
    dot: { true: { marker: 'size-3! text-[0px]' } },
    done: { true: { line: 'bg-accent' } },
  },
  compoundVariants: [
    { orientation: 'horizontal', size: 'sm', class: { line: 'mt-3' } },
    { orientation: 'vertical', size: 'sm', class: { line: 'start-3 top-8' } },
    { dot: true, orientation: 'horizontal', class: { line: 'mt-1.5' } },
    { dot: true, orientation: 'vertical', class: { line: 'start-1.5 top-5' } },
  ],
})

/** Progress through a sequence of steps (AntD Steps, Tabler steps / progress step). */
export function Steps({ items, current, orientation = 'horizontal', variant = 'default', size = 'md', onChange, 'aria-label': ariaLabelIn, className, ...rest }: StepsProps) {
  const { t } = useKitI18n()
  const ariaLabel = ariaLabelIn ?? t('steps.label')
  if (variant === 'progress') {
    // Tabler "progress steps": a segmented bar with the active label.
    return (
      <div className={`flex w-full flex-col gap-2 ${className ?? ''}`}>
        <ol aria-label={ariaLabel} className="flex w-full gap-1">
          {items.map((it, i) => (
            <li key={i} className="flex-1" aria-current={i === current ? 'step' : undefined}>
              <span className={`block h-1.5 rounded-full ${i <= current ? 'bg-accent' : 'bg-default'}`} />
              <span className="sr-only">
                {typeof it.title === 'string' ? it.title : `Step ${i + 1}`}: {i < current ? 'completed' : i === current ? 'current' : 'not started'}
              </span>
            </li>
          ))}
        </ol>
        <p className="text-sm">
          <span className="text-default">
            Step {current + 1} of {items.length}:
          </span>{' '}
          <span className="font-medium">{items[current]?.title}</span>
        </p>
      </div>
    )
  }

  return (
    <ol {...rest} aria-label={ariaLabel} className={steps({ orientation }).list({ className })}>
      {items.map((it, i) => {
        const status: StepStatus = it.status ?? (i < current ? 'finish' : i === current ? 'process' : 'wait')
        const s = steps({ orientation, size, status, dot: variant === 'dot', done: i < current })
        const marker = (
          <span className={s.marker()} aria-hidden>
            {variant === 'dot' ? null : it.icon ?? (status === 'finish' ? <Check className="size-4" /> : status === 'error' ? <Xmark className="size-4" /> : i + 1)}
          </span>
        )
        // On phones a horizontal row keeps only the current step's title; the others stay in each step's label.
        const text = (
          <span className={`${orientation === 'horizontal' && i !== current ? 'hidden sm:flex' : 'flex'} min-w-0 flex-col pt-1`}>
            <span className={s.title()}>{it.title}</span>
            {it.description && <span className={s.desc()}>{it.description}</span>}
          </span>
        )
        const label = `${typeof it.title === 'string' ? it.title : `Step ${i + 1}`}, ${status === 'finish' ? 'completed' : status === 'process' ? 'current' : status === 'error' ? 'error' : 'not started'}`
        return (
          <li key={i} className={s.item({ className: orientation === 'horizontal' && i === current ? 'max-sm:flex-none' : undefined })} aria-current={i === current ? 'step' : undefined}>
            {orientation === 'vertical' && i < items.length - 1 && <span className={s.line()} aria-hidden />}
            {onChange && !it.disabled ? (
              <button type="button" className={s.button()} onClick={() => onChange(i)} aria-label={label}>
                {marker}
                {text}
              </button>
            ) : (
              <span className="flex min-w-0 items-start gap-3" aria-label={label}>
                {marker}
                {text}
              </span>
            )}
            {orientation === 'horizontal' && i < items.length - 1 && <span className={s.line()} aria-hidden />}
          </li>
        )
      })}
    </ol>
  )
}
