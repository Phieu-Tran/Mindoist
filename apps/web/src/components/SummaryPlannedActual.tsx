import { useMemo } from 'react';
import { Clock as Clock3 } from '@gravity-ui/icons';
import { useTranslation } from 'react-i18next';
import type { TimeBlock } from '@mindoist/shared/types';
import { useCalendarProjection } from '@/features/calendar/use-calendar-projection';
import { KpiGroup } from '@/ui/composites/kpi-group/component';
import { Widget } from '@/ui/composites/widget/component';

interface Props {
  from: string;
  to: string;
  taskIds: string[];
  timeBlocks?: TimeBlock[];
}

export interface PlannedActualStats {
  plannedMin: number;
  actualMin: number;
  varianceMin: number;
  completedBlocks: number;
  slippedBlocks: number;
  totalBlocks: number;
}

export function summarizeTimeBlocks(blocks: TimeBlock[], now = new Date()): PlannedActualStats {
  const plannedMin = blocks.reduce((total, block) => (
    total + Math.max(0, Math.round((new Date(block.endAt).getTime() - new Date(block.startAt).getTime()) / 60_000))
  ), 0);
  const actualMin = blocks.reduce((total, block) => total + Math.max(0, block.actualMin ?? 0), 0);
  return {
    plannedMin,
    actualMin,
    varianceMin: actualMin - plannedMin,
    completedBlocks: blocks.filter(block => block.completedAt).length,
    slippedBlocks: blocks.filter(block => !block.completedAt && new Date(block.endAt) < now).length,
    totalBlocks: blocks.length,
  };
}

function formatMinutes(minutes: number) {
  const absolute = Math.abs(minutes);
  const hours = Math.floor(absolute / 60);
  const remainder = absolute % 60;
  if (!hours) return `${remainder}m`;
  if (!remainder) return `${hours}h`;
  return `${hours}h ${remainder}m`;
}

export function SummaryPlannedActual({ from, to, taskIds, timeBlocks }: Props) {
  const { t } = useTranslation('tasks');
  const { projection, loading, error: loadError, refetch: load } = useCalendarProjection(
    from, to, Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', timeBlocks === undefined,
  );
  const loadedBlocks = projection?.timeBlocks;
  const error = loadError ? (loadError instanceof Error ? loadError.message : t('summary.plannedActualLoadFailed')) : null;

  const taskIdSet = useMemo(() => new Set(taskIds), [taskIds]);
  const filteredBlocks = useMemo(
    () => (timeBlocks ?? loadedBlocks ?? []).filter(block => taskIdSet.has(block.taskId)),
    [loadedBlocks, taskIdSet, timeBlocks],
  );
  const stats = useMemo(() => summarizeTimeBlocks(filteredBlocks), [filteredBlocks]);
  const progress = stats.plannedMin > 0 ? Math.min(100, Math.round((stats.actualMin / stats.plannedMin) * 100)) : 0;
  const variancePrefix = stats.varianceMin > 0 ? '+' : stats.varianceMin < 0 ? '−' : '';

  // Kit Widget + KpiGroup: the tile owns the loading skeleton and the failed-with-Retry state.
  const status = error ? 'error' : loading && stats.totalBlocks === 0 ? 'loading' : 'ready';
  return (
    <Widget
      data-testid="summary-planned-actual"
      className="col-span-full"
      title={<span className="flex items-center gap-2"><Clock3 className="size-4 text-accent" aria-hidden="true" />{t('summary.plannedActual')}</span>}
      description={t('summary.plannedActualDescription')}
      actions={(
        <span className="text-xs tabular-nums text-muted">
          {t('summary.blocksCompleted', { completed: stats.completedBlocks, total: stats.totalBlocks })}
        </span>
      )}
      status={status}
      errorText={error}
      onRetry={() => { void load(); }}
      minHeight={120}
    >
      <KpiGroup
        variant="secondary"
        size="sm"
        aria-label={t('summary.plannedActual')}
        items={[
          { id: 'planned', label: t('summary.plannedTime'), value: formatMinutes(stats.plannedMin), attributes: { 'data-testid': 'summary-planned-minutes' } },
          { id: 'actual', label: t('summary.actualTime'), value: formatMinutes(stats.actualMin), attributes: { 'data-testid': 'summary-actual-minutes' } },
          { id: 'variance', label: t('summary.variance'), value: `${variancePrefix}${formatMinutes(stats.varianceMin)}`, attributes: { 'data-testid': 'summary-variance-minutes' } },
          { id: 'slipped', label: t('summary.slippedBlocks'), value: stats.slippedBlocks, tone: stats.slippedBlocks > 0 ? 'warning' : 'default', attributes: { 'data-testid': 'summary-slipped-blocks' } },
        ]}
      />

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-default" aria-label={t('summary.actualProgress', { progress })} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <div className="h-full rounded-full bg-accent transition-[width] motion-reduce:transition-none" style={{ width: `${progress}%` }} />
      </div>
    </Widget>
  );
}
