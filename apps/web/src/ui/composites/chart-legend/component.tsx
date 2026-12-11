'use client'

import type { ReactNode } from 'react'
import { ToggleButton } from '@heroui/react'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export interface LegendItem {
  id: string
  name: ReactNode
  color: string
  /** Optional value shown after the name (donut legends, totals). */
  value?: ReactNode
}

export interface ChartLegendProps extends DomProps {
  items: LegendItem[]
  /** Ids currently hidden; makes items toggle buttons when `onToggle` is set. */
  hidden?: Set<string>
  onToggle?: (id: string) => void
  orientation?: 'horizontal' | 'vertical'
  /** line: short stroke swatch · dot: round swatch · square: area/bar swatch. */
  shape?: 'dot' | 'line' | 'square'
  className?: string
}

function Swatch({ color, shape }: { color: string; shape: ChartLegendProps['shape'] }) {
  if (shape === 'line') return <span className="inline-block h-0.5 w-3 rounded-full" style={{ background: color }} aria-hidden />
  return <span className={`inline-block size-2.5 ${shape === 'square' ? 'rounded-[3px]' : 'rounded-full'}`} style={{ background: color }} aria-hidden />
}

/** Series key for charts; optionally toggles series (Tabler legend). Text stays in text tokens. */
export function ChartLegend({ items, hidden, onToggle, orientation = 'horizontal', shape = 'dot', className, ...rest }: ChartLegendProps) {
  const { t } = useKitI18n()
  return (
    <ul {...rest} className={`flex ${orientation === 'vertical' ? 'flex-col gap-2' : 'flex-wrap gap-x-4 gap-y-1'} text-xs ${className ?? ''}`} aria-label={t('chart.legend')}>
      {items.map((it) => {
        const off = hidden?.has(it.id)
        const content = (
          <>
            <Swatch color={off ? 'var(--default)' : it.color} shape={shape} />
            <span className={off ? 'text-default line-through' : 'text-foreground'}>{it.name}</span>
            {it.value !== undefined && <span className="ms-auto ps-2 font-medium tabular-nums text-foreground">{it.value}</span>}
          </>
        )
        return (
          <li key={it.id} className="flex items-center gap-1.5">
            {onToggle ? (
              <ToggleButton size="sm" variant="ghost" isSelected={!off} onChange={() => onToggle(it.id)} className="h-auto min-h-0 gap-1.5 px-1.5 py-0.5 text-xs font-normal">
                {content}
              </ToggleButton>
            ) : (
              content
            )}
          </li>
        )
      })}
    </ul>
  )
}
