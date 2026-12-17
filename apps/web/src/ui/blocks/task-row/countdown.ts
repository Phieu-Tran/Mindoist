'use client'

import { useEffect, useState } from 'react'
import { useKitI18n } from '../../composites/_i18n/i18n'

/** How close a deadline is: drives the colour of the countdown. */
export type DueUrgency = 'overdue' | 'critical' | 'soon' | 'upcoming' | 'later'

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

export interface DueCountdown {
  urgency: DueUrgency
  overdue: boolean
  days: number
  hours: number
  minutes: number
}

/** Time left until (or past) `target`, at `now`. Rounded up to the minute, so "1 min" shows until the deadline passes. */
export function dueCountdown(target: Date | string | number, now: number = Date.now()): DueCountdown | null {
  const at = new Date(target).getTime()
  if (Number.isNaN(at)) return null
  const left = at - now
  const total = Math.max(1, Math.ceil(Math.abs(left) / MIN))
  return {
    urgency: left < 0 ? 'overdue' : left <= HOUR ? 'critical' : left <= DAY ? 'soon' : left <= 7 * DAY ? 'upcoming' : 'later',
    overdue: left < 0,
    days: Math.floor(total / 1440),
    hours: Math.floor((total % 1440) / 60),
    minutes: total % 60,
  }
}

/** Text colour for each urgency, from the theme's status tokens. */
export const URGENCY_CLASS: Record<DueUrgency, string> = {
  overdue: 'text-danger',
  critical: 'text-danger',
  soon: 'text-warning',
  upcoming: 'text-accent',
  later: 'text-muted',
}

/**
 * A live countdown to a deadline ("2 h 15 min left", "3 days overdue"), in the kit's words, re-rendered every 30 s. Returns
 * null with no deadline or when `stopped` (the task is done). Overdue by a day or more drops the hours: "46 days overdue"
 * reads at a glance, "46 days 12 h overdue" does not.
 */
export function useDueCountdown(target: Date | string | number | null | undefined, stopped?: boolean) {
  const { t, number } = useKitI18n()
  const [now, setNow] = useState(() => Date.now())
  const live = target != null && !stopped
  const ms = target == null ? null : new Date(target).getTime()
  useEffect(() => {
    if (!live) return
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [live, ms])
  if (!live) return null
  const c = dueCountdown(target, now)
  if (!c) return null
  const span =
    c.days > 0
      ? c.overdue || c.hours === 0
        ? t('countdown.days', { days: number(c.days) })
        : t('countdown.daysHours', { days: number(c.days), hours: number(c.hours) })
      : c.hours > 0
        ? c.minutes === 0
          ? t('countdown.hours', { hours: number(c.hours) })
          : t('countdown.hoursMinutes', { hours: number(c.hours), minutes: number(c.minutes) })
        : t('countdown.minutes', { minutes: number(c.minutes) })
  return { ...c, label: t(c.overdue ? 'countdown.overdue' : 'countdown.left', { span }), at: new Date(target) }
}
