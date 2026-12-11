import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nextProvider } from 'react-i18next';
import i18n from 'i18next';
import type { Project, Task, TimeBlock } from '@mindoist/shared/types';
import { canonicalTaskOverrides, type LegacyTaskOverrides } from '../test/task-fixture';
import { SummaryDashboard } from './SummaryDashboard';

const makeTask = (id: string, overrides: LegacyTaskOverrides = {}): Task => ({
  id,
  userId: 'u1',
  projectId: null,
  projectColumnId: null,
  sectionId: null,
  parentId: null,
  title: `Task ${id}`,
  description: null,
  color: null,
  priority: 4,
  deadline: null,
  startDate: null,
  estimateMin: null,
  rrule: null,
  pomodoroCount: 0,
  completedAt: null,
  sortOrder: 0,
  createdAt: '2026-07-20T08:00:00Z',
  updatedAt: '2026-07-20T08:00:00Z',
  deletedAt: null,
  recurrenceBasis: null, recurringResetMode: null, tagIds: [],
  ...canonicalTaskOverrides(overrides),
});

const projects: Project[] = [{
  id: 'p1',
  userId: 'u1',
  parentId: null,
  name: 'Launch',
  color: null,
  type: 'CUSTOM',
  isArchived: false,
  calendarSyncEnabled: false,
  sortOrder: 0,
  createdAt: '2026-07-01T00:00:00Z',
  updatedAt: '2026-07-01T00:00:00Z',
  deletedAt: null,
  areaId: null,
}];

async function chooseProject(user: UserEvent, name: string) {
  const filter = screen.getByTestId('summary-project-filter');
  await user.click(within(filter).getByRole('button'));
  await user.click(await screen.findByRole('option', { name }));
}

describe('SummaryDashboard', () => {
  const onRetry = vi.fn();
  const tasks = [
    makeTask('1', { projectId: 'p1', priority: 1, dueDate: '2026-07-19' }),
    makeTask('2', { projectId: 'p1', priority: 2, completedAt: '2026-07-20T09:00:00Z' }),
    makeTask('3', { priority: 3, completedAt: '2026-07-19T09:00:00Z' }),
    makeTask('4', { priority: 4 }),
  ];

  beforeEach(async () => {
    await i18n.changeLanguage('en');
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-07-20T20:00:00'));
  });

  afterEach(() => vi.useRealTimers());

  const renderDashboard = (overrides: Partial<React.ComponentProps<typeof SummaryDashboard>> = {}) => render(
    <I18nextProvider i18n={i18n}>
      <SummaryDashboard
        tasks={tasks}
        projects={projects}
        loading={false}
        error={null}
        onRetry={onRetry}
        timeBlocks={[]}
        {...overrides}
      />
    </I18nextProvider>,
  );

  it('shows a Summary dashboard with period controls, trend, priority, project, and calendar panels', async () => {
    const user = userEvent.setup();
    renderDashboard();
    expect(screen.getByTestId('summary-dashboard').querySelector('#summary-title')).toBeInTheDocument();
    expect(screen.getByTestId('summary-total')).toBeInTheDocument();
    expect(screen.getByTestId('summary-open')).toHaveTextContent('1');
    expect(screen.getByTestId('summary-completed')).toHaveTextContent('1');
    expect(screen.getByTestId('summary-range-week')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('summary-range-month')).toBeInTheDocument();
    expect(screen.getByTestId('summary-range-year')).toBeInTheDocument();
    expect(screen.getByText('Completion trend')).toBeInTheDocument();
    expect(screen.getByText('Calendar overview')).toBeInTheDocument();
    await user.click(screen.getByTestId('summary-view-list'));
    expect(screen.getByTestId('summary-monthly-list')).toBeInTheDocument();
    expect(screen.getByTestId('summary-month-total')).toHaveTextContent('4');
    expect(screen.getAllByText('Launch').length).toBeGreaterThan(0);
  });

  it('filters period metrics by project and can switch to year view', async () => {
    const user = userEvent.setup();
    renderDashboard();
    await chooseProject(user, 'Launch');
    expect(screen.getByTestId('summary-total')).toHaveTextContent('1');
    expect(screen.getByTestId('summary-open')).toHaveTextContent('0');
    expect(screen.getByTestId('summary-completed')).toHaveTextContent('1');
    await user.click(screen.getByTestId('summary-range-year'));
    expect(screen.getByTestId('summary-range-year')).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByTestId('summary-view-list'));
    expect(screen.getByTestId('summary-month-total')).toHaveTextContent('2');
    const monthlyList = within(screen.getByTestId('summary-monthly-list'));
    expect(monthlyList.getByText('Task 1')).toBeInTheDocument();
    expect(monthlyList.queryByText('Task 3')).not.toBeInTheDocument();
  });

  it('tells the planned-versus-actual story and filters it with the selected project', async () => {
    const user = userEvent.setup();
    const timeBlocks: TimeBlock[] = [
      {
        id: 'b1', userId: 'u1', taskId: '2', startAt: '2026-07-20T09:00:00Z', endAt: '2026-07-20T10:00:00Z',
        timeZone: 'UTC', allDay: false, source: 'MANUAL', createdAt: '2026-07-20T08:00:00Z', updatedAt: '2026-07-20T10:00:00Z',
        deletedAt: null, completedAt: '2026-07-20T10:00:00Z', actualMin: 45,
      },
      {
        id: 'b2', userId: 'u1', taskId: '3', startAt: '2026-07-20T10:00:00Z', endAt: '2026-07-20T10:30:00Z',
        timeZone: 'UTC', allDay: false, source: 'MANUAL', createdAt: '2026-07-20T08:00:00Z', updatedAt: '2026-07-20T08:00:00Z',
        deletedAt: null, completedAt: null, actualMin: null,
      },
    ];
    renderDashboard({ timeBlocks });

    expect(screen.getByTestId('summary-planned-minutes')).toHaveTextContent('1h 30m');
    expect(screen.getByTestId('summary-actual-minutes')).toHaveTextContent('45m');
    expect(screen.getByTestId('summary-variance-minutes')).toHaveTextContent('−45m');
    expect(screen.getByTestId('summary-slipped-blocks')).toHaveTextContent('1');

    await chooseProject(user, 'Launch');
    expect(screen.getByTestId('summary-planned-minutes')).toHaveTextContent('1h');
    expect(screen.getByTestId('summary-slipped-blocks')).toHaveTextContent('0');
  });

  it('renders loading, empty and recoverable error states', async () => {
    const user = userEvent.setup();
    const { rerender } = renderDashboard({ loading: true });
    expect(screen.getByTestId('summary-loading')).toBeInTheDocument();

    rerender(
      <I18nextProvider i18n={i18n}>
        <SummaryDashboard tasks={[]} projects={[]} loading={false} error={null} onRetry={onRetry} />
      </I18nextProvider>,
    );
    expect(screen.getByTestId('summary-empty')).toBeInTheDocument();

    rerender(
      <I18nextProvider i18n={i18n}>
        <SummaryDashboard tasks={[]} projects={[]} loading={false} error="Network error" onRetry={onRetry} />
      </I18nextProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
