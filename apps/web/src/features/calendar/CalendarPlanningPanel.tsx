import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Task, TimeBlock, UpdateTaskRequest, UpdateTimeBlockRequest } from '@mindoist/shared/types';
import { effectiveTaskColor } from '@/lib/task-colors';
import { PlannerPanel, type PlannerItem } from '@/ui/blocks/planner-panel/component';
import { PlanningCeremony } from '@/components/PlanningCeremony';
import { PersistentResizablePanel } from '@/components/PersistentResizablePanel';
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
}

function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours}:${String(rest).padStart(2, '0')}` : `${rest}m`;
}

/**
 * The calendar's Plan panel: the day's numbers (PlanningCeremony) above the kit's
 * PlannerPanel — today, overdue and the backlog by project, searchable, dragged
 * onto a day or a time, or placed with Schedule in the next free slot today.
 */
export function CalendarPlanningPanel({ tasks, todayTasks, backlogTasks, projects, timeBlocks, workHoursPerDay, onSelectTask, onUpdateTask, onUpdateTimeBlock, onScheduleTask }: Props) {
  const { t } = useTranslation('tasks');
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
        meta: [overdueItem && task.deadline?.date ? task.deadline.date : null, task.estimateMin ? duration(task.estimateMin) : null].filter(Boolean).join(' · ') || undefined,
        overdue: overdueItem,
      };
    };
    return [
      ...todayTasks.map(task => toItem(task, t('calendar.panelToday'))),
      ...overdue.map(task => toItem(task, t('calendar.panelOverdue'), true)),
      ...groups.flatMap(([, group]) => group.tasks.map(task => toItem(task, `${t('calendar.panelBacklog')} · ${group.label}`))),
    ];
  }, [groups, overdue, projectMap, t, todayTasks]);

  return (
    <PersistentResizablePanel className="calendar-panel flex shrink-0 flex-col gap-3 overflow-hidden" label={t('calendar.planningPanel')} storageKey="mindoist:panel:calendar-plan-width" defaultWidth={300} minWidth={240} maxWidth={480}>
      <div className="shrink-0 rounded-3xl bg-surface p-3 shadow-surface">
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
      <PlannerPanel
        data-testid="calendar-planner"
        className="min-h-0 flex-1 overflow-y-auto"
        title={t('calendar.planningPanel')}
        description={t('calendar.planningPanelHint')}
        items={items}
        emptyText={t('calendar.panelEmptyBacklog')}
        onOpen={id => { const task = tasksById.get(id); if (task) onSelectTask(task); }}
        onSchedule={onScheduleTask ? id => { const task = tasksById.get(id); if (task) onScheduleTask(task); } : undefined}
      />
    </PersistentResizablePanel>
  );
}
