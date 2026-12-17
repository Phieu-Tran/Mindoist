'use client'

import { useId, type ReactNode } from 'react'
import { Button, Skeleton } from '@heroui/react'
import { ArrowRotateLeft, ChartLine, TriangleExclamation } from '@gravity-ui/icons'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export type WidgetStatus = 'ready' | 'loading' | 'empty' | 'error'

export interface WidgetLegendItem {
  label: ReactNode
  /** Palette slot (0–7, the same slot the series uses) or any CSS colour. */
  color: number | string
}

export interface WidgetProps extends DomProps {
  title: ReactNode
  description?: ReactNode
  /** Series names with their colour dots, at the end of the header. */
  legend?: WidgetLegendItem[]
  /** Header controls at the end: a menu, a range switch, a QueryInspector. */
  actions?: ReactNode
  /** A line under the content: the data source, when it was updated, a link to more. */
  footer?: ReactNode
  /**
   * What the content is doing. `loading` shows skeleton lines, `empty` says there is no data in the range, `error`
   * says the request failed (with Retry when `onRetry` is set); the children only render when `ready` (default).
   */
  status?: WidgetStatus
  /** Words for `empty`; default "No data to show." Say why when you know: "No checks in the last hour". */
  emptyText?: ReactNode
  /** Words for `error`; default "Could not load this panel." */
  errorText?: ReactNode
  onRetry?: () => void
  /** Content edge to edge, without padding (tables, maps, lists). */
  flush?: boolean
  /** Height of the content area while loading, empty or failed, so the dashboard does not jump (px). */
  minHeight?: number
  /** Heading level of the title (default 3: widgets sit under a page or section heading). */
  headingLevel?: 2 | 3 | 4
  /** -1 lets an outline or a link move focus to the widget (DashboardBoard's jump to panel). */
  tabIndex?: number
  children?: ReactNode
  className?: string
}

const dot = (c: number | string) => (typeof c === 'number' ? `var(--chart-${(c % 8) + 1})` : c)

/**
 * The frame of a dashboard tile (HeroUI Pro Widget, Grafana panels, Datadog widgets): a quiet shell with the title,
 * description, legend and actions, a raised content area for the chart, table, map or KPIs, and an optional footer. It
 * also owns the states every tile needs: loading, no data, and failed with Retry, at a fixed height so the grid stays
 * still.
 */
export function Widget({ title, description, legend, actions, footer, status = 'ready', emptyText, errorText, onRetry, flush, minHeight = 160, headingLevel = 3, children, className, ...rest }: WidgetProps) {
  const { t } = useKitI18n()
  const id = useId()
  const H = `h${headingLevel}` as 'h3'
  const state =
    status === 'loading' ? (
      <div className="flex flex-col justify-center gap-3 p-4" style={{ minHeight }} role="status" aria-label={t('common.loading')}>
        <Skeleton className="h-4 w-1/3 rounded-lg" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-4 w-2/3 rounded-lg" />
      </div>
    ) : status === 'empty' ? (
      <div className="flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted" style={{ minHeight }}>
        <ChartLine className="size-5" aria-hidden />
        {emptyText ?? t('widget.empty')}
      </div>
    ) : status === 'error' ? (
      <div className="flex flex-col items-center justify-center gap-2 p-4 text-center text-sm" style={{ minHeight }} role="alert">
        <TriangleExclamation className="size-5 text-danger" aria-hidden />
        <span>{errorText ?? t('widget.error')}</span>
        {onRetry && (
          <Button size="sm" variant="secondary" onPress={onRetry}>
            <ArrowRotateLeft />
            {t('widget.retry')}
          </Button>
        )}
      </div>
    ) : null
  return (
    <section {...rest} aria-labelledby={`${id}-t`} aria-busy={status === 'loading' || undefined} className={['flex min-w-0 flex-col rounded-3xl bg-surface-secondary p-1.5', className].filter(Boolean).join(' ')}>
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-3 pt-2 pb-2.5">
        <div className="flex min-w-0 flex-col">
          <H id={`${id}-t`} className="text-sm font-medium">
            {title}
          </H>
          {description && <p className="text-xs text-muted">{description}</p>}
        </div>
        {(legend?.length || actions) && (
          <div className="flex flex-wrap items-center gap-3">
            {legend && legend.length > 0 && (
              <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted" aria-label={t('chart.legend')}>
                {legend.map((l, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: dot(l.color) }} aria-hidden />
                    {l.label}
                  </li>
                ))}
              </ul>
            )}
            {actions}
          </div>
        )}
      </header>
      <div className={`min-w-0 flex-1 overflow-hidden rounded-2xl bg-surface shadow-surface ${flush || state ? '' : 'p-4'}`}>{state ?? children}</div>
      {footer && <footer className="flex flex-wrap items-center gap-2 px-3 pt-2 pb-1 text-xs text-muted">{footer}</footer>}
    </section>
  )
}
