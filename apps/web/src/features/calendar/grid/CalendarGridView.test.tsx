import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Task, TimeBlock } from '@mindoist/shared/types';
import type { CalendarProjection } from '../projection';
import { CalendarGridView } from './CalendarGridView';

const makeTask = (id: string, title: string, overrides: Partial<Task> = {}): Task => ({
  id, userId: 'user-1', projectId: null, projectColumnId: null, sectionId: null,
  parentId: null, title, description: null, color: null, priority: 1,
  deadline: null, startDate: null, estimateMin: 60, rrule: null, recurringResetMode: null,
  recurrenceBasis: null, pomodoroCount: 0, completedAt: null, sortOrder: 0,
  createdAt: '2026-08-01T00:00:00Z', updatedAt: '2026-08-12T10:00:00Z', deletedAt: null,
  tagIds: [], ...overrides,
});

const timeBlock = (taskId: string, overrides: Partial<TimeBlock> = {}): TimeBlock => ({
  id: `block-${taskId}`, userId: 'user-1', taskId,
  startAt: '2026-08-12T09:00:00', endAt: '2026-08-12T10:00:00',
  timeZone: 'Asia/Ho_Chi_Minh', allDay: false, source: 'MANUAL',
  createdAt: '2026-08-01T00:00:00Z', updatedAt: '2026-08-01T00:00:00Z', deletedAt: null,
  ...overrides,
});

const deadlineOf = (task: Task) => ({
  id: `deadline-${task.id}`, taskId: task.id, title: task.title, startDate: null, date: task.deadline!.date,
  time: task.deadline?.time ?? null, timeZone: task.deadline?.time ? 'Asia/Ho_Chi_Minh' : null,
  completedAt: task.completedAt, priority: 1, projectId: null, colorOverride: null,
});

const dayColumns = () => screen.getAllByRole('group', { name: /Enter creates an event/ });
const anchor = new Date('2026-08-12T12:00:00');

describe('CalendarGridView (kit TimeGrid)', () => {
  it('renders a Monday-Friday working week by default', () => {
    render(<CalendarGridView anchorDate={new Date('2026-08-16T12:00:00')} projection={null} tasks={[]} onSelectTask={vi.fn()} onCreateTask={vi.fn()} />);
    const columns = dayColumns();
    expect(columns).toHaveLength(5);
    expect(columns[0]).toHaveAttribute('data-date', '2026-08-10');
    expect(columns[4]).toHaveAttribute('data-date', '2026-08-14');
    expect(document.querySelector('[data-calendar-engine="kit-time-grid"]')).toBeTruthy();
  });

  it.each([
    ['timeGridDay', 1],
    ['timeGrid3Day', 3],
    ['timeGridWeek', 7],
  ] as const)('renders %s with %i day columns', (view, expectedDays) => {
    render(<CalendarGridView anchorDate={anchor} projection={null} tasks={[]} view={view} onSelectTask={vi.fn()} onCreateTask={vi.fn()} />);
    expect(dayColumns()).toHaveLength(expectedDays);
  });

  it('creates a timed slot from the keyboard and hands it to the create flow', () => {
    const onCreateTask = vi.fn();
    render(<CalendarGridView anchorDate={anchor} projection={null} tasks={[]} view="timeGridDay" onSelectTask={vi.fn()} onCreateTask={onCreateTask} />);
    const column = dayColumns()[0];
    column.focus();
    fireEvent.keyDown(column, { key: 'Enter' });
    expect(onCreateTask).toHaveBeenCalledWith(expect.objectContaining({
      date: '2026-08-12',
      allDay: false,
      startTime: expect.stringMatching(/^\d\d:\d\d$/),
      endTime: expect.stringMatching(/^\d\d:\d\d$/),
    }));
  });

  it('opens the task when one of its events is pressed', () => {
    const task = makeTask('focus', 'Deep focus');
    const onSelectTask = vi.fn();
    render(<CalendarGridView anchorDate={anchor} projection={{ timeBlocks: [timeBlock(task.id)], deadlines: [], externalEvents: [] }}
      tasks={[task]} view="timeGridDay" onSelectTask={onSelectTask} onCreateTask={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Deep focus/ }));
    expect(onSelectTask).toHaveBeenCalledWith(task);
  });

  it('draws a task once when its deadline falls inside its own planned block', () => {
    const covered = makeTask('covered', 'Standup', { deadline: { date: '2026-08-12', time: '09:30', timeZone: 'Asia/Ho_Chi_Minh' } });
    const later = makeTask('later', 'Ship report', { deadline: { date: '2026-08-12', time: '15:00', timeZone: 'Asia/Ho_Chi_Minh' } });
    const untimed = makeTask('untimed', 'Write notes', { deadline: { date: '2026-08-12' } });
    const tasks = [covered, later, untimed];
    const projection: CalendarProjection = {
      timeBlocks: tasks.map(task => timeBlock(task.id)),
      deadlines: tasks.map(deadlineOf),
      externalEvents: [],
    };
    const { container } = render(<CalendarGridView anchorDate={anchor} projection={projection} tasks={tasks} view="timeGridDay" onSelectTask={vi.fn()} onCreateTask={vi.fn()} />);

    expect(container.querySelectorAll('[data-calendar-kind="block"]')).toHaveLength(3);
    // 09:30 sits inside Standup's 09:00–10:00 block: no extra marker.
    expect(screen.getAllByRole('button', { name: /^Standup/ })).toHaveLength(1);
    // 15:00 is outside the block: the deadline keeps its own marker.
    expect(container.querySelectorAll('[data-calendar-kind="deadline"]')).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /^Ship report/ })).toHaveLength(2);
    // An untimed deadline on a day the task is already blocked does not repeat in the all-day row.
    expect(screen.queryByRole('button', { name: /Write notes, .*All day/ })).not.toBeInTheDocument();
  });

  it('marks completed, deadline and conflicting events through data attributes and classes', () => {
    const done = makeTask('done', 'Completed focus', { completedAt: '2026-08-12T10:00:00Z' });
    const due = makeTask('due', 'Due at four', { deadline: { date: '2026-08-12', time: '16:00', timeZone: 'Asia/Ho_Chi_Minh' } });
    const { container } = render(<CalendarGridView anchorDate={anchor}
      projection={{ timeBlocks: [timeBlock(done.id)], deadlines: [deadlineOf(due)], externalEvents: [] }}
      tasks={[done, due]} view="timeGridDay" onSelectTask={vi.fn()} onCreateTask={vi.fn()} />);
    expect(container.querySelector('[data-calendar-kind="block"]')).toHaveClass('calendar-task-event-completed');
    expect(container.querySelector('[data-calendar-kind="deadline"]')).toHaveClass('is-deadline');
  });

  it('moves a block with the keyboard and saves it through onBlockMove', () => {
    const task = makeTask('move', 'Move me');
    const onBlockMove = vi.fn();
    const onBlockResize = vi.fn();
    render(<CalendarGridView anchorDate={anchor} view="timeGridDay"
      projection={{ timeBlocks: [timeBlock(task.id)], deadlines: [], externalEvents: [] }} tasks={[task]}
      onSelectTask={vi.fn()} onCreateTask={vi.fn()} onBlockMove={onBlockMove} onBlockResize={onBlockResize} />);
    const event = screen.getByRole('button', { name: /^Move me/ });
    fireEvent.keyDown(event, { key: 'ArrowDown' });
    expect(onBlockMove).toHaveBeenCalledWith('block-move', expect.any(Date), 9 * 60 + 15);
    fireEvent.keyDown(screen.getByRole('button', { name: /^Move me/ }), { key: 'ArrowDown', shiftKey: true });
    expect(onBlockResize).toHaveBeenCalled();
  });

  it('keeps deadlines movable but not resizable', () => {
    const due = makeTask('due', 'Due at four', { deadline: { date: '2026-08-12', time: '16:00', timeZone: 'Asia/Ho_Chi_Minh' } });
    const onMoveDeadline = vi.fn();
    const onBlockResize = vi.fn();
    render(<CalendarGridView anchorDate={anchor} view="timeGridDay"
      projection={{ timeBlocks: [], deadlines: [deadlineOf(due)], externalEvents: [] }} tasks={[due]}
      onSelectTask={vi.fn()} onCreateTask={vi.fn()} onMoveDeadline={onMoveDeadline} onBlockResize={onBlockResize} />);
    const marker = screen.getByRole('button', { name: /^Due at four/ });
    fireEvent.keyDown(marker, { key: 'ArrowDown', shiftKey: true });
    expect(onBlockResize).not.toHaveBeenCalled();
    fireEvent.keyDown(marker, { key: 'ArrowDown' });
    expect(onMoveDeadline).toHaveBeenCalledWith('due', '2026-08-12', '16:15');
  });

  it('shows all-day deadlines in the all-day row', () => {
    const allDay = makeTask('all-day', 'Pay rent', { deadline: { date: '2026-08-12' } });
    render(<CalendarGridView anchorDate={anchor} view="timeGridDay"
      projection={{ timeBlocks: [], deadlines: [deadlineOf(allDay)], externalEvents: [] }} tasks={[allDay]}
      onSelectTask={vi.fn()} onCreateTask={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Pay rent, .*All day/ })).toBeInTheDocument();
  });

  // The month has to fit one screen: it draws only the weeks that hold one of its days.
  it.each([
    ['2026-08-12', 6, '2026-07-27', '2026-09-06'], // starts on a Saturday, 31 days
    ['2026-12-18', 5, '2026-11-30', '2027-01-03'],
    ['2027-02-10', 4, '2027-02-01', '2027-02-28'], // Monday the 1st, 28 days
  ])('shows %s as a month of %i weeks', (date, weeks, first, last) => {
    const { container } = render(<CalendarGridView anchorDate={new Date(`${date}T12:00:00`)} view="dayGridMonth" projection={null} tasks={[]} onSelectTask={vi.fn()} onCreateTask={vi.fn()} />);
    const rows = container.querySelectorAll('.mindoist-month-view tbody tr');
    expect(rows).toHaveLength(weeks);
    const label = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' });
    expect(rows[0].querySelector('td button')).toHaveAccessibleName(label(first));
    expect(rows[weeks - 1].querySelector('td:last-child button')).toHaveAccessibleName(label(last));
  });
});
