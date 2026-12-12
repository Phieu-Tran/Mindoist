import { useMemo } from 'react';
import { CalendarDate } from '@internationalized/date';
import { useTranslation } from 'react-i18next';
import type { GCalEvent } from '@/hooks/useApi';
import type { Countdown, Task } from '@mindoist/shared/types';
import { TimeGrid, type TimeSlot } from '@/ui/composites/time-grid/component';
import type { CalendarEvent } from '@/ui/composites/event-calendar/component';
import { cn } from '@/lib/utils';
import { calendarProjectionToItems, type CalendarProjection } from '../projection';
import { dayKey, threeDayDates, weekDates, workWeekDates } from './time-grid';
import type { CalendarItem } from './types';
import { MonthGrid } from './MonthGrid';

export type GridCalendarView = 'dayGridMonth' | 'timeGridDay' | 'timeGrid3Day' | 'timeGrid5Day' | 'timeGridWeek';

export interface CalendarCreateSlot {
  title?: string;
  projectId?: string;
  color?: string;
  date: string;
  startAt?: string;
  endAt?: string;
  startTime?: string;
  endTime?: string;
  allDay: boolean;
}

interface Props {
  anchorDate: Date;
  projection: CalendarProjection | null;
  tasks: Task[];
  projects?: { id: string; name: string; color?: string | null }[];
  gcalEvents?: GCalEvent[];
  countdowns?: Countdown[];
  onSelectTask: (task: Task) => void;
  onCreateTask: (slot: CalendarCreateSlot) => Promise<void> | void;
  onTaskDrop?: (taskId: string, day: Date, startMinutes: number, allDay: boolean) => void;
  onBlockMove?: (blockId: string, day: Date, startMinutes: number) => void;
  onBlockResize?: (blockId: string, endMinutes: number) => void;
  onMoveDeadline?: (taskId: string, date: string, time: string | null) => void;
  view?: GridCalendarView;
}

/** The grid starts at 06:00, as it always has: the small hours are rarely planned. */
const START_HOUR = 6;
const HOUR_HEIGHT = 48;
const DEADLINE_MINUTES = 30;

const pad = (value: number) => String(value).padStart(2, '0');
const hhmm = (value: Date) => `${pad(value.getHours())}:${pad(value.getMinutes())}`;
const toMinutes = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
};
const fromMinutes = (minutes: number) => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
const dateFromKey = (key: string) => {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
};
const toCalendarDate = (date: Date) => new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate());

function externalItems(events: GCalEvent[], existing: CalendarItem[]): CalendarItem[] {
  const known = new Set(existing.filter(item => item.kind === 'external').map(item => item.event?.providerEventId ?? item.id));
  return events
    .filter(event => !known.has(event.id))
    .map(event => ({
      kind: 'external' as const,
      id: `google-${event.id}`,
      provider: 'google',
      start: new Date(event.start),
      end: event.end ? new Date(event.end) : new Date(event.start),
      allDay: event.start.length === 10,
      title: event.title,
    }));
}

function countdownItems(countdowns: Countdown[]): CalendarItem[] {
  return countdowns.filter(countdown => countdown.showInCalendar).map(countdown => {
    const target = new Date(countdown.targetDate);
    const allDay = target.getUTCHours() === 0 && target.getUTCMinutes() === 0 && target.getUTCSeconds() === 0;
    if (allDay) {
      const [year, month, day] = countdown.targetDate.slice(0, 10).split('-').map(Number);
      target.setFullYear(year, month - 1, day);
      target.setHours(0, 0, 0, 0);
    }
    return { kind: 'external' as const, id: `countdown-${countdown.id}`, provider: 'countdown', start: target, end: target, allDay, title: countdown.title };
  });
}

function slotTimes(slot: TimeSlot) {
  const start = dateFromKey(slot.date);
  start.setHours(0, toMinutes(slot.time), 0, 0);
  const end = dateFromKey(slot.date);
  end.setHours(0, toMinutes(slot.end), 0, 0);
  return { date: slot.date, startAt: start.toISOString(), endAt: end.toISOString(), startTime: slot.time, endTime: slot.end, allDay: false };
}

interface MappedEvent {
  event: CalendarEvent;
  item: CalendarItem;
}

/**
 * Mindoist's calendar items as kit events for the shown days: planned blocks and
 * other calendars' events at their times, deadlines as short marks, and all-day
 * blocks, deadlines, start→deadline ranges and countdowns in the all-day row.
 * A deadline already inside its task's own block on that day is not drawn twice.
 */
function toKitEvents(items: CalendarItem[], days: Date[]): MappedEvent[] {
  const keys = new Set(days.map(dayKey));
  const out: MappedEvent[] = [];
  const planned = new Map<string, [number, number][]>();
  for (const item of items) {
    if (item.kind !== 'block' || item.allDay) continue;
    const key = `${item.taskId}@${dayKey(item.start)}`;
    const start = item.start.getHours() * 60 + item.start.getMinutes();
    planned.set(key, [...(planned.get(key) ?? []), [start, Math.max(start, item.end.getHours() * 60 + item.end.getMinutes())]]);
  }
  const covered = (taskId: string, date: string, time: string | null) => {
    const ranges = planned.get(`${taskId}@${date}`);
    if (!ranges) return false;
    if (!time) return true;
    const minute = toMinutes(time);
    return ranges.some(([start, end]) => minute >= start && minute <= end);
  };
  const color = (item: CalendarItem) => (item.kind === 'external' ? 'var(--calendar-external-accent)' : item.identityColor);

  for (const item of items) {
    if (item.kind === 'range') {
      for (const key of keys) {
        if (item.startDate <= key && item.endDate >= key) out.push({ item, event: { id: `${item.id}@${key}`, title: item.title, date: key, color: color(item) } });
      }
      continue;
    }
    if (item.kind === 'deadline') {
      if (!keys.has(item.date) || covered(item.taskId, item.date, item.allDay ? null : item.time)) continue;
      out.push({
        item,
        event: item.allDay || !item.time
          ? { id: item.id, title: item.title, date: item.date, color: color(item) }
          : { id: item.id, title: item.title, date: item.date, time: item.time.slice(0, 5), end: fromMinutes(Math.min(24 * 60 - 1, toMinutes(item.time) + DEADLINE_MINUTES)), color: color(item) },
      });
      continue;
    }
    const key = dayKey(item.start);
    if (!keys.has(key)) continue;
    out.push({
      item,
      event: item.allDay
        ? { id: item.id, title: item.title, date: key, color: color(item) }
        : { id: item.id, title: item.title, date: key, time: hhmm(item.start), end: hhmm(item.end) === '00:00' ? '23:59' : hhmm(item.end), color: color(item) },
    });
  }
  return out;
}

/** One calendar for every view: the kit's TimeGrid for day, 3, 5 and 7 days, the kit's EventCalendar for the month. */
export function CalendarGridView({
  anchorDate,
  projection,
  tasks,
  projects,
  gcalEvents,
  countdowns,
  onSelectTask,
  onCreateTask,
  onTaskDrop,
  onBlockMove,
  onBlockResize,
  onMoveDeadline,
  view = 'timeGrid5Day',
}: Props) {
  const { t } = useTranslation('tasks');
  const days = useMemo(() => {
    if (view === 'timeGridDay') return [new Date(anchorDate)];
    if (view === 'timeGrid3Day') return threeDayDates(anchorDate);
    if (view === 'timeGridWeek') return weekDates(anchorDate);
    return workWeekDates(anchorDate);
  }, [anchorDate, view]);
  const tasksById = useMemo(() => new Map(tasks.map(task => [task.id, task])), [tasks]);
  const items = useMemo(() => {
    const projected = projection ? calendarProjectionToItems(projection, tasks, projects ?? []) : [];
    return [...projected, ...externalItems(gcalEvents ?? [], projected), ...countdownItems(countdowns ?? [])];
  }, [countdowns, gcalEvents, projection, projects, tasks]);
  const mapped = useMemo(() => (view === 'dayGridMonth' ? [] : toKitEvents(items, days)), [days, items, view]);
  const byId = useMemo(() => new Map(mapped.map(entry => [entry.event.id, entry.item])), [mapped]);

  if (view === 'dayGridMonth') {
    return (
      <MonthGrid
        anchorDate={anchorDate}
        items={items}
        tasksById={tasksById}
        onSelectTask={onSelectTask}
        onCreateAllDay={date => onCreateTask({ date, allDay: true })}
        onTaskDrop={onTaskDrop}
        onMoveDeadline={onMoveDeadline}
        onBlockMove={onBlockMove}
      />
    );
  }

  const now = new Date();
  // Open on the hour before now, on a whole hour, so the first label is not cut off.
  const scrollTo = fromMinutes(Math.max(START_HOUR, now.getHours() - 1) * 60);
  const taskOf = (item: CalendarItem | undefined) => (item && item.kind !== 'external' ? tasksById.get(item.taskId) : undefined);

  return (
    <div className="mindoist-calendar-grid min-h-0 flex-1" data-calendar-engine="kit-time-grid">
      <TimeGrid
        aria-label={t('sidebar.calendar')}
        start={toCalendarDate(days[0])}
        days={days.length}
        today={toCalendarDate(now)}
        startHour={START_HOUR}
        endHour={24}
        hourHeight={HOUR_HEIGHT}
        maxAllDay={2}
        step={15}
        scrollTo={scrollTo}
        height="fill"
        events={mapped.map(entry => entry.event)}
        isEventEditable={event => {
          const item = byId.get(event.id);
          return item?.kind === 'block' || (item?.kind === 'deadline' && Boolean(event.time));
        }}
        isEventResizable={event => byId.get(event.id)?.kind === 'block'}
        eventAttributes={event => {
          const item = byId.get(event.id);
          return {
            'data-calendar-kind': item?.kind,
            className: cn(
              'mindoist-calendar-event',
              item && item.kind !== 'external' && item.kind !== 'range' && item.completed && 'calendar-task-event-completed',
              item?.kind === 'block' && item.conflict && 'calendar-conflict-event',
              item?.kind === 'deadline' && 'is-deadline',
              item?.kind === 'external' && 'is-external',
            ),
          };
        }}
        onEventPress={event => {
          const task = taskOf(byId.get(event.id));
          if (task) onSelectTask(task);
        }}
        onEventChange={(id, slot) => {
          const item = byId.get(id);
          if (!item) return;
          if (item.kind === 'deadline') {
            onMoveDeadline?.(item.taskId, slot.date, slot.time);
            return;
          }
          if (item.kind !== 'block') return;
          const startChanged = slot.date !== dayKey(item.start) || slot.time !== hhmm(item.start);
          if (startChanged) onBlockMove?.(item.block.id, dateFromKey(slot.date), toMinutes(slot.time));
          else onBlockResize?.(item.block.id, toMinutes(slot.end));
        }}
        onCreate={slot => { void onCreateTask(slotTimes(slot)); }}
        onDropItem={(dropped, slot) => {
          if (dropped.kind === 'task') onTaskDrop?.(dropped.id, dateFromKey(slot.date), toMinutes(slot.time), false);
        }}
      />
    </div>
  );
}
