'use client'

import { useMemo, type ReactNode, type TdHTMLAttributes } from 'react'
import { CalendarDate, getLocalTimeZone } from '@internationalized/date'
import { Button, Popover } from '@heroui/react'
import type { DomProps } from '../_dom/dom'
import { useKitI18n, weekStartOf } from '../_i18n/i18n'

export interface CalendarEvent {
  id: string
  title: string
  /** YYYY-MM-DD */
  date: string
  /** HH:MM; none means all day. */
  time?: string
  end?: string
  /** Any CSS colour (a chart slot var works well). */
  color?: string
  /** Extra line in the details popover. */
  description?: string
}

export interface EventCalendarProps extends DomProps {
  /** Any day in the month to show. */
  month: CalendarDate
  events: CalendarEvent[]
  today?: CalendarDate
  /** Highlighted range, e.g. the agenda's range. */
  selected?: { start: CalendarDate; end: CalendarDate } | null
  onDayPress?: (day: CalendarDate) => void
  /** Custom event chip; the default is a pill that opens a details popover. */
  renderEvent?: (e: CalendarEvent) => ReactNode
  /** Events shown per day before "+N more". */
  maxPerDay?: number
  weekStartsOn?: 'mon' | 'sun'
  locale?: string
  /** Extra attributes and handlers for each day cell: drop targets, double-click to create, a test id. */
  getDayProps?: (day: CalendarDate) => TdHTMLAttributes<HTMLTableCellElement> & Record<`data-${string}`, string | undefined>
  /** "grid" when the cells are interactive (with getDayProps role="gridcell"). */
  tableRole?: 'table' | 'grid'
  className?: string
}

const iso = (d: CalendarDate) => d.toString()

export function EventPill({ e }: { e: CalendarEvent }) {
  return (
    <Popover>
      <Button size="sm" variant="ghost" className="h-auto min-h-0 w-full justify-start rounded-md p-0" aria-label={`${e.title}${e.time ? ` at ${e.time}` : ', all day'}`}>
        <span
          className="flex w-full items-center gap-1.5 truncate rounded-md bg-surface-secondary py-0.5 ps-1.5 pe-1 text-start text-[11px] font-medium"
          style={{ boxShadow: `inset 2px 0 0 ${e.color ?? 'var(--accent)'}` }}
        >
          {e.time && <span className="text-muted tabular-nums">{e.time}</span>}
          <span className="truncate">{e.title}</span>
        </span>
      </Button>
      <Popover.Content className="max-w-64">
        <Popover.Dialog>
          <Popover.Heading className="font-semibold">{e.title}</Popover.Heading>
          <p className="mt-1 text-sm text-muted">
            {e.date}
            {e.time ? ` · ${e.time}${e.end ? `–${e.end}` : ''}` : ' · all day'}
          </p>
          {e.description && <p className="mt-1 text-sm">{e.description}</p>}
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  )
}

/**
 * A month grid with events (FullCalendar / AntD Calendar month view): six weeks as a real table, today marked,
 * a highlighted range, event pills with details, and "+N more" when a day is busy.
 */
export function EventCalendar({ month, events, today, selected, onDayPress, renderEvent, maxPerDay = 3, weekStartsOn: weekStartsOnIn, locale: localeProp, getDayProps, tableRole, className, ...rest }: EventCalendarProps) {
  const { locale: pageLocale, t } = useKitI18n()
  const weekStartsOn = weekStartsOnIn ?? weekStartOf(localeProp ?? pageLocale)
  const locale = localeProp ?? pageLocale
  const tz = getLocalTimeZone()
  const weeks = useMemo(() => {
    const first = new CalendarDate(month.year, month.month, 1)
    const dow = first.toDate(tz).getDay()
    const offset = weekStartsOn === 'mon' ? (dow + 6) % 7 : dow
    const start = first.subtract({ days: offset })
    return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => start.add({ days: w * 7 + d })))
  }, [month, weekStartsOn, tz])
  const weekdays = weeks[0].map((d) => d.toDate(tz).toLocaleDateString(locale, { weekday: 'short' }))
  const byDay = useMemo(() => {
    const m = new Map<string, CalendarEvent[]>()
    for (const e of [...events].sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))) m.set(e.date, [...(m.get(e.date) ?? []), e])
    return m
  }, [events])
  const inSel = (d: CalendarDate) => Boolean(selected && d.compare(selected.start) >= 0 && d.compare(selected.end) <= 0)
  const title = new CalendarDate(month.year, month.month, 1).toDate(tz).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
  const draw = (e: CalendarEvent) => (renderEvent ? renderEvent(e) : <EventPill e={e} />)

  return (
    <table {...rest} role={tableRole === 'grid' ? 'grid' : undefined} className={`w-full table-fixed border-collapse ${className ?? ''}`} aria-label={rest['aria-label'] ?? title}>
      <thead>
        <tr>
          {weekdays.map((d) => (
            <th key={d} scope="col" className="border-b border-separator px-3 py-2.5 text-start text-xs font-medium text-muted">
              {d}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => (
          <tr key={iso(week[0])}>
            {week.map((d) => {
              const items = byDay.get(iso(d)) ?? []
              const outside = d.month !== month.month
              const isToday = today ? d.compare(today) === 0 : false
              const extra = items.length - maxPerDay
              const long = d.toDate(tz).toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })
              return (
                <td
                  key={iso(d)}
                  {...getDayProps?.(d)}
                  className={`h-28 border-e border-b border-separator p-1.5 align-top last:border-e-0 ${inSel(d) ? 'bg-accent-soft/60' : ''} ${outside ? 'text-muted' : ''} ${getDayProps?.(d)?.className ?? ''}`}
                >
                  {onDayPress ? (
                    <Button
                      isIconOnly
                      size="sm"
                      variant={isToday ? 'primary' : 'ghost'}
                      onPress={() => onDayPress(d)}
                      aria-label={`${long}${items.length ? `, ${items.length} event${items.length === 1 ? '' : 's'}` : ''}`}
                      aria-current={isToday ? 'date' : undefined}
                      className="size-7 min-w-0 rounded-full text-xs tabular-nums"
                    >
                      {d.day}
                    </Button>
                  ) : (
                    <span aria-current={isToday ? 'date' : undefined} className={`inline-flex size-7 items-center justify-center rounded-full text-xs tabular-nums ${isToday ? 'bg-accent text-accent-foreground' : ''}`}>
                      {d.day}
                    </span>
                  )}
                  <div className="mt-1 flex flex-col gap-1">
                    {items.slice(0, extra > 0 ? maxPerDay - 1 : maxPerDay).map((e) => (
                      <div key={e.id}>{draw(e)}</div>
                    ))}
                    {extra > 0 && (
                      <Popover>
                        <Button size="sm" variant="ghost" className="h-5 min-h-0 justify-start px-1.5 text-[11px] text-muted" aria-label={t('calendar.showAll', { count: items.length, day: long })}>
                          {t('calendar.more', { count: extra + 1 })}
                        </Button>
                        <Popover.Content className="w-60">
                          <Popover.Dialog aria-label={long} className="flex flex-col gap-1.5">
                            <Popover.Heading className="text-sm font-semibold">{long}</Popover.Heading>
                            {items.map((e) => (
                              <div key={e.id}>{draw(e)}</div>
                            ))}
                          </Popover.Dialog>
                        </Popover.Content>
                      </Popover>
                    )}
                  </div>
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
