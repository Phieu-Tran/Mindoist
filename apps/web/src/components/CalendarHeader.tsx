import { LayoutSideContentLeft as PanelLeftOpen, LayoutSideContentLeft as PanelLeftClose, Calendar as CalendarIcon } from '@gravity-ui/icons';
import { useTranslation } from 'react-i18next';
import { Button, ToggleButton, ToggleButtonGroup } from '@heroui/react';

interface Props {
  panelOpen: boolean;
  togglePanel: () => void;
  hasGcalEvents: boolean;
}

const PRIORITIES = [1, 2, 3, 4] as const;

export function CalendarHeader({ panelOpen, togglePanel, hasGcalEvents }: Props) {
  const { t } = useTranslation('tasks');

  return (
    <div className="calendar-header-row">
      <CalendarIcon className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
      <h2 className="calendar-header-title">{t('sidebar.calendar')}</h2>
      <div className="calendar-legend" role="list" aria-label={t('calendar.priorityLegend')}>
        {PRIORITIES.map(priority => (
          <span key={priority} role="listitem" data-testid={`calendar-legend-p${priority}`} className="calendar-legend-item">
            <span className={`calendar-priority-dot calendar-priority-p${priority}`} aria-hidden="true" />
            {t(`calendar.priority${priority}`)}
          </span>
        ))}
        {hasGcalEvents && (
          <span role="listitem" className="calendar-legend-item">
            <span className="calendar-priority-dot calendar-priority-google" aria-hidden="true" />
            {t('calendar.google')}
          </span>
        )}
      </div>
      <Button
        isIconOnly
        size="sm"
        variant={panelOpen ? 'secondary' : 'ghost'}
        onPress={togglePanel}
        className="calendar-panel-toggle"
        aria-label={panelOpen ? t('calendar.closePanel') : t('calendar.openPanel')}
        aria-pressed={panelOpen}
      >
        {panelOpen ? <PanelLeftClose aria-hidden="true" /> : <PanelLeftOpen aria-hidden="true" />}
      </Button>
    </div>
  );
}

/**
 * Phone-only Plan / Calendar switch. It lives outside the calendar canvas
 * because the canvas is hidden while the planning panel is open on a phone —
 * inside it, the switch disappeared together with the calendar and there was
 * no way back to the grid.
 */
export function CalendarMobileModeSwitch({ panelOpen, togglePanel }: Pick<Props, 'panelOpen' | 'togglePanel'>) {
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
