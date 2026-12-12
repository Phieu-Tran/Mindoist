import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import i18n from 'i18next';
import type { Task } from '@mindoist/shared/types';
import { CalendarView } from './CalendarView';

const getCalendarProjection = vi.fn();
const createTimeBlock = vi.fn();
const updateTimeBlock = vi.fn();
vi.mock('@/features/calendar/api', () => ({ getCalendarProjection: (...args: unknown[]) => getCalendarProjection(...args), createTimeBlock: (...args: unknown[]) => createTimeBlock(...args), updateTimeBlock: (...args: unknown[]) => updateTimeBlock(...args) }));

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-1', userId: 'user-1', projectId: null, projectColumnId: null, sectionId: null,
  parentId: null, title: 'Deep work', description: null, color: null, priority: 1,
  deadline: null, startDate: null, estimateMin: 60, rrule: null, recurringResetMode: null,
  recurrenceBasis: null, pomodoroCount: 0, completedAt: null, sortOrder: 0,
  createdAt: '2026-08-01T00:00:00Z', updatedAt: '2026-08-01T00:00:00Z', deletedAt: null,
  tagIds: [], ...overrides,
});

describe('CalendarView custom engine', () => {
  const onCreateTask = vi.fn();
  const onSelectTask = vi.fn();
  const onUpdateTask = vi.fn();

  beforeEach(async () => {
    await i18n.changeLanguage('en');
    window.history.replaceState({}, '', '/calendar?view=5day&date=2026-08-12&plan=false');
    getCalendarProjection.mockReset();
    getCalendarProjection.mockResolvedValue({ timeBlocks: [], deadlines: [], externalEvents: [] });
    onCreateTask.mockReset();
    onSelectTask.mockReset();
    onUpdateTask.mockReset();
  });

  const renderCalendar = (props: Partial<React.ComponentProps<typeof CalendarView>> = {}) => render(
    <I18nextProvider i18n={i18n}>
      <CalendarView tasks={[]} onSelectTask={onSelectTask} onCreateTask={onCreateTask} onUpdateTask={onUpdateTask} {...props} />
    </I18nextProvider>,
  );

  const dayColumns = () => screen.getAllByRole('group', { name: /Enter creates an event/ });

  it('uses the kit time grid and fixes the five-day view to Monday-Friday', async () => {
    renderCalendar();
    await waitFor(() => expect(getCalendarProjection).toHaveBeenCalled());
    const columns = dayColumns();
    expect(columns).toHaveLength(5);
    expect(columns[0]).toHaveAttribute('data-date', '2026-08-10');
    expect(columns[4]).toHaveAttribute('data-date', '2026-08-14');
    expect(document.querySelector('[data-calendar-engine="kit-time-grid"]')).toBeTruthy();
  });

  it('renders month on the kit event calendar', async () => {
    window.history.replaceState({}, '', '/calendar?view=month&date=2026-08-12&plan=false');
    renderCalendar();
    await waitFor(() => expect(getCalendarProjection).toHaveBeenCalled());
    expect(screen.getByRole('table', { name: /August 2026/i })).toBeInTheDocument();
    expect(screen.getAllByRole('cell').length).toBeGreaterThanOrEqual(35);
  });

  it('hands a keyboard-picked slot to the create flow', async () => {
    window.history.replaceState({}, '', '/calendar?view=day&date=2026-08-12&plan=false');
    renderCalendar();
    await waitFor(() => expect(getCalendarProjection).toHaveBeenCalled());
    const column = dayColumns()[0];
    column.focus();
    fireEvent.keyDown(column, { key: 'Enter' });
    await waitFor(() => expect(onCreateTask).toHaveBeenCalledWith(expect.objectContaining({
      date: '2026-08-12',
      allDay: false,
      startTime: expect.stringMatching(/^\d\d:\d\d$/),
    })));
  });

  it('shows plan capacity and unfinished overdue tasks in the planner', async () => {
    window.history.replaceState({}, '', '/calendar?view=day&date=2026-08-12&plan=true');
    const todayTask = makeTask({ id: 'today', title: 'Today work', estimateMin: 180 });
    const overdue = makeTask({ id: 'overdue', title: 'Renew certificate', deadline: { date: '2000-07-29' } });
    renderCalendar({ tasks: [overdue], todayTasks: [todayTask], workHoursPerDay: 6 });
    expect(screen.getByText('Time blocked').parentElement).toHaveTextContent('0h / 6h');
    expect(screen.getByText('3:00')).toBeInTheDocument();
    const planner = screen.getByTestId('calendar-planner');
    expect(within(planner).getByText('Renew certificate')).toBeInTheDocument();
    expect(within(planner).getByText('Today work')).toBeInTheDocument();
  });

  it('deep-links view, date and panel state through validated search values', async () => {
    renderCalendar();
    fireEvent.click(screen.getByTestId('calendar-view-switch'));
    fireEvent.click(within(screen.getByRole('listbox')).getByText('Month'));
    await waitFor(() => expect(window.location.search).toContain('view=month'));
    expect(window.location.search).toContain('date=2026-08-12');
    expect(window.location.search).toContain('plan=false');
  });
});
