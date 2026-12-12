import { Calendar as CalendarDays } from '@gravity-ui/icons';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Countdown } from '@mindoist/shared/types';
import { Skeleton } from './ui/skeleton';
import { taskColorClass } from '@/lib/task-colors';

const dayMs = 86_400_000;

function countdownTarget(targetDate: string) {
  const target = new Date(targetDate);
  // Existing countdowns encode date-only values as UTC midnight.
  const allDay = target.getUTCHours() === 0 && target.getUTCMinutes() === 0 && target.getUTCSeconds() === 0;
  return { at: allDay ? new Date(`${targetDate.slice(0, 10)}T23:59:59.999`).getTime() : target.getTime(), allDay };
}

interface TodayCountdownWidgetProps {
  countdowns: Countdown[];
  loading?: boolean;
}

export function TodayCountdownWidget({ countdowns, loading = false }: TodayCountdownWidgetProps) {
  const { t, i18n } = useTranslation('tasks');
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(i18n.language, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), [i18n.language]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!countdowns.length) return;
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 30_000);
    window.addEventListener('focus', update);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', update); };
  }, [countdowns.length]);
  const sorted = useMemo(() => countdowns.filter(item => !item.deletedAt)
    .map(item => ({ item, ...countdownTarget(item.targetDate) }))
    .filter(({ at }) => Number.isFinite(at))
    .sort((a, b) => a.at - b.at), [countdowns]);
  const visible = sorted.filter(({ at }) => at >= now)
    .slice(0, 3);

  if (!loading && visible.length === 0) return null;

  return (
    <section className="mb-4" aria-labelledby="today-countdowns-title" data-testid="today-countdown-widget">
      {/* A glanceable strip, not a hero: the heading stays for assistive tech
          and the cards are one compact line each, so today's tasks start
          above the fold. In My Day's right-hand column (a wide list area)
          the cards stack and the heading shows, like the list's own groups. */}
      <h2 id="today-countdowns-title" className="sr-only @6xl:not-sr-only @6xl:m-0 @6xl:px-3 @6xl:pb-2 @6xl:text-xs @6xl:font-semibold @6xl:uppercase @6xl:tracking-wide @6xl:text-muted">{t('sidebar.countdown')}</h2>
      {loading ? (
        <div className="grid gap-2 sm:grid-cols-3 @6xl:grid-cols-1" role="status" aria-label={t('list.loading')}>
          {[0, 1, 2].map(item => <Skeleton key={item} className="h-14 rounded-2xl @6xl:h-20 @6xl:rounded-3xl" />)}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3 @6xl:grid-cols-1 @6xl:gap-2">
          {visible.map(({ item, at, allDay }) => {
            const target = new Date(at);
            const today = new Date(now);
            const days = Math.round((Date.UTC(target.getFullYear(), target.getMonth(), target.getDate()) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / dayMs);
            const minutes = Math.max(1, Math.ceil((at - now) / 60_000));
            // The number and its unit are separate so the right-hand column can
            // set the number large with the unit under it.
            const value = days > 0 ? String(days) : allDay ? t('calendar.today')
              : t('dueCountdown.remaining', { duration: minutes >= 60 ? t('dueCountdown.hoursMinutes', { hours: Math.floor(minutes / 60), minutes: minutes % 60 }) : t('dueCountdown.minutes', { minutes }) });
            const unit = days > 0 ? t('calendar.daysShort') : null;
            return (
              <article key={item.id} className={`countdown-card flex min-w-0 items-center gap-3 rounded-2xl bg-surface p-2 shadow-surface @6xl:gap-3.5 @6xl:rounded-3xl @6xl:p-3 ${taskColorClass(item.color)}`}>
                <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-default text-[var(--task-color-accent)] @6xl:size-14 @6xl:rounded-2xl" aria-hidden="true">
                  <CalendarDays className="h-4 w-4" />
                  {item.imageUrl && <img key={item.imageUrl} src={item.imageUrl} alt="" width={36} height={36} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate text-sm font-medium @6xl:text-[0.9375rem]" title={item.title}>{item.title}</p>
                  <p className="m-0 hidden truncate text-xs text-muted @6xl:mt-0.5 @6xl:block">{dateFormat.format(target)}</p>
                </div>
                <p className="m-0 shrink-0 pr-1.5 text-sm font-semibold tabular-nums text-accent @6xl:flex @6xl:flex-col @6xl:items-end @6xl:pr-1 @6xl:leading-none">
                  <span className="@6xl:text-2xl @6xl:tracking-tight">{value}</span>
                  {unit && <span className="@6xl:mt-1 @6xl:text-[11px] @6xl:font-medium @6xl:text-muted">{' '}{unit}</span>}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
