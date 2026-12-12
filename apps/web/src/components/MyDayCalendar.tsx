import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar as HeroCalendar } from '@heroui/react';
import { getLocalTimeZone, today } from '@internationalized/date';
import type { Countdown, Task } from '@mindoist/shared/types';

interface MyDayCalendarProps {
  tasks: Task[];
  countdowns: Countdown[];
  /** Opens the Calendar page on that day (YYYY-MM-DD). */
  onOpenDay: (date: string) => void;
}

/**
 * Month view in My Day's right-hand column: a dot under each day that has an
 * open task due (or a countdown ending), and a click opens that day in Calendar.
 */
export function MyDayCalendar({ tasks, countdowns, onOpenDay }: MyDayCalendarProps) {
  const { t } = useTranslation('tasks');
  const taskDays = useMemo(() => {
    const days = new Set<string>();
    for (const task of tasks) {
      if (task.completedAt || task.deletedAt || !task.deadline?.date) continue;
      days.add(task.deadline.date.slice(0, 10));
    }
    return days;
  }, [tasks]);
  const countdownDays = useMemo(
    () => new Set(countdowns.filter(item => !item.deletedAt).map(item => item.targetDate.slice(0, 10))),
    [countdowns],
  );

  return (
    <section aria-labelledby="my-day-calendar-title" data-testid="my-day-calendar" className="mb-4">
      <h2 id="my-day-calendar-title" className="m-0 px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-muted">
        {t('sidebar.calendar')}
      </h2>
      <div className="rounded-3xl bg-surface p-3 shadow-surface">
        <HeroCalendar
          aria-label={t('sidebar.calendar')}
          className="mindoist-calendar my-day-calendar"
          defaultFocusedValue={today(getLocalTimeZone())}
          firstDayOfWeek="mon"
          onChange={date => onOpenDay(date.toString())}
        >
          {/* Month name on the left, both arrows together on the right. */}
          <HeroCalendar.Header className="gap-1">
            <HeroCalendar.Heading className="me-auto ps-1 text-sm font-semibold first-letter:uppercase" />
            <HeroCalendar.NavButton slot="previous" aria-label={t('summary.previousMonth')} />
            <HeroCalendar.NavButton slot="next" aria-label={t('summary.nextMonth')} />
          </HeroCalendar.Header>
          {/* "T2 … CN" rather than "Thứ 2 …", which crowds seven columns. */}
          <HeroCalendar.Grid weekdayStyle="narrow">
            <HeroCalendar.GridHeader>
              {day => <HeroCalendar.HeaderCell>{day}</HeroCalendar.HeaderCell>}
            </HeroCalendar.GridHeader>
            <HeroCalendar.GridBody>
              {date => {
                const iso = date.toString();
                const hasTask = taskDays.has(iso);
                const hasCountdown = countdownDays.has(iso);
                return (
                  <HeroCalendar.Cell date={date} data-calendar-day={iso} data-has-task={hasTask || undefined}>
                    {({ formattedDate }) => (
                      <>
                        {formattedDate}
                        {(hasTask || hasCountdown) && (
                          <HeroCalendar.CellIndicator className={hasCountdown && !hasTask ? 'my-day-calendar-countdown' : undefined} />
                        )}
                      </>
                    )}
                  </HeroCalendar.Cell>
                );
              }}
            </HeroCalendar.GridBody>
          </HeroCalendar.Grid>
        </HeroCalendar>
      </div>
    </section>
  );
}
