'use client'

import type { ReactNode } from 'react'
import { Card } from '@heroui/react'
import { Shape } from '../../composites/shape/component'
import type { DomProps } from '../../composites/_dom/dom'

export interface EmptyBlockProps extends DomProps {
  /** Icon in a tinted tile. */
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  /** The next step: create the first item, clear filters, read the docs. */
  actions?: ReactNode
  /** Dashed outline, for areas that will fill up (a new list, an upload area). */
  dashed?: boolean
  /** Inside a Card, or bare inside an existing container. */
  card?: boolean
  size?: 'sm' | 'md'
  className?: string
}

/** What a section shows before it has data: an icon, what will appear here, and the first step (Tailwind Plus empty states). */
export function EmptyBlock({ icon, title, description, actions, dashed, card = true, size = 'md', className , ...rest }: EmptyBlockProps) {
  const body = (
    <div className={`flex flex-col items-center gap-3 text-center ${size === 'sm' ? 'px-4 py-6' : 'px-6 py-10'}`}>
      {icon && (
        <Shape color="default" size={size === 'sm' ? 'md' : 'lg'} shape="circle">
          {icon}
        </Shape>
      )}
      <div className="flex max-w-sm flex-col gap-1">
        <h3 className={size === 'sm' ? 'text-sm font-semibold' : 'text-base font-semibold'}>{title}</h3>
        {description && <p className="text-sm text-default">{description}</p>}
      </div>
      {actions && <div className="mt-1 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  )
  const border = dashed ? 'border-2 border-dashed border-separator bg-transparent shadow-none' : ''
  if (!card) return <div {...rest} className={['w-full', dashed && 'rounded-2xl border-2 border-dashed border-separator', className].filter(Boolean).join(' ')}>{body}</div>
  return <Card {...rest} className={['w-full', border, className].filter(Boolean).join(' ')}>{body}</Card>
}
