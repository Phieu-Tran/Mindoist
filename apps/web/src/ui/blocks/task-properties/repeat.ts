import { CalendarDate } from '@internationalized/date'

/** How a task repeats. Weekdays are 1 = Monday … 7 = Sunday (ISO 8601). */
export interface TaskRepeat {
  freq: 'day' | 'week' | 'month' | 'year'
  /** Every n days / weeks / months / years; 1 when left out. */
  interval?: number
  /** For `week`: the days it falls on. Left out: the due date's weekday. */
  weekdays?: number[]
  /** The next date counts from the due date (default) or from the day the task is completed (Todoist "every!"). */
  from?: 'due' | 'completion'
}

/** The choices of the Repeat menu, in order. `custom` opens the interval, unit and weekday fields. */
export type TaskRepeatPreset = 'daily' | 'weekdays' | 'weekly' | 'biweekly' | 'monthly' | 'yearly' | 'custom'

export const REPEAT_PRESETS: TaskRepeatPreset[] = ['daily', 'weekdays', 'weekly', 'biweekly', 'monthly', 'yearly', 'custom']

const PRESET_RULE: Record<Exclude<TaskRepeatPreset, 'custom'>, TaskRepeat> = {
  daily: { freq: 'day' },
  weekdays: { freq: 'week', weekdays: [1, 2, 3, 4, 5] },
  weekly: { freq: 'week' },
  biweekly: { freq: 'week', interval: 2 },
  monthly: { freq: 'month' },
  yearly: { freq: 'year' },
}

/** The rule a preset stands for (`custom` starts as every week). */
export function repeatFromPreset(p: TaskRepeatPreset, from?: TaskRepeat['from']): TaskRepeat {
  const r = p === 'custom' ? { freq: 'week' as const } : PRESET_RULE[p]
  return from && from !== 'due' ? { ...r, from } : { ...r }
}

const same = (a?: number[], b?: number[]) => (a ?? []).join() === (b ?? []).join()

/** The preset a rule matches, or `custom`. */
export function presetOf(r: TaskRepeat): TaskRepeatPreset {
  for (const [p, x] of Object.entries(PRESET_RULE) as [TaskRepeatPreset, TaskRepeat][])
    if (x.freq === r.freq && (x.interval ?? 1) === (r.interval ?? 1) && same(x.weekdays, r.weekdays)) return p
  return 'custom'
}

const DAY_CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const FREQ = { day: 'DAILY', week: 'WEEKLY', month: 'MONTHLY', year: 'YEARLY' } as const

/** RFC 5545 RRULE text ("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE"), for an API or an iCalendar file. `from` is not part of it. */
export function toRRule(r: TaskRepeat): string {
  const parts = [`FREQ=${FREQ[r.freq]}`]
  if ((r.interval ?? 1) > 1) parts.push(`INTERVAL=${r.interval}`)
  if (r.freq === 'week' && r.weekdays?.length) parts.push(`BYDAY=${[...r.weekdays].sort().map((d) => DAY_CODES[d - 1]).join(',')}`)
  return parts.join(';')
}

/** Reads FREQ, INTERVAL and BYDAY of an RRULE; null when FREQ is missing or not daily to yearly. */
export function fromRRule(text: string): TaskRepeat | null {
  const kv = Object.fromEntries(
    text
      .replace(/^RRULE:/i, '')
      .split(';')
      .map((p) => p.split('=') as [string, string])
      .map(([k, v]) => [k?.trim().toUpperCase(), v?.trim().toUpperCase()]),
  )
  const freq = (Object.entries(FREQ) as [TaskRepeat['freq'], string][]).find(([, v]) => v === kv.FREQ)?.[0]
  if (!freq) return null
  const r: TaskRepeat = { freq }
  const n = Number(kv.INTERVAL)
  if (n > 1) r.interval = Math.floor(n)
  if (freq === 'week' && kv.BYDAY) {
    const days = String(kv.BYDAY)
      .split(',')
      .map((d) => DAY_CODES.indexOf(d.slice(-2)) + 1)
      .filter((d) => d > 0)
    if (days.length) r.weekdays = days
  }
  return r
}

/** ISO weekday of a date: 1 = Monday … 7 = Sunday. */
export const isoWeekday = (d: CalendarDate) => ((new Date(d.year, d.month - 1, d.day).getDay() + 6) % 7) + 1

/**
 * The next date after `from` (a due date, or the completion date when `from: "completion"`). Months keep the day of the
 * month and fall back to the month's last day (Jan 31 → Feb 28).
 */
export function nextOccurrence(r: TaskRepeat, from: CalendarDate): CalendarDate {
  const n = Math.max(1, r.interval ?? 1)
  if (r.freq === 'day') return from.add({ days: n })
  if (r.freq === 'month') return from.add({ months: n })
  if (r.freq === 'year') return from.add({ years: n })
  const days = r.weekdays?.length ? r.weekdays : [isoWeekday(from)]
  const weekStart = (d: CalendarDate) => d.subtract({ days: isoWeekday(d) - 1 })
  const base = weekStart(from)
  for (let d = from.add({ days: 1 }), i = 0; i < 7 * n + 7; d = d.add({ days: 1 }), i++) {
    const weeks = Math.round((weekStart(d).toDate('UTC').getTime() - base.toDate('UTC').getTime()) / (7 * 86_400_000))
    if (weeks % n === 0 && days.includes(isoWeekday(d))) return d
  }
  return from.add({ weeks: n })
}
