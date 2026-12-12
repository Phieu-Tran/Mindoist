'use client'

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { CalendarDate, getLocalTimeZone } from '@internationalized/date'
import type { DomProps } from '../_dom/dom'
import { isKitDrag, readKitDrag, type KitDragItem } from '../_dom/drag'
import { useKitI18n } from '../_i18n/i18n'
import type { CalendarEvent } from '../event-calendar/component'

export type { CalendarEvent }

/** A day and a time span: where an event lands, or the slot picked to create one. */
export interface TimeSlot {
  /** YYYY-MM-DD */
  date: string
  /** HH:MM */
  time: string
  /** HH:MM */
  end: string
}

export interface TimeGridProps extends DomProps {
  /** First day shown. */
  start: CalendarDate
  /** Number of days: 1 (day), 3, 5 (work week) or 7 (week). */
  days?: number
  events: CalendarEvent[]
  today?: CalendarDate
  /** HH:MM; draws the current-time line on today. */
  now?: string
  startHour?: number
  endHour?: number
  /** Pixels per hour. */
  hourHeight?: number
  /** Minutes that drags and arrow keys snap to. */
  step?: number
  /** HH:MM scrolled into view first. */
  scrollTo?: string
  /** Height of the scrolling hours area (CSS length). */
  /** Max height of the scrolling hours; "fill" makes the grid fill its parent (which needs a height) and scroll inside. */
  height?: string
  /** An event was moved (drag or arrow keys) or resized (bottom edge or Shift + arrows). Makes events draggable. */
  onEventChange?: (id: string, slot: TimeSlot) => void
  /** A slot was picked: drag across empty time, double-click it, or Enter on a day column. Makes the grid creatable. */
  onCreate?: (slot: TimeSlot) => void
  onEventPress?: (e: CalendarEvent) => void
  /** A kit item (`setKitDrag`) was dropped on the grid: a task from PlannerPanel or TaskRow. */
  onDropItem?: (item: KitDragItem, slot: TimeSlot) => void
  /** Content of an event block; the default is its title and time. */
  renderEvent?: (e: CalendarEvent) => ReactNode
  /** With onEventChange: whether this event can be moved (default yes). Read-only events (another calendar) return false. */
  isEventEditable?: (e: CalendarEvent) => boolean
  /** With onEventChange: whether this event's end can be dragged (default: when it is editable). */
  isEventResizable?: (e: CalendarEvent) => boolean
  /**
   * Mindoist: all-day events shown per day before a "+N more" button that opens the whole row; all of them when not
   * set.
   */
  maxAllDay?: number
  /** Extra class and attributes for an event's box, e.g. a state class or a test id. */
  eventAttributes?: (e: CalendarEvent) => { className?: string } & Record<`data-${string}`, string | undefined>
  locale?: string
  className?: string
}

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + (m || 0)
}
const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

interface Drag {
  mode: 'move' | 'resize' | 'create'
  id?: string
  pointerId: number
  x0: number
  y0: number
  /** Minute and day under the pointer when it went down. */
  min0: number
  day0: number
  /** The event's own span when the drag started. */
  s0: number
  e0: number
  day: number
  s: number
  e: number
  moved: boolean
}

/** Side-by-side lanes for overlapping events (Google Calendar style): each event gets a lane and its cluster's lane count. */
function layout(items: { id: string; s: number; e: number }[]) {
  const out = new Map<string, { lane: number; lanes: number }>()
  const sorted = [...items].sort((a, b) => a.s - b.s || b.e - a.e)
  let cluster: typeof sorted = []
  let laneEnds: number[] = []
  let clusterEnd = -1
  const flush = () => {
    for (const it of cluster) out.set(it.id, { lane: out.get(it.id)!.lane, lanes: laneEnds.length })
    cluster = []
    laneEnds = []
  }
  for (const it of sorted) {
    if (it.s >= clusterEnd) flush()
    let lane = laneEnds.findIndex((end) => end <= it.s)
    if (lane < 0) lane = laneEnds.push(it.e) - 1
    else laneEnds[lane] = it.e
    out.set(it.id, { lane, lanes: 0 })
    cluster.push(it)
    clusterEnd = Math.max(clusterEnd, it.e)
  }
  flush()
  return out
}

/**
 * Hours down, days across (Google Calendar / FullCalendar timeGrid): day, 3-day, work week or week. Drag an event to
 * move it, drag its bottom edge to resize it, drag across empty time to create one, and drop tasks from a planner on it.
 * Every drag has a keyboard path.
 */
export function TimeGrid({
  start,
  days = 7,
  events,
  today,
  now,
  startHour = 0,
  endHour = 24,
  hourHeight = 48,
  step = 15,
  scrollTo = '08:00',
  height = '36rem',
  onEventChange,
  onCreate,
  onEventPress,
  onDropItem,
  renderEvent,
  isEventEditable,
  isEventResizable,
  maxAllDay,
  eventAttributes,
  locale: localeProp,
  className,
  ref,
  'aria-label': ariaLabel,
  ...rest
}: TimeGridProps) {
  const { locale: pageLocale, t } = useKitI18n()
  const locale = localeProp ?? pageLocale
  const tz = getLocalTimeZone()
  const dayList = useMemo(() => Array.from({ length: days }, (_, i) => start.add({ days: i })), [start, days])
  const lo = startHour * 60
  const hi = endHour * 60
  const pxPerMin = hourHeight / 60
  const scroller = useRef<HTMLDivElement>(null)
  const cols = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [cursor, setCursor] = useState<{
    day: number
    s: number
    e: number
  } | null>(null)
  const [dropAt, setDropAt] = useState<{
    day: number
    s: number
    e: number
  } | null>(null)
  const [said, setSaid] = useState('')
  const [allDayOpen, setAllDayOpen] = useState(false)
  const suppressClick = useRef(false)
  const hintId = useId()
  const dragRef = useRef<Drag | null>(null)
  useEffect(() => {
    dragRef.current = drag
  }, [drag])

  const editable = (ev: CalendarEvent) => Boolean(onEventChange) && (isEventEditable?.(ev) ?? true)
  const resizable = (ev: CalendarEvent) => editable(ev) && (isEventResizable?.(ev) ?? true)

  const dayName = (d: CalendarDate) =>
    d.toDate(tz).toLocaleDateString(locale, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    })
  const slotOf = (day: number, s: number, e: number): TimeSlot => ({
    date: dayList[day].toString(),
    time: fromMin(s),
    end: fromMin(e),
  })

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = Math.max(0, (toMin(scrollTo) - lo) * pxPerMin - 8)
    // Only on mount and when the hours change, not on every render.
  }, [scrollTo, lo, pxPerMin])

  const timed = events.filter((e) => e.time)
  const shownDays = new Set(dayList.map((d) => d.toString()))
  const allDay = events.filter((e) => !e.time && shownDays.has(e.date))
  const span = (e: CalendarEvent) => {
    const s = toMin(e.time!)
    return { s, e: Math.max(s + step, e.end ? toMin(e.end) : s + 60) }
  }

  /** Day index and snapped minute under a point in the page. */
  const at = (x: number, y: number) => {
    const r = cols.current!.getBoundingClientRect()
    const dir = getComputedStyle(cols.current!).direction === 'rtl' ? -1 : 1
    const fx = dir === 1 ? x - r.left : r.right - x
    const day = clamp(Math.floor((fx / Math.max(1, r.width)) * days), 0, days - 1)
    const raw = Number.isFinite(y) ? lo + (y - r.top) / pxPerMin : lo
    return {
      day,
      min: clamp(Math.round(raw / step) * step, lo, hi),
      floor: clamp(Math.floor(raw / step) * step, lo, hi - step),
    }
  }

  const begin = (e: ReactPointerEvent, mode: Drag['mode'], ev?: CalendarEvent) => {
    if (e.button !== 0) return
    suppressClick.current = false
    const p = at(e.clientX, e.clientY)
    const sp = ev ? span(ev) : { s: p.floor, e: p.floor + step }
    const day0 = ev
      ? Math.max(
          0,
          dayList.findIndex((d) => d.toString() === ev.date),
        )
      : p.day
    e.stopPropagation()
    setDrag({
      mode,
      id: ev?.id,
      pointerId: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      min0: mode === 'create' ? p.floor : p.min,
      day0,
      s0: sp.s,
      e0: sp.e,
      day: day0,
      s: sp.s,
      e: sp.e,
      moved: false,
    })
  }

  // While dragging, follow the pointer on the whole page and commit on release; Escape or a cancelled pointer undoes it.
  const dragPointer = drag?.pointerId
  useEffect(() => {
    if (dragPointer === undefined) return
    const move = (e: PointerEvent) => {
      if (e.pointerId !== dragPointer) return
      setDrag((d) => {
        if (!d) return d
        const moved = d.moved || Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 4
        if (!moved) return d
        const p = at(e.clientX, e.clientY)
        if (d.mode === 'move') {
          const len = d.e0 - d.s0
          const s = clamp(d.s0 + (p.min - d.min0), lo, hi - len)
          return { ...d, moved, day: p.day, s, e: s + len }
        }
        if (d.mode === 'resize') return { ...d, moved, e: clamp(p.min, d.s0 + step, hi) }
        const a = d.min0
        const b = p.min
        return {
          ...d,
          moved,
          day: d.day0,
          s: Math.min(a, b),
          e: Math.max(Math.max(a, b), Math.min(a, b) + step),
        }
      })
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== dragPointer) return
      const d = dragRef.current
      setDrag(null)
      if (!d?.moved) return
      suppressClick.current = true
      if (d.mode === 'create') onCreate?.(slotOf(d.day, d.s, d.e))
      else {
        const ev = events.find((x) => x.id === d.id)
        if (!ev) return
        onEventChange?.(ev.id, slotOf(d.day, d.s, d.e))
        setSaid(
          t('timegrid.moved', {
            title: ev.title,
            day: dayName(dayList[d.day]),
            from: fromMin(d.s),
            to: fromMin(d.e),
          }),
        )
      }
    }
    const cancel = (e: PointerEvent | globalThis.KeyboardEvent) => {
      if ('key' in e ? e.key === 'Escape' : e.pointerId === dragPointer) setDrag(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', cancel)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', cancel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragPointer])

  const eventKeys = (e: KeyboardEvent, ev: CalendarEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onEventPress?.(ev)
      return
    }
    if (!onEventChange || !editable(ev) || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
    if (e.shiftKey && !resizable(ev)) return
    e.preventDefault()
    const sp = span(ev)
    let day = Math.max(
      0,
      dayList.findIndex((d) => d.toString() === ev.date),
    )
    let { s, e: end } = sp
    const len = end - s
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const dm = e.key === 'ArrowUp' ? -step : step
      if (e.shiftKey) end = clamp(end + dm, s + step, hi)
      else {
        s = clamp(s + dm, lo, hi - len)
        end = s + len
      }
    } else day = clamp(day + ((e.key === 'ArrowRight') !== rtl ? 1 : -1), 0, days - 1)
    onEventChange(ev.id, slotOf(day, s, end))
    setSaid(
      t('timegrid.moved', {
        title: ev.title,
        day: dayName(dayList[day]),
        from: fromMin(s),
        to: fromMin(end),
      }),
    )
  }

  const columnKeys = (e: KeyboardEvent<HTMLDivElement>, day: number) => {
    if (!onCreate || e.target !== e.currentTarget) return
    const c =
      cursor && cursor.day === day
        ? cursor
        : {
            day,
            s: clamp(toMin(scrollTo), lo, hi - 30),
            e: clamp(toMin(scrollTo), lo, hi - 30) + 30,
          }
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
    let next = c
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const dm = e.key === 'ArrowUp' ? -30 : 30
      next = e.shiftKey
        ? { ...c, e: clamp(c.e + dm, c.s + 30, hi) }
        : {
            ...c,
            s: clamp(c.s + dm, lo, hi - (c.e - c.s)),
            e: clamp(c.s + dm, lo, hi - (c.e - c.s)) + (c.e - c.s),
          }
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const to = clamp(day + ((e.key === 'ArrowRight') !== rtl ? 1 : -1), 0, days - 1)
      ;(cols.current?.children[to] as HTMLElement | undefined)?.focus()
      next = { ...c, day: to }
    } else if (e.key === 'Enter') {
      onCreate(slotOf(c.day, c.s, c.e))
    } else if (e.key === 'Escape') {
      setCursor(null)
      return
    } else return
    e.preventDefault()
    setCursor(next)
    setSaid(`${dayName(dayList[next.day])}, ${t('timegrid.slot', { from: fromMin(next.s), to: fromMin(next.e) })}`)
  }

  const nowMin = now ? toMin(now) : null
  const todayIdx = today ? dayList.findIndex((d) => d.compare(today) === 0) : -1
  const gridCols = { gridTemplateColumns: `repeat(${days}, minmax(0, 1fr))` }
  const ghost = drag?.moved && drag.mode === 'create' ? { day: drag.day, s: drag.s, e: drag.e } : (dropAt ?? cursor)

  return (
    <div {...rest} ref={ref} role="group" aria-label={ariaLabel ?? t('timegrid.label')} className={['flex w-full flex-col text-sm select-none', height === 'fill' ? 'h-full min-h-0' : '', className].filter(Boolean).join(' ')}>
      {/* Day headings */}
      <div className="flex border-b border-separator">
        <div className="w-14 shrink-0" />
        <div className="grid flex-1" style={gridCols}>
          {dayList.map((d, i) => {
            const date = d.toDate(tz)
            const isToday = i === todayIdx
            return (
              <div key={d.toString()} className="flex flex-col items-center gap-0.5 border-s border-separator py-2" aria-current={isToday ? 'date' : undefined}>
                <span className={`text-xs ${isToday ? 'font-medium text-accent' : 'text-muted'}`}>{date.toLocaleDateString(locale, { weekday: 'short' })}</span>
                <span className={`inline-flex size-8 items-center justify-center rounded-full text-base tabular-nums ${isToday ? 'bg-accent font-semibold text-accent-foreground' : ''}`}>{d.day}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* All-day row */}
      {allDay.length > 0 && (
        <div className="flex border-b border-separator">
          <div className="flex w-14 shrink-0 items-center justify-end pe-2 text-[11px] text-muted">{t('timegrid.allDay')}</div>
          <div className="grid flex-1" style={gridCols}>
            {dayList.map((d) => {
              const dayAllDay = allDay.filter((e) => e.date === d.toString())
              const cap = maxAllDay != null && !allDayOpen ? maxAllDay : dayAllDay.length
              const hidden = dayAllDay.length - cap
              return (
              <div key={d.toString()} className="flex min-w-0 flex-col gap-1 border-s border-separator p-1">
                {dayAllDay
                  .slice(0, cap)
                  .map((e) => (
                    <div
                      key={e.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onEventPress?.(e)}
                      onKeyDown={(k) => (k.key === 'Enter' || k.key === ' ') && (k.preventDefault(), onEventPress?.(e))}
                      aria-label={`${e.title}, ${dayName(d)}, ${t('timegrid.allDay')}`}
                      className="truncate rounded-md bg-surface-secondary px-1.5 py-0.5 text-[11px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-focus"
                      style={{
                        boxShadow: `inset 2px 0 0 ${e.color ?? 'var(--accent)'}`,
                      }}
                    >
                      {e.title}
                    </div>
                  ))}
                {hidden > 0 && (
                  <button
                    type="button"
                    onClick={() => setAllDayOpen(true)}
                    className="rounded-md px-1.5 py-0.5 text-start text-[11px] font-medium text-muted outline-none hover:bg-default focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    {t('calendar.more', { count: hidden })}
                  </button>
                )}
                {allDayOpen && maxAllDay != null && dayAllDay.length > maxAllDay && (
                  <button
                    type="button"
                    onClick={() => setAllDayOpen(false)}
                    className="rounded-md px-1.5 py-0.5 text-start text-[11px] font-medium text-muted outline-none hover:bg-default focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    {t('timegrid.showLess')}
                  </button>
                )}
              </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Hours */}
      <div ref={scroller} className={height === 'fill' ? 'min-h-0 flex-1 overflow-y-auto' : 'overflow-y-auto'} style={height === 'fill' ? undefined : { maxHeight: height }} tabIndex={-1}>
        <div className="relative flex" style={{ height: (hi - lo) * pxPerMin }}>
          <div className="relative w-14 shrink-0" aria-hidden>
            {Array.from({ length: endHour - startHour }, (_, i) => (
              <span key={i} className="absolute end-2 -translate-y-1/2 text-[11px] text-muted tabular-nums" style={{ top: i * hourHeight }}>
                {i === 0 ? '' : fromMin((startHour + i) * 60)}
              </span>
            ))}
          </div>
          <div ref={cols} className="relative grid flex-1" style={gridCols}>
            {dayList.map((d, di) => {
              const dayEvents = timed.filter((e) => e.date === d.toString()).map((e) => ({ ev: e, ...span(e) }))
              const lanes = layout(dayEvents.map((x) => ({ id: x.ev.id, s: x.s, e: x.e })))
              const show = ghost && ghost.day === di ? ghost : null
              return (
                <div
                  key={d.toString()}
                  data-date={d.toString()}
                  tabIndex={onCreate ? 0 : undefined}
                  role={onCreate ? 'group' : undefined}
                  aria-label={onCreate ? t('timegrid.slotHint', { day: dayName(d) }) : undefined}
                  onKeyDown={(e) => columnKeys(e, di)}
                  onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setCursor((c) => (c?.day === di ? null : c))}
                  onPointerDown={(e) => onCreate && e.pointerType !== 'touch' && e.target === e.currentTarget && begin(e, 'create')}
                  onDoubleClick={(e) => {
                    if (!onCreate || e.target !== e.currentTarget) return
                    const p = at(e.clientX, e.clientY)
                    onCreate(slotOf(di, p.floor, Math.min(hi, p.floor + 60)))
                  }}
                  onDragOver={(e) => {
                    if (!onDropItem || !isKitDrag(e)) return
                    e.preventDefault()
                    const p = at(e.clientX, e.clientY)
                    setDropAt({
                      day: di,
                      s: p.floor,
                      e: Math.min(hi, p.floor + 60),
                    })
                  }}
                  onDragLeave={() => setDropAt(null)}
                  onDrop={(e) => {
                    const item = onDropItem ? readKitDrag(e) : null
                    setDropAt(null)
                    if (!item) return
                    e.preventDefault()
                    const p = at(e.clientX, e.clientY)
                    onDropItem!(item, slotOf(di, p.floor, Math.min(hi, p.floor + (item.duration ?? 60))))
                  }}
                  className={`relative border-s border-separator outline-none focus-visible:bg-accent-soft/30 ${di === todayIdx ? 'bg-accent-soft/20' : ''}`}
                >
                  {Array.from({ length: endHour - startHour }, (_, i) => (
                    <div key={i} className="pointer-events-none absolute inset-x-0 border-t border-separator" style={{ top: i * hourHeight }} aria-hidden />
                  ))}
                  {show && (
                    <div
                      className="pointer-events-none absolute inset-x-1 z-10 rounded-md border-2 border-dashed border-accent bg-accent-soft/60 px-1.5 text-[11px] font-medium text-accent tabular-nums"
                      style={{
                        top: (show.s - lo) * pxPerMin,
                        height: Math.max(12, (show.e - show.s) * pxPerMin),
                      }}
                      aria-hidden
                    >
                      {fromMin(show.s)}–{fromMin(show.e)}
                    </div>
                  )}
                  {dayEvents.map(({ ev, s, e }) => {
                    const dragging = drag?.id === ev.id && drag.moved
                    const l = lanes.get(ev.id) ?? { lane: 0, lanes: 1 }
                    const label = t('timegrid.event', {
                      title: ev.title,
                      day: dayName(d),
                      from: fromMin(s),
                      to: fromMin(e),
                    })
                    return (
                      <div
                        key={ev.id}
                        role="button"
                        tabIndex={0}
                        aria-label={label}
                        {...eventAttributes?.(ev)}
                        data-event-id={ev.id}
                        aria-describedby={editable(ev) ? hintId : undefined}
                        onPointerDown={(p) => editable(ev) && begin(p, 'move', ev)}
                        onClick={() => {
                          if (suppressClick.current) suppressClick.current = false
                          else onEventPress?.(ev)
                        }}
                        onKeyDown={(k) => eventKeys(k, ev)}
                        className={`absolute z-[1] flex flex-col overflow-hidden rounded-md border border-separator bg-surface-secondary px-1.5 text-start ${e - s < 30 ? 'justify-center py-0' : 'py-0.5'} text-[11px] leading-tight outline-none focus-visible:ring-2 focus-visible:ring-focus ${editable(ev) ? 'cursor-grab touch-none' : 'cursor-pointer'} ${dragging ? 'opacity-40' : ''} ${eventAttributes?.(ev)?.className ?? ''}`}
                        style={{
                          top: (s - lo) * pxPerMin + 1,
                          height: Math.max(16, (e - s) * pxPerMin - 2),
                          insetInlineStart: `calc(${(l.lane / l.lanes) * 100}% + 2px)`,
                          width: `calc(${100 / l.lanes}% - 4px)`,
                          boxShadow: `inset 3px 0 0 ${ev.color ?? 'var(--accent)'}`,
                        }}
                      >
                        {renderEvent ? (
                          renderEvent(ev)
                        ) : (
                          <>
                            <span className="truncate font-medium">{ev.title}</span>
                            {e - s >= 45 && (
                              <span className="truncate text-muted tabular-nums">
                                {fromMin(s)}–{fromMin(e)}
                              </span>
                            )}
                          </>
                        )}
                        {resizable(ev) && <span onPointerDown={(p) => begin(p, 'resize', ev)} className="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize" aria-hidden />}
                      </div>
                    )
                  })}
                  {drag?.moved && drag.mode !== 'create' && drag.day === di && (
                    <div
                      className="pointer-events-none absolute inset-x-1 z-20 rounded-md border border-accent bg-accent-soft px-1.5 py-0.5 text-[11px] font-medium shadow-md tabular-nums"
                      style={{
                        top: (drag.s - lo) * pxPerMin,
                        height: Math.max(14, (drag.e - drag.s) * pxPerMin),
                      }}
                      aria-hidden
                    >
                      {events.find((x) => x.id === drag.id)?.title}
                      <span className="block text-muted">
                        {fromMin(drag.s)}–{fromMin(drag.e)}
                      </span>
                    </div>
                  )}
                  {nowMin !== null && di === todayIdx && nowMin >= lo && nowMin <= hi && (
                    <div className="pointer-events-none absolute inset-x-0 z-[2] h-0.5 bg-danger" style={{ top: (nowMin - lo) * pxPerMin }} aria-hidden>
                      <span className="absolute -start-1 -top-1 size-2.5 rounded-full bg-danger" />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {onEventChange && (
        <p id={hintId} className="sr-only">
          {t('timegrid.eventHint')}
        </p>
      )}
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  )
}
