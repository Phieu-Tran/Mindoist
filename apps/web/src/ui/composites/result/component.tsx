'use client'

import type { ReactNode } from 'react'
import { CircleCheckFill, CircleInfoFill, CircleXmarkFill, FaceSad, Lock, TriangleExclamationFill, Wrench } from '@gravity-ui/icons'
import { tv } from 'tailwind-variants'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export type ResultStatus = 'success' | 'error' | 'warning' | 'info' | '403' | '404' | '500'

const result = tv({
  slots: {
    root: 'flex flex-col items-center gap-3 px-4 py-10 text-center',
    icon: 'flex items-center justify-center rounded-full [&>svg]:size-8',
    code: 'text-6xl font-semibold tabular-nums tracking-tight',
    title: 'text-xl font-semibold',
    desc: 'max-w-md text-sm text-default',
    actions: 'mt-2 flex flex-wrap justify-center gap-2',
  },
  variants: {
    tone: {
      success: { icon: 'size-16 bg-success-soft text-success-soft-foreground' },
      danger: { icon: 'size-16 bg-danger-soft text-danger-soft-foreground' },
      warning: { icon: 'size-16 bg-warning-soft text-warning-soft-foreground' },
      accent: { icon: 'size-16 bg-accent-soft text-accent-soft-foreground' },
      muted: { icon: 'size-16 bg-default text-default' },
    },
  },
})

const PRESET: Record<ResultStatus, { tone: 'success' | 'danger' | 'warning' | 'accent' | 'muted'; Icon: typeof Lock; title: string; code?: string }> = {
  success: { tone: 'success', Icon: CircleCheckFill, title: 'Success' },
  error: { tone: 'danger', Icon: CircleXmarkFill, title: 'Something went wrong' },
  warning: { tone: 'warning', Icon: TriangleExclamationFill, title: 'Check before continuing' },
  info: { tone: 'accent', Icon: CircleInfoFill, title: 'For your information' },
  '403': { tone: 'muted', Icon: Lock, title: 'You don’t have access', code: '403' },
  '404': { tone: 'muted', Icon: FaceSad, title: 'Page not found', code: '404' },
  '500': { tone: 'danger', Icon: Wrench, title: 'Server error', code: '500' },
}

export interface ResultProps extends DomProps {
  status: ResultStatus
  title?: ReactNode
  description?: ReactNode
  /** Buttons. */
  actions?: ReactNode
  /** Extra content below the actions (details, list of errors). */
  children?: ReactNode
  icon?: ReactNode
  className?: string
}

/** Outcome of an operation or an error page (AntD Result, Tabler 404/500/maintenance). */
export function Result({ status, title, description, actions, children, icon, className, ...rest }: ResultProps) {
  const { t } = useKitI18n()
  const p = PRESET[status]
  const s = result({ tone: p.tone })
  const role = status === 'error' || status === '500' ? 'alert' : 'status'
  return (
    <section {...rest} role={role} className={s.root({ className })}>
      {p.code ? (
        <span className={s.code()} aria-hidden>
          {p.code}
        </span>
      ) : (
        <span className={s.icon()} aria-hidden>
          {icon ?? <p.Icon />}
        </span>
      )}
      <h2 className={s.title()}>{title ?? t(`result.${status}`)}</h2>
      {description && <p className={s.desc()}>{description}</p>}
      {actions && <div className={s.actions()}>{actions}</div>}
      {children && <div className="mt-4 w-full max-w-lg text-start">{children}</div>}
    </section>
  )
}
