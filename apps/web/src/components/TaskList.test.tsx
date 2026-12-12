import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import i18n from 'i18next';
import { TaskList } from './TaskList';
import type { Project, Task } from '@mindoist/shared/types';
import type { SidebarView } from '../hooks/useApi';
import { canonicalTaskOverrides, type LegacyTaskOverrides } from '../test/task-fixture';

const makeTask = (id: string, title: string, completedAt: string | null = null, overrides: LegacyTaskOverrides = {}): Task => ({
  id, userId: 'u1', projectId: null, projectColumnId: null, sectionId: null, parentId: null,
  title, description: null, color: null, priority: 0, deadline: null,
  startDate: null, estimateMin: null, rrule: null, pomodoroCount: 0, completedAt, sortOrder: 0,
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', deletedAt: null,
  recurrenceBasis: null, recurringResetMode: null, tagIds: [],
  ...canonicalTaskOverrides(overrides),
});

describe('TaskList', () => {
  let onToggle: ReturnType<typeof vi.fn>;
  let onSelect: ReturnType<typeof vi.fn>;
  let onRetry: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    await i18n.changeLanguage('en');
    onToggle = vi.fn();
    onSelect = vi.fn();
    onRetry = vi.fn();
  });

  const renderList = (
    tasks: Task[] = [],
    loading = false,
    error: string | null = null,
    view?: SidebarView,
    overrides: Partial<React.ComponentProps<typeof TaskList>> = {},
  ) =>
    render(
      <I18nextProvider i18n={i18n}>
        <TaskList
          tasks={tasks}
          loading={loading}
          error={error}
          onToggle={onToggle}
          onSelect={onSelect}
          onRetry={onRetry}
          view={view}
          {...overrides}
        />
      </I18nextProvider>
    );

  it('shows loading state', () => {
    renderList([], true);
    expect(screen.getByTestId('task-list-loading')).toBeInTheDocument();
  });

  it('shows empty message when no tasks', () => {
    renderList([]);
    expect(screen.getByTestId('empty-message')).toBeInTheDocument();
  });

  it('renders task titles', () => {
    renderList([makeTask('1', 'Buy milk'), makeTask('2', 'Write tests')]);
    expect(screen.getByText('Buy milk')).toBeInTheDocument();
    expect(screen.getByText('Write tests')).toBeInTheDocument();
  });

  it('keeps My Day focused on overdue, today, and anytime tasks', () => {
    const now = new Date();
    const key = (offset: number) => {
      const value = new Date(now);
      value.setDate(value.getDate() + offset);
      return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
    };
    renderList([
      makeTask('overdue', 'Overdue task', null, { dueDate: key(-1) }),
      makeTask('today', 'Today task', null, { dueDate: key(0) }),
      makeTask('anytime', 'Anytime task'),
      makeTask('active-range', 'Active range task', null, { startDate: key(0), dueDate: key(2) }),
      makeTask('future', 'Future task', null, { dueDate: key(2) }),
      makeTask('future-start', 'Future start task', null, { startDate: key(2) }),
    ], false, null, 'today');

    expect(screen.getByText('Overdue task')).toBeInTheDocument();
    expect(screen.getByText('Today task')).toBeInTheDocument();
    expect(screen.getByText('Anytime task')).toBeInTheDocument();
    expect(screen.getByText('Active range task')).toBeInTheDocument();
    expect(screen.queryByText('Future task')).not.toBeInTheDocument();
    expect(screen.queryByText('Future start task')).not.toBeInTheDocument();
  });

  it('orders My Day as overdue, today, then anytime', () => {
    const key = (offset: number) => {
      const value = new Date();
      value.setDate(value.getDate() + offset);
      return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
    };
    renderList([
      makeTask('anytime', 'Anytime task'),
      makeTask('today', 'Today task', null, { dueDate: key(0) }),
      makeTask('overdue', 'Overdue task', null, { dueDate: key(-1) }),
    ], false, null, 'today');

    const groups = screen.getAllByTestId(/^completed-group-/).map(group => group.getAttribute('data-testid'));
    expect(groups).toEqual(['completed-group-overdue', 'completed-group-today', 'completed-group-anytime']);
  });

  it('lists upcoming days chronologically with readable headings', () => {
    const key = (offset: number) => {
      const value = new Date();
      value.setDate(value.getDate() + offset);
      return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
    };
    renderList([
      makeTask('d3', 'In three days', null, { dueDate: key(3) }),
      makeTask('d1-late', 'Tomorrow evening', null, { dueDate: key(1), dueTime: '18:00' }),
      makeTask('d2', 'In two days', null, { dueDate: key(2) }),
      makeTask('d1-early', 'Tomorrow morning', null, { dueDate: key(1), dueTime: '08:00' }),
    ], false, null, 'next7');

    const groups = screen.getAllByTestId(/^group-/).map(group => group.getAttribute('data-testid'));
    expect(groups).toEqual([`group-${key(1)}`, `group-${key(2)}`, `group-${key(3)}`]);
    const tomorrow = screen.getByTestId(`group-${key(1)}`);
    expect(tomorrow.querySelector('h4')).toHaveTextContent(/^Tomorrow · /);
    expect(tomorrow.querySelector('h4')).not.toHaveTextContent(key(1));
    const titles = Array.from(tomorrow.querySelectorAll('[data-testid^="task-title-"]')).map(node => node.textContent);
    expect(titles[0]).toContain('Tomorrow morning');
    expect(titles[1]).toContain('Tomorrow evening');
  });

  it('marks a timed deadline that already passed today as overdue', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date(2026, 10, 16, 15, 0, 0));
      renderList([
        makeTask('late', 'Morning call', null, { dueDate: '2026-11-16', dueTime: '10:00' }),
        makeTask('soon', 'Evening run', null, { dueDate: '2026-11-16', dueTime: '18:30' }),
      ]);
      expect(screen.getByTestId('task-due-late').closest('.chip')).toHaveClass('chip-overdue');
      expect(screen.getByTestId('task-due-soon').closest('.chip')).toHaveClass('chip-today');
    } finally {
      vi.useRealTimers();
    }
  });

  it('calls onToggle when checkbox is clicked', async () => {
    const user = userEvent.setup();
    const task = makeTask('1', 'Buy milk');
    renderList([task]);
    await user.click(screen.getByTestId('task-toggle-1'));
    expect(onToggle).toHaveBeenCalledWith(task);
  });

  it('excludes tasks awaiting creation from bulk actions', async () => {
    const user = userEvent.setup();
    const saved = [makeTask('1', 'First saved'), makeTask('2', 'Second saved')];
    const onBulkComplete = vi.fn();
    renderList([...saved, makeTask('optimistic-3', 'Still saving')], false, null, 'inbox', { onBulkComplete });
    expect(screen.getByTestId('task-optimistic-3')).toHaveAttribute('inert');
    await user.click(screen.getByTestId('task-select-1'));
    await user.click(screen.getByTestId('bulk-select-visible'));
    await user.click(screen.getByTestId('bulk-complete'));
    expect(onBulkComplete).toHaveBeenCalledWith(saved);
  });

  it('calls onSelect when task title is clicked', async () => {
    const user = userEvent.setup();
    const task = makeTask('1', 'Buy milk');
    renderList([task]);
    await user.click(screen.getByTestId('task-title-1'));
    expect(onSelect).toHaveBeenCalledWith(task);
  });

  it('strikes through completed tasks', () => {
    renderList([makeTask('1', 'Done task', '2026-01-01T00:00:00Z')]);
    const span = screen.getByTestId('task-title-1');
    expect(span.classList.contains('line-through')).toBe(true);
  });

  it('shows error banner with retry button', () => {
    renderList([], false, 'Network error');
    const banner = screen.getByTestId('error-banner');
    expect(banner).toHaveTextContent('Network error');
    expect(banner.getAttribute('role')).toBe('alert');
    expect(screen.getByTestId('retry-btn')).toBeInTheDocument();
  });

  it('retry button calls onRetry', async () => {
    const user = userEvent.setup();
    renderList([], false, 'Network error');
    await user.click(screen.getByTestId('retry-btn'));
    expect(onRetry).toHaveBeenCalled();
  });

  it('shows repeat badge for tasks with rrule', () => {
    renderList([makeTask('1', 'Daily standup', null, { rrule: 'FREQ=DAILY' })]);
    const badge = screen.getByTestId('task-rrule-1');
    expect(badge).toBeInTheDocument();
  });

  it('completed view sorts tasks by completedAt descending', () => {
    const tasks = [
      makeTask('1', 'Older', '2026-07-18T08:00:00Z'),
      makeTask('2', 'Newer', '2026-07-19T10:00:00Z'),
      makeTask('3', 'Newest', '2026-07-20T12:00:00Z'),
    ];
    renderList(tasks, false, null, 'completed');
    const titles = screen.getAllByTestId(/^task-title-/);
    expect(titles[0]).toHaveTextContent('Newest');
    expect(titles[1]).toHaveTextContent('Newer');
    expect(titles[2]).toHaveTextContent('Older');
  });

  it('completed view groups tasks by calendar day', () => {
    const tasks = [
      makeTask('1', 'Task A', '2026-07-19T08:00:00Z'),
      makeTask('2', 'Task B', '2026-07-19T14:00:00Z'),
      makeTask('3', 'Task C', '2026-07-20T10:00:00Z'),
    ];
    renderList(tasks, false, null, 'completed');
    expect(screen.getByTestId('completed-group-2026-07-19')).toBeInTheDocument();
    expect(screen.getByTestId('completed-group-2026-07-20')).toBeInTheDocument();
  });

  it('renders metadata: due date', () => {
    // Far-future date so it never lands on a relative label like "Tomorrow".
    renderList([makeTask('1', 'Task with due', null, { dueDate: '2099-12-31T00:00:00.000Z' })]);
    // A readable date ("Thu, Dec 31, 2099"), never the raw storage key.
    expect(screen.getByTestId('task-due-1')).toHaveTextContent('2099');
    expect(screen.getByTestId('task-due-1')).not.toHaveTextContent('2099-12-31');
    expect(screen.getByTestId('task-due-1')).not.toHaveTextContent('T00:00:00');
  });

  it('renders metadata: priority', () => {
    renderList([makeTask('1', 'High priority', null, { priority: 2 })]);
    expect(screen.getByTestId('task-priority-1')).toBeInTheDocument();
    expect(screen.getByTestId('task-priority-1')).toHaveTextContent('P2');
  });

  it('renders a tag name and collapses additional tags into a count', () => {
    renderList(
      [makeTask('1', 'Tagged task', null, { tagIds: ['tag-1', 'tag-2'] })],
      false,
      null,
      undefined,
      {
        tags: [
          { id: 'tag-1', userId: 'u1', name: 'backend', color: null, createdAt: '', updatedAt: '', deletedAt: null },
          { id: 'tag-2', userId: 'u1', name: 'api', color: null, createdAt: '', updatedAt: '', deletedAt: null },
        ],
      },
    );
    expect(screen.getByTestId('task-tag-1')).toHaveTextContent('#backend');
    expect(screen.getByTestId('task-tag-1')).toHaveTextContent('+1');
  });

  it('renders custom task color as a list-row accent', () => {
    renderList([makeTask('1', 'Colorful task', null, { color: 'rose' })]);
    const taskEl = screen.getByTestId('task-1');
    expect(taskEl.className).toContain('task-color-rose');
    // A slim bar at the left edge, not a wash across the whole row.
    expect(taskEl.className).toContain('task-row-identity');
    expect(taskEl.className).not.toContain('bg-[var(--task-color-bg)]');
  });

  it('inherits the project color as the list-row identity', () => {
    renderList(
      [makeTask('1', 'Project task', null, { projectId: 'project-1', color: null })],
      false,
      null,
      undefined,
      { projects: [{ id: 'project-1', name: 'Jade launch', color: 'jade' } as Project] },
    );
    const taskEl = screen.getByTestId('task-1');
    expect(taskEl.className).toContain('task-color-jade');
    expect(taskEl.className).toContain('task-row-identity');
    expect(taskEl.className).not.toContain('border-l-');
  });

  it('shows P1 metadata instead of hiding the highest priority', () => {
    renderList([makeTask('1', 'Highest priority', null, { priority: 1 })]);
    expect(screen.getByTestId('task-priority-1')).toHaveTextContent('P1');
  });

  it('selects visible tasks for bulk completion', async () => {
    const user = userEvent.setup();
    const tasks = [
      makeTask('1', 'Open one'),
      makeTask('2', 'Open two'),
      makeTask('3', 'Already done', '2026-07-20T08:00:00Z'),
    ];
    const onBulkComplete = vi.fn();

    renderList(tasks, false, null, 'all', { onBulkComplete });
    expect(screen.queryByTestId('bulk-action-bar')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('task-select-1'));
    await user.click(screen.getByTestId('bulk-select-visible'));

    expect(screen.getByTestId('bulk-selected-count')).toHaveTextContent('3 selected');
    await user.click(screen.getByTestId('bulk-complete'));
    expect(onBulkComplete).toHaveBeenCalledWith([tasks[0], tasks[1]]);
  });

  it('bulk deletes the selected task rows', async () => {
    const user = userEvent.setup();
    const tasks = [makeTask('1', 'Keep'), makeTask('2', 'Delete me')];
    const onBulkDelete = vi.fn();

    renderList(tasks, false, null, 'all', { onBulkDelete });
    await user.click(screen.getByTestId('task-select-2'));

    expect(screen.getByTestId('bulk-selected-count')).toHaveTextContent('1 selected');
    await user.click(screen.getByTestId('bulk-delete'));
    expect(onBulkDelete).toHaveBeenCalledWith([tasks[1]]);
  });

  it('uses the shared controlled selection used by keyboard shortcuts', async () => {
    const user = userEvent.setup();
    const onBulkSelectionChange = vi.fn();
    renderList(
      [makeTask('1', 'First'), makeTask('2', 'Second')],
      false,
      null,
      'inbox',
      {
        onBulkComplete: vi.fn(),
        bulkSelectedIds: new Set(['1', '2']),
        onBulkSelectionChange,
      },
    );

    expect(screen.getByTestId('bulk-selected-count')).toHaveTextContent('2 selected');
    await user.click(screen.getByTestId('task-select-1'));
    expect([...onBulkSelectionChange.mock.calls[0][0]]).toEqual(['2']);
  });

  it('highlights a selected task that has no color with a background tint', () => {
    renderList([makeTask('1', 'Task')], false, null, 'inbox', { selectedTaskId: '1' });
    const taskEl = screen.getByTestId('task-1');
    expect(taskEl.className).toContain('bg-accent-soft');
    expect(taskEl.className).not.toContain('ring-1');
    expect(taskEl.className).not.toContain('before:bg-accent');
  });

  // The colour bar is a pseudo-element, not a background, so selecting a
  // coloured row can use the same background as any other row without
  // tailwind-merge dropping one of two competing bg-* classes.
  it('keeps the task color bar when a colored task is selected', () => {
    renderList([makeTask('1', 'Task', null, { color: 'indigo' })], false, null, 'inbox', { selectedTaskId: '1' });
    const taskEl = screen.getByTestId('task-1');
    expect(taskEl.className).toContain('task-color-indigo');
    expect(taskEl.className).toContain('task-row-identity');
    expect(taskEl.className).toContain('bg-accent-soft');
    expect(taskEl.className).not.toContain('ring-2');
  });

  it('says a task is overdue once, without the hours once it is days late', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date(2026, 10, 16, 15, 0, 0));
      renderList([makeTask('old', 'Renew domain', null, { dueDate: '2026-11-10' })]);
      expect(screen.queryByTestId('task-due-old')).not.toBeInTheDocument();
      const countdown = screen.getByTestId('task-countdown-old');
      expect(countdown).toHaveTextContent('5d overdue');
      expect(countdown.closest('.chip')).toHaveClass('chip-overdue', 'chip-plain');
      expect(countdown.closest('.chip')?.textContent).toBe('5d overdue');
    } finally {
      vi.useRealTimers();
    }
  });

  // My Day's Overdue heading already says it; each row only says how late.
  it('says only how late a task is under My Day’s Overdue heading', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date(2026, 10, 16, 15, 0, 0));
      renderList([makeTask('old', 'Renew domain', null, { dueDate: '2026-11-10' })], false, null, 'today');
      expect(screen.getByTestId('completed-group-overdue')).toBeInTheDocument();
      expect(screen.getByTestId('task-countdown-old')).toHaveTextContent('5d late');
    } finally {
      vi.useRealTimers();
    }
  });

  it('drops the project dot when the project name starts with an emoji', () => {
    const projects = [
      { id: 'p1', name: '💼VIHAT', color: 'indigo' },
      { id: 'p2', name: 'Upwork', color: 'indigo' },
    ] as Project[];
    renderList([
      makeTask('a', 'A', null, { projectId: 'p1' }),
      makeTask('b', 'B', null, { projectId: 'p2' }),
    ], false, null, undefined, { projects });
    expect(screen.getByTestId('task-project-a').querySelector('.rounded-full')).toBeNull();
    expect(screen.getByTestId('task-project-b').querySelector('.rounded-full')).not.toBeNull();
  });
});
