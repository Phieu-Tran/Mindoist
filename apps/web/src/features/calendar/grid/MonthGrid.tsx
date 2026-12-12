import { useMemo, type CSSProperties } from 'react';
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

const MAX_PER_DAY = 4;

function itemAppearsOn(item: CalendarItem, key: string): boolean {
  if (item.kind === 'deadline') return item.date === key;
  if (item.kind === 'range') return item.startDate <= key && item.endDate >= key;
  if (item.kind === 'block') return item.allDay && dayKey(item.start) === key;
  return item.allDay && dayKey(item.start) === key;
}

const toCalendarDate = (date: Date) => new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
const toDate = (day: CalendarDate) => new Date(day.year, day.month - 1, day.day);

/** One item on one day, in the kit's EventPill look (identity bar on a secondary surface). */
function MonthChip({ item, task, onSelectTask }: { item: CalendarItem; task?: Task; onSelectTask: (task: Task) => void }) {
  const kind = item.kind;
  const identity = item.kind === 'external' ? 'var(--calendar-external-accent)' : item.identityColor;
  const completed = item.kind !== 'external' && item.completed;
  return (
    <button
      type="button"
      className={cn(
        'mindoist-month-event flex w-full min-w-0 items-center gap-1.5 truncate rounded-md bg-surface-secondary py-0.5 ps-1.5 pe-1 text-start text-[11px] font-medium text-foreground hover:bg-surface-tertiary',
        `is-${kind}`,
        completed && 'calendar-task-event-completed text-muted',
        kind === 'external' && 'cursor-default text-muted',
      )}
      style={{ boxShadow: 'inset 2px 0 0 var(--calendar-identity-color)', '--calendar-identity-color': identity } as CSSProperties}
      onClick={() => task && onSelectTask(task)}
      title={item.title}
    >
      {kind === 'deadline' && <span className="mindoist-month-deadline-shape shrink-0" aria-hidden="true" />}
      <span className={cn('truncate', completed && 'line-through')}>{item.title}</span>
    </button>
  );
}

/**
 * The month view is the kit's EventCalendar with its own editing: double-click a
 * day (or its "+") to add an all-day task, drag a deadline or an all-day block to
 * another day (Alt + arrows from the keyboard), and drop a task from the planning
 * panel onto a day.
 */
export function MonthGrid({ anchorDate, items, tasksById, onSelectTask, onCreateAllDay, onTaskDrop, onMoveDeadline, onBlockMove }: Props) {
  const dates = useMemo(() => monthDates(anchorDate), [anchorDate]);

  // EventCalendar takes one event per day; a multi-day range appears on every day it covers.
  const { events, itemsByEventId } = useMemo(() => {
    const list: CalendarEvent[] = [];
    const lookup = new Map<string, CalendarItem>();
    for (const date of dates) {
      const key = dayKey(date);
      for (const item of items) {
        if (!itemAppearsOn(item, key)) continue;
        const id = `${item.id}@${key}`;
        lookup.set(id, item);
        list.push({ id, title: item.title, date: key });
      }
    }
    return { events: list, itemsByEventId: lookup };
  }, [dates, items]);

  return (
    <div className="mindoist-month-view min-h-0 flex-1 overflow-y-auto">
      <EventCalendar
        month={toCalendarDate(anchorDate)}
        today={toCalendarDate(new Date())}
        weekStartsOn="mon"
        maxPerDay={MAX_PER_DAY}
        aria-label={anchorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        events={events}
        renderEvent={event => {
          const item = itemsByEventId.get(event.id);
          if (!item) return null;
          const task = item.kind === 'external' ? undefined : tasksById.get(item.taskId);
          return <MonthChip item={item} task={task} onSelectTask={onSelectTask} />;
        }}
        onCreate={day => onCreateAllDay(day.toString())}
        onEventMove={(id, day) => {
          const item = itemsByEventId.get(id);
          if (item?.kind === 'deadline') onMoveDeadline?.(item.taskId, day.toString(), null);
          else if (item?.kind === 'block') onBlockMove?.(item.block.id, toDate(day), item.start.getHours() * 60 + item.start.getMinutes());
        }}
        onDropItem={(dropped, day) => {
          if (dropped.kind === 'task') onTaskDrop?.(dropped.id, toDate(day), 9 * 60, true);
        }}
      />
    </div>
  );
}
