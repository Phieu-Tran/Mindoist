import { ChevronLeft, ChevronRight, LayoutSideContentRight, Plus } from '@gravity-ui/icons';
import { useTranslation } from 'react-i18next';
import { Button, ToggleButton, ToggleButtonGroup } from '@heroui/react';

export type CalendarViewType =
  | 'dayGridMonth'
  | 'timeGridWeek'
  | 'timeGridDay'
  | 'timeGrid3Day'
  | 'timeGrid5Day';

interface Props {
  view: CalendarViewType;
  todayDisabled: boolean;
  panelOpen: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onChangeView: (view: CalendarViewType) => void;
  onTogglePanel: () => void;
  onNewTask: () => void;
}

/** The calendar page's actions, laid out like the kit's calendar page: views, period navigation, Plan, New task. */
export function CalendarToolbar({ view, todayDisabled, panelOpen, onPrev, onNext, onToday, onChangeView, onTogglePanel, onNewTask }: Props) {
  const { t } = useTranslation('tasks');
  const views: { id: CalendarViewType; label: string }[] = [
    { id: 'dayGridMonth', label: t('calendar.month') },
    { id: 'timeGridWeek', label: t('calendar.week') },
    { id: 'timeGrid5Day', label: t('calendar.dayCount', { count: 5 }) },
    { id: 'timeGrid3Day', label: t('calendar.dayCount', { count: 3 }) },
    { id: 'timeGridDay', label: t('calendar.day') },
  ];

  return (
    <>
      <ToggleButtonGroup
        data-testid="calendar-view-switch"
        aria-label={t('calendar.viewSwitcher')}
        size="sm"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[view]}
        onSelectionChange={keys => {
          const [next] = [...keys];
          if (next && next !== view) onChangeView(next as CalendarViewType);
        }}
        className="max-w-full overflow-x-auto"
      >
        {views.map((option, index) => (
          <ToggleButton key={option.id} id={option.id}>
            {index > 0 && <ToggleButtonGroup.Separator />}
            {option.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <div className="flex gap-1">
        <Button isIconOnly size="sm" variant="secondary" onPress={onPrev} aria-label={t('calendar.previousPeriod')}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <Button size="sm" variant="secondary" onPress={onToday} isDisabled={todayDisabled}>
          {t('calendar.today')}
        </Button>
        <Button isIconOnly size="sm" variant="secondary" onPress={onNext} aria-label={t('calendar.nextPeriod')}>
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
      <ToggleButton
        size="sm"
        isSelected={panelOpen}
        onChange={onTogglePanel}
        className="calendar-panel-toggle"
      >
        <LayoutSideContentRight aria-hidden="true" />
        {t('calendar.plan')}
      </ToggleButton>
      <Button size="sm" onPress={onNewTask}>
        <Plus aria-hidden="true" />
        {t('calendar.newTask')}
      </Button>
    </>
  );
}
