import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import i18n from 'i18next';
import { CalendarToolbar } from './CalendarToolbar';

describe('CalendarToolbar', () => {
  const renderToolbar = (overrides: Partial<React.ComponentProps<typeof CalendarToolbar>> = {}) => {
    const handlers = {
      onPrev: vi.fn(),
      onNext: vi.fn(),
      onToday: vi.fn(),
      onChangeView: vi.fn(),
      onTogglePanel: vi.fn(),
      onNewTask: vi.fn(),
    };
    render(
      <I18nextProvider i18n={i18n}>
        <CalendarToolbar view="timeGridWeek" todayDisabled={false} panelOpen={false} {...handlers} {...overrides} />
      </I18nextProvider>,
    );
    return handlers;
  };

  it('lists the views as one segmented control with the active one selected', () => {
    renderToolbar({ view: 'timeGridWeek' });
    const views = within(screen.getByTestId('calendar-view-switch'));
    expect(views.getAllByRole('radio').map(option => option.textContent)).toEqual(['Month', 'Week', '5 days', '3 days', 'Day']);
    expect(views.getByRole('radio', { name: 'Week' })).toHaveAttribute('aria-checked', 'true');
  });

  it('reports the picked view', async () => {
    const user = userEvent.setup();
    const { onChangeView } = renderToolbar();
    await user.click(screen.getByRole('radio', { name: '5 days' }));
    expect(onChangeView).toHaveBeenCalledWith('timeGrid5Day');
  });

  it('calls onPrev, onNext, onToday, the Plan toggle and New task', async () => {
    const user = userEvent.setup();
    const handlers = renderToolbar();
    await user.click(screen.getByLabelText('Previous'));
    await user.click(screen.getByLabelText('Next'));
    await user.click(screen.getByRole('button', { name: 'Today' }));
    await user.click(screen.getByRole('button', { name: 'Plan' }));
    await user.click(screen.getByRole('button', { name: 'New task' }));
    expect(handlers.onPrev).toHaveBeenCalledTimes(1);
    expect(handlers.onNext).toHaveBeenCalledTimes(1);
    expect(handlers.onToday).toHaveBeenCalledTimes(1);
    expect(handlers.onTogglePanel).toHaveBeenCalledTimes(1);
    expect(handlers.onNewTask).toHaveBeenCalledTimes(1);
  });

  it('disables the today button when todayDisabled is true', () => {
    renderToolbar({ todayDisabled: true });
    expect(screen.getByRole('button', { name: 'Today' })).toBeDisabled();
  });
});
