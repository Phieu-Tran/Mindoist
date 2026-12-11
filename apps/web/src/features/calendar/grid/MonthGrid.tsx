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

/** One item on one day, in the kit's EventPill look (inset identity bar on a secondary surface). */
function MonthChip({ item, task, onSelectTask }: { item: CalendarItem; task?: Task; onSelectTask: (task: Task) => void }) {
  const kind = item.kind;
  const taskId = item.kind === 'external' ? null : item.taskId;
  const identity = item.kind === 'external' ? 'var(--calendar-external-accent)' : item.identityColor;
  const completed = item.kind !== 'external' && item.completed;
  return (
    <button
      type="button"
      className={cn(
        'mindoist-month-event flex w-full min-w-0 items-center gap-1.5 truncate rounded-md bg-surface-secondary py-0.5 ps-1.5 pe-1 text-start text-[11px] font-medium text-foreground hover:bg-surface-tertiary',
        `is-${kind}`,
        completed && 'calendar-task-event-completed text-muted line-through',
        kind === 'external' && 'cursor-default text-muted',
      )}
      style={{ boxShadow: 'inset 2px 0 0 var(--calendar-identity-color)', '--calendar-identity-color': identity } as CSSProperties}
      onClick={() => task && onSelectTask(task)}
      title={item.title}
      draggable={kind === 'deadline'}
      onDragStart={event => {
        if (kind === 'deadline' && taskId) event.dataTransfer.setData('application/x-calendar-deadline', taskId);
      }}
    >
      {kind === 'deadline' && <span className="mindoist-month-deadline-shape shrink-0" aria-hidden="true" />}
      <span className="truncate">{item.title}</span>
    </button>
  );
}

/**
 * The month view: the kit's EventCalendar (six weeks, today marked, "+N more"
 * popover) with Mindoist's behaviour on each day — double-click or Enter adds
 * an all-day task, a task dragged from the planning panel lands on the day, a
 * deadline can be dragged to another day.
 */
export function MonthGrid({ anchorDate, items, tasksById, onSelectTask, onCreateAllDay, onTaskDrop, onMoveDeadline }: Props) {
  const dates = useMemo(() => monthDates(anchorDate), [anchorDate]);
  const today = toCalendarDate(new Date());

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
        today={today}
        weekStartsOn="mon"
        maxPerDay={MAX_PER_DAY}
        tableRole="grid"
        aria-label={anchorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        events={events}
        renderEvent={event => {
          const item = itemsByEventId.get(event.id);
          if (!item) return null;
          const task = item.kind === 'external' ? undefined : tasksById.get(item.taskId);
          return <MonthChip item={item} task={task} onSelectTask={onSelectTask} />;
        }}
        getDayProps={day => {
          const date = toDate(day);
          const key = day.toString();
          return {
            role: 'gridcell',
            tabIndex: 0,
            'aria-label': date.toLocaleDateString(),
            'data-calendar-month-day': key,
            className: cn('outline-none focus-visible:bg-accent-soft/40', day.compare(today) === 0 && 'mindoist-month-today'),
            onDoubleClick: () => onCreateAllDay(key),
            onKeyDown: event => {
              if (event.key === 'Enter' && event.target === event.currentTarget) onCreateAllDay(key);
            },
            onDragOver: event => event.preventDefault(),
            onDrop: event => {
              event.preventDefault();
              const taskId = event.dataTransfer.getData('application/x-panel-task');
              const deadlineTaskId = event.dataTransfer.getData('application/x-calendar-deadline');
              if (taskId) onTaskDrop?.(taskId, date, 9 * 60, true);
              else if (deadlineTaskId) onMoveDeadline?.(deadlineTaskId, key, null);
            },
          };
        }}
      />
    </div>
  );
}
