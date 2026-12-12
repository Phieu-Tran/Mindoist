import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Task, TimeBlock, UpdateTaskRequest, UpdateTimeBlockRequest } from '@mindoist/shared/types';
import { effectiveTaskColor } from '@/lib/task-colors';
import { PlannerPanel, type PlannerItem } from '@/ui/blocks/planner-panel/component';
import { PlanningCeremony } from '@/components/PlanningCeremony';
import { dayKey } from './grid/time-grid';

interface Props {
  tasks: Task[];
  todayTasks: Task[];
  backlogTasks: Task[];
  projects: { id: string; name: string; color?: string | null }[];
  timeBlocks: TimeBlock[];
  workHoursPerDay: number;
  onSelectTask: (task: Task) => void;
  onUpdateTask: (id: string, request: UpdateTaskRequest) => Promise<unknown> | void;
  onUpdateTimeBlock: (id: string, request: UpdateTimeBlockRequest) => Promise<void> | void;
  /** Puts the task in the next free slot today (the Schedule button). */
  onScheduleTask?: (task: Task) => void;
  /** Closes the panel (the × in its header). */
  onClose?: () => void;
}


/**
 * The calendar's Plan column, on the right as in the kit's calendar page: the kit's
 * PlannerPanel (today, overdue and the backlog by project, searchable, dragged onto
 * a day or a time, or placed with Schedule in the next free slot today), then the
 * day's numbers (PlanningCeremony).
 */
export function CalendarPlanningPanel({ tasks, todayTasks, backlogTasks, projects, timeBlocks, workHoursPerDay, onSelectTask, onUpdateTask, onUpdateTimeBlock, onScheduleTask, onClose }: Props) {
  const { t, i18n } = useTranslation('tasks');
  const today = dayKey(new Date());
  const overdue = useMemo(() => tasks
    .filter(task => !task.completedAt && Boolean(task.deadline?.date && task.deadline.date < today))
    .sort((left, right) => (left.deadline?.date ?? '').localeCompare(right.deadline?.date ?? '')), [tasks, today]);
  const projectMap = useMemo(() => new Map(projects.map(project => [project.id, project])), [projects]);
  const groups = useMemo(() => {
    const result = new Map<string, { label: string; tasks: Task[] }>();
    for (const task of backlogTasks) {
      const key = task.projectId ?? '__inbox__';
      const group = result.get(key) ?? { label: task.projectId ? projectMap.get(task.projectId)?.name ?? task.projectId : t('sidebar.inbox'), tasks: [] };
      group.tasks.push(task);
      result.set(key, group);
    }
    return [...result.entries()].sort(([left], [right]) => left === '__inbox__' ? -1 : right === '__inbox__' ? 1 : 0);
  }, [backlogTasks, projectMap, t]);
  const tasksById = useMemo(() => new Map(tasks.concat(todayTasks, backlogTasks).map(task => [task.id, task])), [backlogTasks, tasks, todayTasks]);
  const shortDate = useMemo(() => {
    const format = new Intl.DateTimeFormat(i18n.language, { month: 'short', day: 'numeric', year: 'numeric' });
    return (key: string) => format.format(new Date(`${key}T12:00:00`));
  }, [i18n.language]);
  const items = useMemo<PlannerItem[]>(() => {
    const toItem = (task: Task, group: string, overdueItem = false): PlannerItem => {
      const projectColor = task.projectId ? projectMap.get(task.projectId)?.color : null;
      const identity = effectiveTaskColor(task.color, projectColor);
      return {
        id: task.id,
        title: task.title,
        group,
        duration: task.estimateMin && task.estimateMin > 0 ? task.estimateMin : undefined,
        color: identity ? `var(--color-project-${identity}, var(--accent))` : undefined,
        meta: [
          task.deadline?.date ? t('calendar.dueOn', { date: shortDate(task.deadline.date) }) : null,
          task.estimateMin ? t('calendar.minutes', { count: task.estimateMin }) : null,
        ].filter(Boolean).join(' · ') || undefined,
        overdue: overdueItem,
      };
    };
    return [
      ...todayTasks.map(task => toItem(task, t('calendar.panelToday'))),
      ...overdue.map(task => toItem(task, t('calendar.panelOverdue'), true)),
      ...groups.flatMap(([, group]) => group.tasks.map(task => toItem(task, `${t('calendar.panelBacklog')} · ${group.label}`))),
    ];
  }, [groups, overdue, projectMap, shortDate, t, todayTasks]);

  return (
    <aside className="calendar-panel flex w-80 shrink-0 flex-col gap-4 overflow-y-auto" aria-label={t('calendar.planningPanel')}>
      <PlannerPanel
        data-testid="calendar-planner"
        className="shrink-0"
        title={t('calendar.planningPanel')}
        description={t('calendar.planningPanelHint')}
        items={items}
        emptyText={t('calendar.panelEmptyBacklog')}
        onClose={onClose}
        onOpen={id => { const task = tasksById.get(id); if (task) onSelectTask(task); }}
        onSchedule={onScheduleTask ? id => { const task = tasksById.get(id); if (task) onScheduleTask(task); } : undefined}
      />
      <div className="shrink-0 rounded-3xl bg-surface p-4 shadow-surface">
        <PlanningCeremony
          tasks={tasks}
          timeBlocks={timeBlocks}
          workHoursPerDay={workHoursPerDay}
          onUpdateTimeBlock={onUpdateTimeBlock}
          onMoveTomorrow={task => {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            return Promise.resolve(onUpdateTask(task.id, { deadline: { date: dayKey(tomorrow) } })).then(() => undefined);
          }}
          onMoveAllTomorrow={async tasksToMove => {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            await Promise.all(tasksToMove.map(task => onUpdateTask(task.id, { deadline: { date: dayKey(tomorrow) } })));
          }}
        />
      </div>
    </aside>
  );
}
