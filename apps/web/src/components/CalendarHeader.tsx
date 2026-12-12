import { useTranslation } from 'react-i18next';
import { ToggleButton, ToggleButtonGroup } from '@heroui/react';

const PRIORITIES = [1, 2, 3, 4] as const;

/** The colour key under the calendar, in the kit calendar's legend style (a short bar and a word). */
export function CalendarLegend({ hasGcalEvents }: { hasGcalEvents: boolean }) {
  const { t } = useTranslation('tasks');
  return (
    <ul className="calendar-legend flex flex-wrap gap-3 px-1 text-xs text-muted" aria-label={t('calendar.priorityLegend')}>
      {PRIORITIES.map(priority => (
        <li key={priority} data-testid={`calendar-legend-p${priority}`} className="flex items-center gap-1.5">
          <span className={`calendar-priority-dot calendar-priority-p${priority}`} aria-hidden="true" />
          {t(`calendar.priority${priority}`)}
        </li>
      ))}
      {hasGcalEvents && (
        <li className="flex items-center gap-1.5">
          <span className="calendar-priority-dot calendar-priority-google" aria-hidden="true" />
          {t('calendar.google')}
        </li>
      )}
    </ul>
  );
}

/**
 * Phone-only Plan / Calendar switch. It lives outside the calendar card because
 * the card is hidden while the planning panel is open on a phone.
 */
export function CalendarMobileModeSwitch({ panelOpen, togglePanel }: { panelOpen: boolean; togglePanel: () => void }) {
  const { t } = useTranslation('tasks');
  return (
    <ToggleButtonGroup
      className="calendar-mobile-mode"
      aria-label={t('calendar.mobileMode')}
      selectionMode="single"
      disallowEmptySelection
      fullWidth
      selectedKeys={[panelOpen ? 'plan' : 'calendar']}
      onSelectionChange={keys => {
        const [next] = [...keys];
        if ((next === 'plan') !== panelOpen) togglePanel();
      }}
    >
      <ToggleButton id="plan">{t('calendar.plan')}</ToggleButton>
      <ToggleButton id="calendar">{t('sidebar.calendar')}</ToggleButton>
    </ToggleButtonGroup>
  );
}
