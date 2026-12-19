'use client'

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { CalendarDate, getLocalTimeZone } from '@internationalized/date'
import { Button, Popover } from '@heroui/react'
import { Plus } from '@gravity-ui/icons'
import { mergeRefs, type DomProps } from '../_dom/dom'
import { isKitDrag, readKitDrag, setKitDrag, type KitDragItem } from '../_dom/drag'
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
  className?: string
  /**
   * Create on a day: double-click the day, press its "+" button (shown on hover and focus), or Enter on the day number
   * when there is no `onDayPress`.
   */
  onCreate?: (day: CalendarDate) => void
  /** Makes events draggable to another day; Alt + arrow keys move a focused event by a day (← →) or a week (↑ ↓). */
  onEventMove?: (id: string, day: CalendarDate) => void
  /** A kit item (`setKitDrag`, e.g. a task from PlannerPanel or TaskRow) was dropped on a day. */
  onDropItem?: (item: KitDragItem, day: CalendarDate) => void
  /** Leaves out the weeks at the end that hold no day of the month (a month then takes 4, 5 or 6 rows). */
  trimWeeks?: boolean
  /** Height of a week row in px, e.g. to fit the month in its container; the default is a fixed 7rem. */
  rowHeight?: number
  /** Smaller day numbers, padding and gaps, for a month that has to fit a short space. */
  compact?: boolean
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
export function EventCalendar({
  month,
  events,
  today,
  selected,
  onDayPress,
  renderEvent,
  maxPerDay = 3,
  weekStartsOn: weekStartsOnIn,
  locale: localeProp,
  className,
  onCreate,
  onEventMove,
  onDropItem,
  trimWeeks = false,
  rowHeight,
  compact = false,
  ref,
  ...rest
}: EventCalendarProps) {
  const { locale: pageLocale, t } = useKitI18n()
  const weekStartsOn = weekStartsOnIn ?? weekStartOf(localeProp ?? pageLocale)
  const locale = localeProp ?? pageLocale
  const tz = getLocalTimeZone()
  const weeks = useMemo(() => {
    const first = new CalendarDate(month.year, month.month, 1)
    const dow = first.toDate(tz).getDay()
    const offset = weekStartsOn === 'mon' ? (dow + 6) % 7 : dow
    const start = first.subtract({ days: offset })
    const all = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => start.add({ days: w * 7 + d })))
    // After the first row, a week that starts outside the month lies wholly in the next one.
    return trimWeeks ? all.filter((week, w) => w === 0 || week[0].month === month.month) : all
  }, [month, weekStartsOn, tz, trimWeeks])
  const weekdays = weeks[0].map((d) => d.toDate(tz).toLocaleDateString(locale, { weekday: 'short' }))
  const byDay = useMemo(() => {
    const m = new Map<string, CalendarEvent[]>()
    for (const e of [...events].sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))) m.set(e.date, [...(m.get(e.date) ?? []), e])
    return m
  }, [events])
  const inSel = (d: CalendarDate) => Boolean(selected && d.compare(selected.start) >= 0 && d.compare(selected.end) <= 0)
  const title = new CalendarDate(month.year, month.month, 1).toDate(tz).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
  const [over, setOver] = useState<string | null>(null)
  const [said, setSaid] = useState('')
  const refocus = useRef<string | null>(null)
  const root = useRef<HTMLTableElement>(null)
  const longOf = (d: CalendarDate) =>
    d.toDate(tz).toLocaleDateString(locale, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    })
  // A moved event is drawn in another cell, so focus follows it there.
  useEffect(() => {
    if (!refocus.current) return
    root.current?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(refocus.current)}"] button, [data-event-id="${CSS.escape(refocus.current)}"] [tabindex]`)?.focus()
    refocus.current = null
  }, [events])
  const moveTo = (e: CalendarEvent, day: CalendarDate) => {
    if (!onEventMove || e.date === iso(day)) return
    onEventMove(e.id, day)
    setSaid(t('calendar.moved', { title: e.title, day: longOf(day) }))
  }
  const moveKeys = (k: KeyboardEvent, e: CalendarEvent) => {
    if (!onEventMove || !k.altKey) return
    const rtl = getComputedStyle(k.currentTarget).direction === 'rtl'
    const by = {
      ArrowLeft: rtl ? 1 : -1,
      ArrowRight: rtl ? -1 : 1,
      ArrowUp: -7,
      ArrowDown: 7,
    }[k.key]
    if (!by) return
    k.preventDefault()
    const [y, m, d] = e.date.split('-').map(Number)
    refocus.current = e.id
    moveTo(e, new CalendarDate(y, m, d).add({ days: by }))
  }
  const draw = (e: CalendarEvent) => {
    const body = renderEvent ? renderEvent(e) : <EventPill e={e} />
    if (!onEventMove) return <div data-event-id={e.id}>{body}</div>
    return (
      <div data-event-id={e.id} draggable onDragStart={(d) => setKitDrag(d, { id: e.id, kind: 'event', title: e.title })} onKeyDown={(k) => moveKeys(k, e)} className="cursor-grab" title={t('calendar.moveHint')}>
        {body}
      </div>
    )
  }

  return (
    <>
      <table {...rest} ref={mergeRefs(root, ref)} className={`w-full table-fixed border-collapse ${className ?? ''}`} aria-label={title}>
        <thead>
          <tr>
            {weekdays.map((d) => (
              <th key={d} scope="col" className={`border-b border-separator px-3 text-start text-xs font-medium text-muted ${compact ? 'py-1.5' : 'py-2.5'}`}>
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
                const long = longOf(d)
                const press = onDayPress ?? onCreate
                return (
                  <td
                    key={iso(d)}
                    onDoubleClick={(e) => onCreate && !(e.target as HTMLElement).closest('[data-event-id], [role="dialog"]') && onCreate(d)}
                    onDragOver={(e) => {
                      if ((!onEventMove && !onDropItem) || !isKitDrag(e)) return
                      e.preventDefault()
                      setOver(iso(d))
                    }}
                    onDragLeave={() => setOver((o) => (o === iso(d) ? null : o))}
                    onDrop={(e) => {
                      setOver(null)
                      const item = readKitDrag(e)
                      if (!item) return
                      e.preventDefault()
                      const ev = item.kind === 'event' ? events.find((x) => x.id === item.id) : undefined
                      if (ev) moveTo(ev, d)
                      else onDropItem?.(item, d)
                    }}
                    style={rowHeight ? { height: rowHeight } : undefined}
                    className={`group border-e border-b border-separator align-top last:border-e-0 ${rowHeight ? '' : 'h-28'} ${compact ? 'p-1' : 'p-1.5'} ${inSel(d) ? 'bg-accent-soft/60' : ''} ${outside ? 'bg-surface-secondary/40 text-muted' : ''} ${over === iso(d) ? 'bg-accent-soft outline-2 -outline-offset-2 outline-accent outline-dashed' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      {press ? (
                        <Button
                          isIconOnly
                          size="sm"
                          variant={isToday ? 'primary' : 'ghost'}
                          onPress={() => press(d)}
                          aria-label={`${long}${items.length ? `, ${items.length} event${items.length === 1 ? '' : 's'}` : ''}`}
                          aria-current={isToday ? 'date' : undefined}
                          className={`min-w-0 rounded-full text-xs tabular-nums ${compact ? 'size-6' : 'size-7'} ${outside && !isToday ? 'text-muted' : ''}`}
                        >
                          {d.day}
                        </Button>
                      ) : (
                        <span
                          aria-current={isToday ? 'date' : undefined}
                          className={`inline-flex items-center justify-center rounded-full text-xs tabular-nums ${compact ? 'size-6' : 'size-7'} ${isToday ? 'bg-accent text-accent-foreground' : ''}`}
                        >
                          {d.day}
                        </span>
                      )}
                      {onCreate && (
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          onPress={() => onCreate(d)}
                          aria-label={t('calendar.newEvent', { day: long })}
                          className={`min-w-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 ${compact ? 'size-5' : 'size-6'}`}
                        >
                          <Plus className="size-3.5" />
                        </Button>
                      )}
                    </div>
                    <div className={`mt-1 flex flex-col ${compact ? 'gap-0.5' : 'gap-1'}`}>
                      {items.slice(0, extra > 0 ? maxPerDay - 1 : maxPerDay).map((e) => (
                        <div key={e.id}>{draw(e)}</div>
                      ))}
                      {extra > 0 && (
                        <Popover>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 min-h-0 justify-start px-1.5 text-[11px] text-muted"
                            aria-label={t('calendar.showAll', {
                              count: items.length,
                              day: long,
                            })}
                          >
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
      {onEventMove && (
        <p className="sr-only" aria-live="polite">
          {said}
        </p>
      )}
    </>
  )
}
