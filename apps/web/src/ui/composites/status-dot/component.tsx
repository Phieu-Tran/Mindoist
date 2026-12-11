'use client'

import type { ReactNode } from 'react'
import { tv } from 'tailwind-variants'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export type StatusKind = 'online' | 'offline' | 'busy' | 'away' | 'running' | 'stopped' | 'pending' | 'error' | 'success' | 'warning' | 'info'

const KIND: Record<StatusKind, { color: 'success' | 'muted' | 'danger' | 'warning' | 'accent'; label: string; pulse?: boolean }> = {
  online: { color: 'success', label: 'Online' },
  offline: { color: 'muted', label: 'Offline' },
  busy: { color: 'danger', label: 'Busy' },
  away: { color: 'warning', label: 'Away' },
  running: { color: 'success', label: 'Running', pulse: true },
  stopped: { color: 'muted', label: 'Stopped' },
  pending: { color: 'accent', label: 'Pending', pulse: true },
  error: { color: 'danger', label: 'Error' },
  success: { color: 'success', label: 'Success' },
  warning: { color: 'warning', label: 'Warning' },
  info: { color: 'accent', label: 'Info' },
}

const dot = tv({
  slots: { root: 'inline-flex items-center gap-2 text-foreground', dot: 'relative inline-flex shrink-0 rounded-full', ping: 'absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:hidden' },
  variants: {
    color: {
      success: { dot: 'bg-success', ping: 'bg-success' },
      muted: { dot: 'bg-default', ping: 'bg-default' },
      danger: { dot: 'bg-danger', ping: 'bg-danger' },
      warning: { dot: 'bg-warning', ping: 'bg-warning' },
      accent: { dot: 'bg-accent', ping: 'bg-accent' },
    },
    size: { sm: { root: 'text-xs', dot: 'size-1.5' }, md: { root: 'text-sm', dot: 'size-2' }, lg: { root: 'text-base', dot: 'size-2.5' } },
    /** badge: a quiet outlined pill — reads cleanly in dense tables in light and dark. */
    variant: { plain: {}, badge: { root: 'rounded-full border border-separator bg-surface px-2 py-0.5 font-medium leading-5' } },
  },
  defaultVariants: { size: 'md', variant: 'plain' },
})

export interface StatusDotProps extends DomProps {
  status: StatusKind
  /** Visible text; defaults to the status name. Pass `null` for a dot only (still labelled for screen readers). */
  label?: ReactNode | null
  /** Animated ring; defaults on for running/pending. Disabled under reduced motion. */
  pulse?: boolean
  size?: 'sm' | 'md' | 'lg'
  variant?: 'plain' | 'badge'
  className?: string
}

/** Colored dot with a label for live states (Tabler status, AntD Badge status). */
export function StatusDot({ status, label, pulse, size, variant, className, ...rest }: StatusDotProps) {
  const { t } = useKitI18n()
  const k = KIND[status]
  const name = t(`status.${status}`)
  const s = dot({ color: k.color, size, variant })
  const text = label === undefined ? name : label
  return (
    <span {...rest} className={s.root({ className })} role="status" aria-label={label === null ? name : undefined}>
      <span className={s.dot()} aria-hidden>
        {(pulse ?? k.pulse) && <span className={s.ping()} />}
      </span>
      {text !== null && <span>{text}</span>}
    </span>
  )
}
