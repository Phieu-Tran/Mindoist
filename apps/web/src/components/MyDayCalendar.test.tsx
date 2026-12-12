import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import i18n from 'i18next';
import type { Countdown, Task } from '@mindoist/shared/types';
import { MyDayCalendar } from './MyDayCalendar';

const task = (id: string, date: string, completedAt: string | null = null) =>
  ({ id, title: id, deadline: { date }, completedAt, deletedAt: null }) as unknown as Task;

describe('MyDayCalendar', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 12, 10, 0, 0));
  });
  afterEach(() => vi.useRealTimers());

  const renderCalendar = (tasks: Task[], countdowns: Countdown[] = [], onOpenDay = vi.fn()) => {
    render(
      <I18nextProvider i18n={i18n}>
        <MyDayCalendar tasks={tasks} countdowns={countdowns} onOpenDay={onOpenDay} />
      </I18nextProvider>,
    );
    return onOpenDay;
  };

  const day = (iso: string) => document.querySelector(`[data-calendar-day="${iso}"]`) as HTMLElement;

  it('marks days with open tasks and countdowns, not completed ones', () => {
    renderCalendar(
      [task('a', '2026-12-15'), task('b', '2026-12-16', '2026-12-10T00:00:00Z')],
      [{ id: 'c', targetDate: '2026-12-20T00:00:00Z', deletedAt: null } as unknown as Countdown],
    );
    expect(day('2026-12-15').querySelector('[data-slot="calendar-cell-indicator"]')).not.toBeNull();
    expect(day('2026-12-16').querySelector('[data-slot="calendar-cell-indicator"]')).toBeNull();
    expect(day('2026-12-20').querySelector('.my-day-calendar-countdown')).not.toBeNull();
  });

  it('opens the clicked day', () => {
    const onOpenDay = renderCalendar([]);
    fireEvent.click(day('2026-12-18'));
    expect(onOpenDay).toHaveBeenCalledWith('2026-12-18');
  });
});
