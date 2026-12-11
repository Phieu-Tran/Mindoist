'use client'

import type { ReactNode } from 'react'
import { tv } from 'tailwind-variants'
import type { DomProps } from '../_dom/dom'

export interface DescriptionItem {
  label: ReactNode
  value: ReactNode
  /** Columns this item spans (max = columns). */
  span?: number
}

export interface DescriptionListProps extends DomProps {
  items: DescriptionItem[]
  title?: ReactNode
  /** Actions on the right of the title. */
  extra?: ReactNode
  columns?: 1 | 2 | 3 | 4
  /** horizontal: label beside value · vertical: label above value. */
  layout?: 'horizontal' | 'vertical'
  bordered?: boolean
  size?: 'sm' | 'md'
  className?: string
}

const COLS = { 1: 'sm:grid-cols-1', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4' } as const
const SPAN = { 1: 'sm:col-span-1', 2: 'sm:col-span-2', 3: 'sm:col-span-3', 4: 'sm:col-span-4' } as const

const dl = tv({
  slots: {
    grid: 'grid grid-cols-1',
    cell: 'flex min-w-0',
    term: 'text-default',
    detail: 'min-w-0 text-foreground',
  },
  variants: {
    layout: { horizontal: { cell: 'flex-row gap-3', term: 'w-36 shrink-0' }, vertical: { cell: 'flex-col gap-1' } },
    bordered: {
      true: { grid: 'overflow-hidden rounded-xl border border-separator', cell: 'border-b border-separator', term: '' },
      false: { grid: 'gap-x-6 gap-y-4' },
    },
    size: { sm: { cell: 'text-sm', term: 'text-xs' }, md: { cell: 'text-sm', term: 'text-sm' } },
  },
  compoundVariants: [
    { bordered: true, layout: 'horizontal', class: { cell: 'gap-0', term: 'bg-surface-secondary px-3 py-2', detail: 'px-3 py-2' } },
    { bordered: true, layout: 'vertical', class: { cell: 'px-3 py-2' } },
  ],
  defaultVariants: { layout: 'horizontal', bordered: false, size: 'md' },
})

/** Read-only key/value details (AntD Descriptions, Tabler datagrid). */
export function DescriptionList({ items, title, extra, columns = 2, layout, bordered, size, className, ...rest }: DescriptionListProps) {
  const s = dl({ layout, bordered, size })
  return (
    <section {...rest} className={`flex flex-col gap-3 ${className ?? ''}`}>
      {(title || extra) && (
        <div className="flex items-center justify-between gap-3">
          {title && <h3 className="font-semibold">{title}</h3>}
          {extra}
        </div>
      )}
      <dl className={`${s.grid()} ${COLS[columns]}`}>
        {items.map((it, i) => (
          <div key={i} className={`${s.cell()} ${it.span ? SPAN[Math.min(it.span, columns) as 1 | 2 | 3 | 4] : ''}`}>
            <dt className={s.term()}>{it.label}</dt>
            <dd className={s.detail()}>{it.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
