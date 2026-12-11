'use client'

import { useLayoutEffect, useState, type ReactNode } from 'react'
import { Button, Table } from '@heroui/react'
import { ChartLine, LayoutList } from '@gravity-ui/icons'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

/** Series color by fixed slot (never by rank). Slots beyond 8 should fold into "Other". */
export const seriesColor = (slot: number) => `var(--chart-${(slot % 8) + 1})`

export function niceTicks(min: number, max: number, count = 4): number[] {
  if (max === min) max = min + 1
  const raw = (max - min) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw
  const lo = Math.floor(min / step) * step
  const hi = Math.ceil(max / step) * step
  const out: number[] = []
  for (let v = lo; v <= hi + step / 2; v += step) out.push(Math.round(v * 1e6) / 1e6)
  return out
}

export const defaultFormat = (v: number) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2, notation: Math.abs(v) >= 10000 ? 'compact' : 'standard' }).format(v)

export interface TooltipRow {
  name: string
  value: string
  color?: string
}

/** Floating tooltip positioned in the chart's own box (HTML, so text wears text tokens). */
export function ChartTooltip({ x, y, title, rows, width }: { x: number; y: number; title?: ReactNode; rows: TooltipRow[]; width: number }) {
  const flip = x > width * 0.6
  return (
    <div
      role="presentation"
      className="pointer-events-none absolute z-10 min-w-36 rounded-2xl bg-overlay/95 px-3 py-2.5 text-xs text-overlay-foreground shadow-overlay backdrop-blur-sm"
      style={{ left: flip ? undefined : x + 12, right: flip ? width - x + 12 : undefined, top: Math.max(0, y - 12) }}
    >
      {title && <div className="mb-1.5 font-medium text-default">{title}</div>}
      <ul className="flex flex-col gap-0.5">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-2">
            {r.color && <span className="inline-block h-2.5 w-1 rounded-full" style={{ background: r.color }} aria-hidden />}
            <span className="text-default">{r.name}</span>
            <span className="ms-auto ps-4 font-semibold tabular-nums">{r.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Chart / table switch: every chart has a table view (relief rule for low-contrast slots). */
export function ChartFrame({
  title,
  description,
  table,
  children,
  actions,
  ...rest
}: DomProps & {
  title?: ReactNode
  description?: ReactNode
  table: { columns: string[]; rows: (string | number)[][] }
  children: ReactNode
  actions?: ReactNode
}) {
  const { t } = useKitI18n()
  const [asTable, setAsTable] = useState(false)
  return (
    <figure {...rest} className="flex w-full flex-col gap-3">
      {(
        <div className="flex flex-wrap items-start justify-between gap-3">
          <figcaption className="flex min-w-0 flex-col">
            {title && <span className="text-sm font-semibold text-foreground">{title}</span>}
            {description && <span className="text-xs text-default">{description}</span>}
          </figcaption>
          <div className="flex items-center gap-2">
            {actions}
            <Button
              size="sm"
              variant="ghost"
              isIconOnly
              aria-label={asTable ? t('chart.showChart') : t('chart.showTable')}
              aria-pressed={asTable}
              onPress={() => setAsTable((v) => !v)}
            >
              {asTable ? <ChartLine /> : <LayoutList />}
            </Button>
          </div>
        </div>
      )}
      {asTable ? (
        <Table variant="secondary">
          <Table.ScrollContainer className="max-h-80">
            <Table.Content aria-label={typeof title === 'string' ? t('chart.dataOf', { title }) : t('chart.data')}>
              <Table.Header>
                {table.columns.map((c, i) => (
                  <Table.Column key={c} isRowHeader={i === 0}>
                    {c}
                  </Table.Column>
                ))}
              </Table.Header>
              <Table.Body>
                {table.rows.map((r, i) => (
                  <Table.Row key={i}>
                    {r.map((cell, j) => (
                      <Table.Cell key={j} className={j ? 'tabular-nums' : undefined}>
                        {cell}
                      </Table.Cell>
                    ))}
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      ) : (
        children
      )}
    </figure>
  )
}

/** Width of an element, kept in sync with ResizeObserver (charts draw in real pixels so text never stretches). */
export function useWidth<T extends HTMLElement>(fallback = 600) {
  const [el, setEl] = useState<T | null>(null)
  const [width, setWidth] = useState(fallback)
  useLayoutEffect(() => {
    if (!el) return
    const update = () => setWidth(el.getBoundingClientRect().width || fallback)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [el, fallback])
  return [setEl, width] as const
}

export interface Pt {
  x: number
  y: number
}

/**
 * Smooth path through points using monotone cubic interpolation (Fritsch–Carlson):
 * curves stay soft but never overshoot the data, so peaks and dips are not invented.
 */
export function smoothPath(pts: Pt[]): string {
  const n = pts.length
  if (n === 0) return ''
  if (n < 3) return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('')
  const dx: number[] = []
  const slope: number[] = []
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x)
    slope.push((pts[i + 1].y - pts[i].y) / (dx[i] || 1))
  }
  const m: number[] = [slope[0]]
  for (let i = 1; i < n - 1; i++) {
    if (slope[i - 1] * slope[i] <= 0) m.push(0)
    else {
      const w1 = 2 * dx[i] + dx[i - 1]
      const w2 = dx[i] + 2 * dx[i - 1]
      m.push((w1 + w2) / (w1 / slope[i - 1] + w2 / slope[i]))
    }
  }
  m.push(slope[n - 2])
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3
    d += `C${(pts[i].x + h).toFixed(1)},${(pts[i].y + m[i] * h).toFixed(1)} ${(pts[i + 1].x - h).toFixed(1)},${(pts[i + 1].y - m[i + 1] * h).toFixed(1)} ${pts[i + 1].x.toFixed(1)},${pts[i + 1].y.toFixed(1)}`
  }
  return d
}

export function linePath(pts: Pt[]): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('')
}
