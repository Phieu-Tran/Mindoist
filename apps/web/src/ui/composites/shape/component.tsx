'use client'

import type { ReactNode } from 'react'
import { tv, type VariantProps } from 'tailwind-variants'
import type { DomProps } from '../_dom/dom'

const shape = tv({
  base: 'inline-flex shrink-0 items-center justify-center font-semibold [&>svg]:shrink-0',
  variants: {
    shape: {
      circle: 'rounded-full',
      rounded: 'rounded-2xl',
      square: 'rounded-md',
      // A hexagon cut from the square box.
      hexagon: '[clip-path:polygon(25%_4%,75%_4%,100%_50%,75%_96%,25%_96%,0_50%)]',
    },
    size: {
      sm: 'size-8 text-xs [&>svg]:size-4',
      md: 'size-10 text-sm [&>svg]:size-5',
      lg: 'size-12 text-base [&>svg]:size-6',
      xl: 'size-16 text-lg [&>svg]:size-8',
    },
  },
  defaultVariants: { shape: 'rounded', size: 'md' },
})

type Tone = 'accent' | 'success' | 'warning' | 'danger' | 'default'

export interface ShapeProps extends VariantProps<typeof shape>, DomProps {
  children: ReactNode
  /** Chart palette slot 0–7, or a semantic tone. */
  color?: number | Tone
  variant?: 'soft' | 'solid'
  /** Accessible name; without it the shape is decorative (aria-hidden). */
  'aria-label'?: string
  className?: string
}

const toneVar = (c: number | Tone) => (typeof c === 'number' ? `var(--chart-${(c % 8) + 1})` : c === 'default' ? 'var(--default-foreground)' : `var(--${c})`)

/**
 * A tinted container for an icon, initials or a number (Tabler avatar shapes / icon tiles): circle, rounded,
 * square or hexagon, in a palette slot or a semantic tone, soft or solid.
 */
export function Shape({ children, color = 'accent', variant = 'soft', shape: s, size, 'aria-label': ariaLabel, className, ...rest }: ShapeProps) {
  const c = toneVar(color)
  const style =
    variant === 'solid'
      ? { background: c, color: typeof color === 'string' && color !== 'default' ? `var(--${color}-foreground)` : 'var(--accent-foreground)' }
      : { background: `color-mix(in oklch, ${c} 15%, transparent)`, color: c }
  return (
    <span {...rest} role={ariaLabel ? 'img' : undefined} aria-label={ariaLabel} aria-hidden={ariaLabel ? undefined : true} className={shape({ shape: s, size, className })} style={{ ...style, ...rest.style }}>
      {children}
    </span>
  )
}
