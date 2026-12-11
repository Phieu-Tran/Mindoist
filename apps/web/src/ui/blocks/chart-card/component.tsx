'use client'

import type { ComponentProps, ReactNode } from 'react'
import { Card, ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { useKitI18n } from '../../composites/_i18n/i18n'

export interface ChartCardMetrics {
  options: { id: string; label: string }[]
  value: string
  onChange: (id: string) => void
  'aria-label'?: string
}

/** Every Card prop (id, style, aria-*, data-*, ref…) goes to the card root, like DomProps elsewhere in the kit. */
export interface ChartCardProps extends Omit<ComponentProps<typeof Card>, 'title' | 'children'> {
  title: ReactNode
  description?: ReactNode
  /** Header controls at the end: a range picker, a menu, a link. */
  actions?: ReactNode
  /** A segmented switch between the metrics the chart can show. */
  metrics?: ChartCardMetrics
  /** A takeaway or source line under the chart. */
  footer?: ReactNode
  /** The chart (LineChart, BarChart, TimeSeriesChart…) or a table. */
  children: ReactNode
}

/** A card that frames one chart: title and description, a metric switch or other controls, the chart, a takeaway line (Tabler chart cards, HeroUI Pro chart cards). */
export function ChartCard({ title, description, actions, metrics, footer, children, className, ...rest }: ChartCardProps) {
  const { t } = useKitI18n()
  return (
    <Card {...rest} className={['w-full', className].filter(Boolean).join(' ')}>
      <Card.Header className="flex-row flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Card.Title>{title}</Card.Title>
          {description && <Card.Description>{description}</Card.Description>}
        </div>
        {(metrics || actions) && (
          <div className="flex flex-wrap items-center gap-2">
            {metrics && (
              <ToggleButtonGroup
                aria-label={metrics['aria-label'] ?? t('chart.metric')}
                size="sm"
                selectionMode="single"
                disallowEmptySelection
                selectedKeys={[metrics.value]}
                onSelectionChange={(k) => {
                  const next = [...k][0]
                  if (next !== undefined) metrics.onChange(String(next))
                }}
              >
                {metrics.options.map((o, i) => (
                  <ToggleButton key={o.id} id={o.id}>
                    {i > 0 && <ToggleButtonGroup.Separator />}
                    {o.label}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            )}
            {actions}
          </div>
        )}
      </Card.Header>
      <Card.Content>{children}</Card.Content>
      {footer && <Card.Footer className="text-xs text-default">{footer}</Card.Footer>}
    </Card>
  )
}
