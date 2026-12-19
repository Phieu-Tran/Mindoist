import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { CalendarDate } from '@internationalized/date';
import type { Task } from '@mindoist/shared/types';
import { EventCalendar, type CalendarEvent } from '@/ui/composites/event-calendar/component';
import { cn } from '@/lib/utils';
import type { CalendarItem } from './types';
import { dayKey, monthDates } from './time-grid';

interface Props {
  anchorDate: Date;
  items: CalendarItem[];
  tasksById: Map<string, Task>;
  onSelectTask: (task: Task) => void;
  onCreateAllDay: (date: string) => void;
  onTaskDrop?: (taskId: string, day: Date, startMinutes: number, allDay: boolean) => void;
  onMoveDeadline?: (taskId: string, date: string, time: string | null) => void;
  onBlockMove?: (blockId: string, day: Date, startMinutes: number) => void;
}

const MAX_PER_DAY = 3;
/** A week row never gets shorter than the day number and one line; below that the month scrolls. */
const MIN_ROW_HEIGHT = 58;
/** Cell padding, the day number and the gap under it, in the compact month. */
const ROW_CHROME = 35;
/** One chip (or the "+N more" line) and the gap above the next one. */
const LINE_HEIGHT = 22;
const MAX_LINES = 6;

/** Weeks (Monday first) that hold a day of the month: 4, 5 or 6. */
function weeksInMonth(anchor: Date): number {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const days = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  return Math.ceil((((first.getDay() + 6) % 7) + days) / 7);
}

function itemAppearsOn(item: CalendarItem, key: string): boolean {
  if (item.kind === 'deadline') return item.date === key;
  if (item.kind === 'range') return item.startDate <= key && item.endDate >= key;
  return dayKey(item.start) === key;
}

const hhmm = (date: Date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

/** The start time a month pill shows in front of its title, as the kit's EventPill does; none for all-day items. */
function itemTime(item: CalendarItem): string | undefined {
  if (item.kind === 'deadline') return item.time ?? undefined;
  if (item.kind === 'range') return undefined;
  return item.allDay ? undefined : hhmm(item.start);
}

const toCalendarDate = (date: Date) => new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
const toDate = (day: CalendarDate) => new Date(day.year, day.month - 1, day.day);

/** One item on one day, in the kit's EventPill look (identity bar on a secondary surface). */
function MonthChip({ item, time, task, onSelectTask }: { item: CalendarItem; time?: string; task?: Task; onSelectTask: (task: Task) => void }) {
  const kind = item.kind;
  const identity = item.kind === 'external' ? 'var(--calendar-external-accent)' : item.identityColor;
  const completed = item.kind !== 'external' && item.completed;
  return (
    <button
      type="button"
      className={cn(
        'mindoist-month-event flex w-full min-w-0 items-center gap-1.5 truncate rounded-md bg-surface-secondary py-0.5 ps-1.5 pe-1 text-start text-[11px] leading-4 font-medium text-foreground hover:bg-surface-tertiary',
        `is-${kind}`,
        completed && 'calendar-task-event-completed text-muted',
        kind === 'external' && 'cursor-default text-muted',
      )}
      style={{ boxShadow: 'inset 2px 0 0 var(--calendar-identity-color)', '--calendar-identity-color': identity } as CSSProperties}
      onClick={() => task && onSelectTask(task)}
      title={item.title}
    >
      {kind === 'deadline' && <span className="mindoist-month-deadline-shape shrink-0" aria-hidden="true" />}
      {time && <span className="shrink-0 font-normal text-muted tabular-nums">{time}</span>}
      <span className={cn('truncate', completed && 'line-through')}>{item.title}</span>
    </button>
  );
}

/**
 * The month view is the kit's EventCalendar with its own editing: double-click a
 * day (or its "+") to add an all-day task, drag a deadline or an all-day block to
 * another day (Alt + arrows from the keyboard), and drop a task from the planning
 * panel onto a day. The whole month fits the card: its weeks share the height, and
 * a day shows as many lines as its row has room for before "+N more".
 */
export function MonthGrid({ anchorDate, items, tasksById, onSelectTask, onCreateAllDay, onTaskDrop, onMoveDeadline, onBlockMove }: Props) {
  const dates = useMemo(() => monthDates(anchorDate), [anchorDate]);
  const weeks = weeksInMonth(anchorDate);
  const frame = useRef<HTMLDivElement>(null);
  const [rowHeight, setRowHeight] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      const available = element.clientHeight - (element.querySelector('thead')?.offsetHeight ?? 0);
      // No layout (tests, a hidden tab): keep the kit's own fixed rows.
      setRowHeight(available > 0 ? Math.max(MIN_ROW_HEIGHT, Math.floor(available / weeks)) : undefined);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [weeks]);
  const maxPerDay = rowHeight ? Math.min(MAX_LINES, Math.max(1, Math.floor((rowHeight - ROW_CHROME) / LINE_HEIGHT))) : MAX_PER_DAY;

  // EventCalendar takes one event per day; a multi-day range appears on every day it covers.
  const { events, itemsByEventId } = useMemo(() => {
    const list: CalendarEvent[] = [];
    const lookup = new Map<string, CalendarItem>();
    for (const date of dates) {
      const key = dayKey(date);
      const today = items.filter(item => itemAppearsOn(item, key));
      // A task already planned that day shows once, as its block, not again as its deadline.
      const blocked = new Set(today.flatMap(item => (item.kind === 'block' ? [item.taskId] : [])));
      const shown = today
        .filter(item => !(item.kind === 'deadline' && blocked.has(item.taskId)))
        .map(item => ({ item, time: itemTime(item) }))
        .sort((left, right) => (left.time ?? '').localeCompare(right.time ?? ''));
      for (const { item, time } of shown) {
        const id = `${item.id}@${key}`;
        lookup.set(id, item);
        list.push({ id, title: item.title, date: key, time });
      }
    }
    return { events: list, itemsByEventId: lookup };
  }, [dates, items]);

  return (
    <div ref={frame} className="mindoist-month-view min-h-0 flex-1 overflow-y-auto">
      <EventCalendar
        month={toCalendarDate(anchorDate)}
        today={toCalendarDate(new Date())}
        weekStartsOn="mon"
        maxPerDay={maxPerDay}
        trimWeeks
        compact
        rowHeight={rowHeight}
        aria-label={anchorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        events={events}
        renderEvent={event => {
          const item = itemsByEventId.get(event.id);
          if (!item) return null;
          const task = item.kind === 'external' ? undefined : tasksById.get(item.taskId);
          return <MonthChip item={item} time={event.time} task={task} onSelectTask={onSelectTask} />;
        }}
        onCreate={day => onCreateAllDay(day.toString())}
        onEventMove={(id, day) => {
          const item = itemsByEventId.get(id);
          if (item?.kind === 'deadline') onMoveDeadline?.(item.taskId, day.toString(), item.time);
          else if (item?.kind === 'block') onBlockMove?.(item.block.id, toDate(day), item.start.getHours() * 60 + item.start.getMinutes());
        }}
        onDropItem={(dropped, day) => {
          if (dropped.kind === 'task') onTaskDrop?.(dropped.id, toDate(day), 9 * 60, true);
        }}
      />
    </div>
  );
}
