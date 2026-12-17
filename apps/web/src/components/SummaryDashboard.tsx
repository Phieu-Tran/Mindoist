import { useMemo, useState } from 'react';
import { ChartColumn as BarChart3, CircleCheck as CheckCircle2 } from '@gravity-ui/icons';
import { useTranslation } from 'react-i18next';
import type { Project, Tag, Task, TimeBlock } from '@mindoist/shared/types';
import { Alert, Button, ListBox, Select, Skeleton, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { PageHeader } from '@/ui/blocks/page-header/component';
import { KpiGroup } from '@/ui/composites/kpi-group/component';
import { Widget } from '@/ui/composites/widget/component';
import { EmptyBlock } from '@/ui/blocks/empty-block/component';
import { BarChart } from '@/ui/composites/bar-chart/component';
import { cn } from '@/lib/utils';
import { SummaryCalendar } from './SummaryCalendar';
import { SummaryPlannedActual } from './SummaryPlannedActual';
import type { ObsidianSettings } from '@/lib/obsidian-settings';
import './SummaryDashboard.css';

interface Props {
  tasks: Task[];
  projects: Project[];
  tags?: Tag[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectTask?: (task: Task) => void;
  timeBlocks?: TimeBlock[];
  obsidianSettings?: ObsidianSettings;
  onConfigureObsidian?: () => void;
}

type TrendRange = 'week' | 'month' | 'year';

const trendRanges: TrendRange[] = ['week', 'month', 'year'];

function localDayKey(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function level(value: number, max: number) {
  if (value === 0 || max === 0) return 0;
  return Math.max(1, Math.ceil((value / max) * 10));
}

function startOfCurrentWeek(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const day = start.getDay();
  start.setDate(start.getDate() + (day === 0 ? -6 : 1 - day));
  return start;
}

function rangeStart(range: TrendRange, now: Date) {
  if (range === 'week') return startOfCurrentWeek(now);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (range === 'month') {
    start.setDate(1);
    return start;
  }
  start.setMonth(0, 1);
  return start;
}

export function SummaryDashboard({
  tasks,
  projects,
  tags,
  loading,
  error,
  onRetry,
  onSelectTask,
  timeBlocks,
  obsidianSettings,
  onConfigureObsidian,
}: Props) {
  const { t, i18n } = useTranslation('tasks');
  const [projectId, setProjectId] = useState('all');
  const [range, setRange] = useState<TrendRange>('week');
  const timeStoryRange = useMemo(() => {
    const now = new Date();
    return { from: rangeStart(range, now).toISOString(), to: now.toISOString() };
  }, [range]);

  const filteredTasks = useMemo(
    () => projectId === 'all' ? tasks : tasks.filter(task => (task.projectId || 'none') === projectId),
    [projectId, tasks],
  );

  const periodTasks = useMemo(() => {
    const now = new Date();
    const start = rangeStart(range, now);
    return filteredTasks.filter(task => {
      const date = task.completedAt || task.deadline?.date || task.createdAt;
      return date && new Date(date) >= start && new Date(date) <= now;
    });
  }, [filteredTasks, range]);

  const stats = useMemo(() => {
    const now = new Date();
    const today = localDayKey(now);
    const start = rangeStart(range, now);
    const completed = periodTasks.filter(task => task.completedAt).length;
    const open = periodTasks.filter(task => !task.completedAt).length;
    // Overdue is a standing backlog, not something that happened "in" the
    // period: counting only deadlines inside the range reported 0 on a Monday
    // while last week's late tasks were still open.
    const overdue = filteredTasks.filter(task => (
      !task.completedAt && !task.deletedAt && !task.parentId && task.deadline && task.deadline.date < today
    )).length;
    const completedInPeriod = filteredTasks.filter(task => (
      task.completedAt && new Date(task.completedAt) >= start && new Date(task.completedAt) <= now
    )).length;
    return {
      total: periodTasks.length,
      open,
      completed,
      completedInPeriod,
      overdue,
      completionRate: periodTasks.length ? Math.round((completed / periodTasks.length) * 100) : 0,
    };
  }, [filteredTasks, periodTasks, range]);

  const priorityData = useMemo(() => {
    const counts = new Map<number | 'none', number>([[1, 0], [2, 0], [3, 0], [4, 0], ['none', 0]]);
    periodTasks.forEach(task => {
      const key = task.priority != null && task.priority >= 1 && task.priority <= 4 ? task.priority : 'none';
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    const max = Math.max(...counts.values(), 0);
    return [
      { priority: 1 as const, count: counts.get(1) || 0, level: level(counts.get(1) || 0, max) },
      { priority: 2 as const, count: counts.get(2) || 0, level: level(counts.get(2) || 0, max) },
      { priority: 3 as const, count: counts.get(3) || 0, level: level(counts.get(3) || 0, max) },
      { priority: 4 as const, count: counts.get(4) || 0, level: level(counts.get(4) || 0, max) },
      { priority: 'none' as const, count: counts.get('none') || 0, level: level(counts.get('none') || 0, max) },
    ];
  }, [periodTasks]);

  const projectData = useMemo(() => {
    const counts = new Map<string, number>();
    periodTasks.forEach(task => {
      const id = task.projectId || 'none';
      counts.set(id, (counts.get(id) || 0) + 1);
    });
    const names = new Map(projects.map(project => [project.id, project.name]));
    const values = Array.from(counts, ([id, count]) => ({
      id,
      count,
      name: id === 'none' ? t('summary.noProject') : names.get(id) || t('summary.unknownProject'),
    })).sort((a, b) => b.count - a.count).slice(0, 6);
    const max = Math.max(...values.map(item => item.count), 0);
    return values.map(item => ({ ...item, level: level(item.count, max) }));
  }, [projects, t, periodTasks]);

  const trend = useMemo(() => {
    const completedByKey = new Map<string, number>();
    filteredTasks.forEach(task => {
      if (!task.completedAt) return;
      const completedAt = new Date(task.completedAt);
      if (range === 'year') {
        const key = `${completedAt.getFullYear()}-${String(completedAt.getMonth() + 1).padStart(2, '0')}`;
        completedByKey.set(key, (completedByKey.get(key) || 0) + 1);
        return;
      }
      const key = localDayKey(completedAt);
      completedByKey.set(key, (completedByKey.get(key) || 0) + 1);
    });

    const now = new Date();
    const days = range === 'week' ? 7 : range === 'month' ? 30 : 12;
    const buckets = Array.from({ length: days }, (_, index) => {
      const date = new Date();
      date.setHours(12, 0, 0, 0);
      if (range === 'year') {
        date.setMonth(now.getMonth() - (days - index - 1), 1);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        return {
          key,
          count: completedByKey.get(key) || 0,
          label: date.toLocaleDateString(i18n.language, { month: 'short' }),
        };
      }
      date.setDate(date.getDate() - (days - index - 1));
      const key = localDayKey(date);
      return {
        key,
        count: completedByKey.get(key) || 0,
        label: date.toLocaleDateString(i18n.language, range === 'week'
          ? { weekday: 'narrow' }
          : { day: 'numeric' }),
      };
    });
    const max = Math.max(...buckets.map(day => day.count), 0);
    return buckets.map(day => ({ ...day, level: level(day.count, max) }));
  }, [filteredTasks, i18n.language, range]);

  if (loading) {
    return (
      <div data-testid="summary-loading" className="flex flex-col gap-4" aria-label={t('summary.loading')} aria-busy="true">
        <Skeleton className="h-9 w-52 rounded-lg" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map(item => <Skeleton key={item} className="h-28 rounded-3xl" />)}
        </div>
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert status="danger" data-testid="summary-error">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Description>{error}</Alert.Description>
        </Alert.Content>
        <Button size="sm" variant="secondary" onPress={onRetry}>{t('list.retry')}</Button>
      </Alert>
    );
  }

  const rangeSwitch = (
    <ToggleButtonGroup
      aria-label={t('summary.range')}
      size="sm"
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[range]}
      onSelectionChange={keys => {
        const [next] = [...keys];
        if (next === 'week' || next === 'month' || next === 'year') setRange(next);
      }}
    >
      {trendRanges.map(nextRange => (
        <ToggleButton key={nextRange} id={nextRange} data-testid={`summary-range-${nextRange}`}>
          {t(`summary.${nextRange}`)}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );

  const projectFilter = (
    <Select
      aria-label={t('summary.projectFilter')}
      selectedKey={projectId}
      onSelectionChange={key => setProjectId(String(key))}
      className="w-52"
      data-testid="summary-project-filter"
    >
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          <ListBox.Item id="all" textValue={t('summary.allProjects')}>{t('summary.allProjects')}<ListBox.ItemIndicator /></ListBox.Item>
          <ListBox.Item id="none" textValue={t('summary.noProject')}>{t('summary.noProject')}<ListBox.ItemIndicator /></ListBox.Item>
          {projects.map(project => (
            <ListBox.Item key={project.id} id={project.id} textValue={project.name}>{project.name}<ListBox.ItemIndicator /></ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );

  const priorityLabel = (priority: 1 | 2 | 3 | 4 | 'none') => (priority === 'none' ? t('detail.noPriority') : `P${priority}`);

  return (
    <section data-testid="summary-dashboard" aria-labelledby="summary-title" className="flex flex-col gap-6">
      <PageHeader
        className="mb-0"
        pretitle={t('summary.eyebrow')}
        title={<span id="summary-title">{t('summary.title')}</span>}
        description={t('summary.subtitle')}
        actions={<>{projectFilter}{rangeSwitch}</>}
      />

      {tasks.length === 0 ? (
        <EmptyBlock
          data-testid="summary-empty"
          dashed
          icon={<BarChart3 />}
          title={t('summary.emptyTitle')}
          description={t('summary.emptyDescription')}
        />
      ) : (
        <>
          {/* Kit KpiGroup: the five numbers on one surface, split by hairlines; values roll when the range or project changes. */}
          <KpiGroup
            aria-label={t('summary.title')}
            items={[
              { id: 'total', label: t('summary.total'), value: stats.total, attributes: { 'data-testid': 'summary-total' } },
              { id: 'open', label: t('summary.open'), value: stats.open, attributes: { 'data-testid': 'summary-open' } },
              { id: 'completed', label: t('summary.completed'), value: stats.completed, of: stats.total, caption: `${stats.completionRate}%`, tone: stats.completed > 0 ? 'success' : 'default', attributes: { 'data-testid': 'summary-completed' } },
              { id: 'period', label: t(`summary.${range}`), value: stats.completedInPeriod, data: trend.map(bucket => bucket.count), slot: 0, attributes: { 'data-testid': 'summary-completed-period' } },
              { id: 'overdue', label: t('summary.overdue'), value: stats.overdue, tone: stats.overdue > 0 ? 'danger' : 'default', attributes: { 'data-testid': 'summary-overdue' } },
            ]}
          />

          <div className="grid gap-4 xl:grid-cols-2">
            <SummaryPlannedActual
              from={timeStoryRange.from}
              to={timeStoryRange.to}
              taskIds={filteredTasks.map(task => task.id)}
              timeBlocks={timeBlocks}
            />
            <Widget
              title={t('summary.trend')}
              description={t('summary.trendDescription')}
              legend={[{ label: t('summary.completed'), color: 0 }]}
              footer={<span className="sr-only">{t('summary.trendAria', { range: t(`summary.${range}`) })}</span>}
            >
              <BarChart
                categories={trend.map(bucket => bucket.label)}
                series={[{ id: 'completed', name: t('summary.completed'), data: trend.map(bucket => bucket.count), slot: 0 }]}
                height={220}
              />
            </Widget>

            <Widget title={t('summary.byPriority')}>
              <BarChart
                orientation="horizontal"
                showValues
                categories={priorityData.map(item => priorityLabel(item.priority))}
                series={[{ id: 'tasks', name: t('summary.total'), data: priorityData.map(item => item.count), slot: 3 }]}
              />
            </Widget>

            <Widget title={projectId === 'all' ? t('summary.byProject') : t('summary.projectTasks')}>
              {projectId === 'all' ? (
                <BarChart
                  orientation="horizontal"
                  showValues
                  categories={projectData.map(item => item.name)}
                  series={[{ id: 'tasks', name: t('summary.total'), data: projectData.map(item => item.count), slot: 0 }]}
                />
              ) : periodTasks.length === 0 ? (
                <EmptyBlock size="sm" card={false} data-testid="summary-project-tasks-empty" title={t('summary.noTasksForProject')} />
              ) : (
                <ul data-testid="summary-project-tasks" className="flex flex-col">
                  {periodTasks.map(task => (
                    <li key={task.id}>
                      <button
                        type="button"
                        onClick={() => onSelectTask?.(task)}
                        className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-start text-sm hover:bg-default"
                      >
                        <span className={cn('size-2 shrink-0 rounded-full', `summary-priority-${task.priority != null && task.priority >= 1 && task.priority <= 4 ? task.priority : 'none'}`)} aria-hidden="true" />
                        <span className={cn('min-w-0 flex-1 truncate', task.completedAt && 'text-muted line-through')}>{task.title}</span>
                        <span className="text-xs text-muted tabular-nums">
                          {[task.deadline?.date, task.priority != null ? `P${task.priority}` : null].filter(Boolean).join(' · ')}
                        </span>
                        {task.completedAt && <CheckCircle2 className="text-success" aria-label={t('summary.completed')} />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Widget>
          </div>

          <SummaryCalendar
            tasks={filteredTasks}
            projects={projects}
            tags={tags}
            onSelectTask={onSelectTask}
            obsidianSettings={obsidianSettings}
            onConfigureObsidian={onConfigureObsidian}
          />
        </>
      )}
    </section>
  );
}
