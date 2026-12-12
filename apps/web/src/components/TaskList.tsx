import { memo, useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { projectColorClass } from '@/lib/project-colors';
import { effectiveTaskColor, taskColorClass } from '@/lib/task-colors';
import { useTranslation } from 'react-i18next';
import { ArrowsRotateRight as Repeat, TriangleExclamation as AlertTriangle, Calendar as CalendarDays, Calendar as CalendarRange, Tray as Inbox, CircleCheck as CheckCircle2, Plus, ListCheck as ListChecks, TrashBin as Trash2, Xmark as X, ArrowRotateLeft as RotateCcw, Tag as TagIcon } from '@gravity-ui/icons';
import { Checkbox } from './ui/checkbox';
import { Skeleton } from './ui/skeleton';
import { Button } from './ui/button';
import { EmptyBlock } from '@/ui/blocks/empty-block/component';
import { KIT_DRAG_TYPE } from '@/ui/composites/_dom/drag';
import { useCountdownLabel } from './DueCountdown';
import { cn } from '@/lib/utils';
import type { Project, Tag as TagType, Task } from '@mindoist/shared/types';
import type { SidebarView } from '../hooks/useApi';
import { TaskRow as KitTaskRow } from '@/ui/blocks/task-row/component';

interface Props {
  tasks: Task[];
  loading: boolean;
  error?: string | null;
  onToggle: (task: Task) => void;
  onSelect: (task: Task) => void;
  onBulkComplete?: (tasks: Task[]) => void;
  onBulkDelete?: (tasks: Task[]) => void;
  onRetry?: () => void;
  onMakeSubtask?: (taskId: string, parentId: string) => void;
  onRestore?: (taskId: string) => void;
  view?: SidebarView;
  selectedTaskId?: string;
  bulkSelectedIds?: ReadonlySet<string>;
  onBulkSelectionChange?: (ids: Set<string>) => void;
  tags?: TagType[];
  projects?: Project[];
}

const TASK_DRAG_TYPE = 'application/x-task-drag';
const CALENDAR_TASK_DRAG_TYPE = 'application/x-panel-task';
const TASK_DURATION_DRAG_TYPE = 'application/x-task-duration';

function toDayKey(iso: string): string {
  return iso.slice(0, 10);
}

// Day keys are compared in the user's local calendar. `toISOString()` is UTC,
// so before 07:00 in UTC+7 it still reports yesterday and "Today" headings
// landed on the wrong group.
function localDayKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function relativeDayKey(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return localDayKey(date);
}

// "Thu, Nov 19" — and the year only when it is not the current one — instead
// of a raw 2026-11-19 key.
function formatFriendlyDate(key: string, locale?: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (Number.isNaN(date.getTime())) return key;
  return date.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(y !== new Date().getFullYear() ? { year: 'numeric' } : {}),
  });
}

function formatDateHeading(key: string, t: (k: string) => string, locale?: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return t('meta.noDate');
  if (key === relativeDayKey(0)) return t('completedView.today');
  if (key === relativeDayKey(-1)) return t('completedView.yesterday');
  if (key === relativeDayKey(1)) return `${t('meta.dueTomorrow')} · ${formatFriendlyDate(key, locale)}`;
  return formatFriendlyDate(key, locale);
}

function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

function getDueMeta(task: Task, t: (k: string, opts?: any) => string, locale?: string): { label: string; className: string } | null {
  if (!task.deadline) return null;
  const dueDate = task.deadline.date;
  const today = relativeDayKey(0);
  const tomorrow = relativeDayKey(1);

  // Date range display when startDate exists and differs from dueDate
  if (task.startDate) {
    const startDateStr = task.startDate.slice(0, 10);
    if (startDateStr !== dueDate) {
      const label = `${formatShortDate(startDateStr)} → ${formatShortDate(dueDate)}`;
      if (task.completedAt) return { label, className: 'text-muted' };
      if (dueDate < today) return { label, className: 'text-danger font-medium' };
      return { label, className: 'text-muted' };
    }
  }

  if (task.completedAt) {
    return { label: formatFriendlyDate(dueDate, locale), className: 'text-muted' };
  }
  if (dueDate < today) {
    return { label: t('meta.dueOverdue'), className: 'text-danger font-medium' };
  }
  if (dueDate === today) {
    // A timed deadline that already passed today is overdue too: the chip used
    // to stay accent-blue while its own countdown read "3h overdue".
    const time = task.deadline.time;
    if (time) {
      const [hours, minutes] = time.split(':').map(Number);
      const due = new Date();
      due.setHours(hours, minutes, 0, 0);
      if (due.getTime() < Date.now()) return { label: t('meta.dueToday'), className: 'text-danger font-medium' };
    }
    return { label: t('meta.dueToday'), className: 'text-accent font-medium' };
  }
  if (dueDate === tomorrow) {
    return { label: t('meta.dueTomorrow'), className: 'text-muted' };
  }
  return { label: formatFriendlyDate(dueDate, locale), className: 'text-muted' };
}

function getPriorityLabel(priority: number | null): string | null {
  return priority != null && priority >= 1 && priority <= 4 ? `P${priority}` : null;
}

function getPriorityChipClass(priority: number | null): string | null {
  if (priority === 1) return 'chip-p1';
  if (priority === 2) return 'chip-p2';
  if (priority === 3) return 'chip-p3';
  if (priority === 4) return 'chip-p4';
  return null;
}

function getDueChipClass(dueClassName: string): string {
  if (dueClassName.includes('text-danger')) return 'chip-overdue';
  if (dueClassName.includes('text-accent')) return 'chip-today';
  return 'chip-neutral';
}

interface SubtaskStat { done: number; total: number }

const LEADING_EMOJI = /^\p{Extended_Pictographic}/u;
function startsWithEmoji(name: string): boolean {
  return LEADING_EMOJI.test(name.trim());
}

// Same "has anything to show" check drives both TaskMeta's render-nothing
// path and TaskRow's row-height class — kept as one function so they can
// never disagree (an empty meta div under a tall row, or vice versa).
function taskHasMetadata(task: Task, subtaskStat?: SubtaskStat): boolean {
  return Boolean(
    task.deadline ||
    task.projectId ||
    task.tagIds.length > 0 ||
    (task.priority != null && task.priority >= 1 && task.priority <= 4) ||
    task.rrule ||
    (subtaskStat && subtaskStat.total > 0)
  );
}

function TaskMeta({
  task,
  projectMap,
  tagMap,
  subtaskStat,
  inOverdueGroup = false,
  t,
}: {
  task: Task;
  projectMap: ReadonlyMap<string, Project>;
  tagMap: ReadonlyMap<string, TagType>;
  subtaskStat?: SubtaskStat;
  inOverdueGroup?: boolean;
  t: (k: string, opts?: any) => string;
}) {
  const { i18n } = useTranslation();
  const due = getDueMeta(task, t, i18n.language);
  const countdownDate = task.deadline?.date ?? null;
  const countdownTime = task.deadline?.time ?? null;
  const countdown = useCountdownLabel(countdownDate, countdownTime, task.completedAt, { coarseOverdue: true, shortOverdue: inOverdueGroup });
  // "Overdue · 3 days overdue" said the same thing twice, on every late row.
  // Once the countdown itself reads overdue, the generic word is dropped; a
  // date range ("31/08 → 08/10") still carries information and stays.
  const dueLabelIsRedundant = Boolean(
    due && countdown?.urgency === 'overdue'
    && due.label === t('meta.dueOverdue'),
  );
  const priorityLabel = getPriorityLabel(task.priority);
  const priorityChipClass = getPriorityChipClass(task.priority);
  const project = task.projectId ? projectMap.get(task.projectId) : null;
  const taskTags = task.tagIds
    .map(id => tagMap.get(id))
    .filter((tag): tag is TagType => Boolean(tag));

  if (!taskHasMetadata(task, subtaskStat)) return null;

  return (
    <div className="mt-1 flex min-w-0 flex-nowrap items-center gap-1.5 overflow-hidden">
      {due && (
        // One chip carries both the due label and the live countdown
        // (e.g. "Today 14:00 · Due in 3h") instead of two separate badges —
        // testids on the inner spans stay distinct so both pieces remain
        // independently assertable.
        <span className={cn('chip chip-plain shrink-0', getDueChipClass(due.className))}>
          {/* Every row under the Overdue heading is late: a red icon on each
              one is noise, the red number already says it. */}
          <CalendarDays className={cn('h-3 w-3', inOverdueGroup && 'text-muted')} />
          {!dueLabelIsRedundant && (
            <span data-testid={`task-due-${task.id}`}>
              {due.label}
              {countdownTime && !task.completedAt && ` ${countdownTime}`}
            </span>
          )}
          {countdown && (
            <>
              {!dueLabelIsRedundant && <span aria-hidden="true" className="opacity-60">·</span>}
              <time
                dateTime={countdownDate ?? undefined}
                role="timer"
                aria-live="off"
                data-urgency={countdown.urgency}
                data-testid={`task-countdown-${task.id}`}
              >
                {countdown.label}
              </time>
            </>
          )}
        </span>
      )}
      {project && (
        <span data-testid={`task-project-${task.id}`} className="chip chip-plain chip-neutral shrink-0">
          {/* A name that opens with an emoji already has its own marker. */}
          {!startsWithEmoji(project.name) && (
            <span className={cn('w-1.5 h-1.5 rounded-full', projectColorClass(project.color))} />
          )}
          {project.name}
        </span>
      )}
      {taskTags.length > 0 && (
        <span
          data-testid={`task-tag-${task.id}`}
          className="chip chip-neutral min-w-0 max-w-28 shrink"
          title={taskTags.map(tag => `#${tag.name}`).join(', ')}
        >
          <TagIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">#{taskTags[0].name}</span>
          {taskTags.length > 1 && <span className="shrink-0">+{taskTags.length - 1}</span>}
        </span>
      )}
      {priorityLabel && priorityChipClass && (
        <span data-testid={`task-priority-${task.id}`} className={cn('chip shrink-0', priorityChipClass)}>
          {priorityLabel}
        </span>
      )}
      {task.rrule && (
        <span data-testid={`task-rrule-${task.id}`} className="chip chip-neutral shrink-0">
          <Repeat className="h-3 w-3" />
          {t('repeatBadge')}
        </span>
      )}
      {subtaskStat && subtaskStat.total > 0 && (
        <span data-testid={`task-subtasks-${task.id}`} className="chip chip-neutral shrink-0">
          <ListChecks className="h-3 w-3" />
          {t('meta.subtaskCount', { done: subtaskStat.done, total: subtaskStat.total })}
        </span>
      )}
    </div>
  );
}

// Rows are memoized; a parent that passes a new function every render would
// still re-render all of them. This keeps one function per handler that
// always calls the latest one.
function useStableHandler<A extends unknown[], R>(handler: (...args: A) => R) {
  const latest = useRef(handler);
  useLayoutEffect(() => { latest.current = handler; });
  return useCallback((...args: A) => latest.current(...args), []);
}

const TaskRow = memo(function TaskRow({
  task,
  projectMap,
  tagMap,
  subtaskStat,
  onToggle,
  onSelect,
  onSelectForBulk,
  isAnimating,
  isSelected,
  isBulkEnabled,
  isBulkActive,
  isBulkSelected,
  t,
  index,
  onMakeSubtask,
  isDragOver,
  onRowDragStart,
  onRowDragOver,
  onRowDragLeave,
  onRowDrop,
  onRowDragEnd,
  onRestore,
  deferOffscreen,
  inOverdueGroup = false,
}: {
  task: Task;
  projectMap: ReadonlyMap<string, Project>;
  tagMap: ReadonlyMap<string, TagType>;
  subtaskStat?: SubtaskStat;
  onToggle: (task: Task) => void;
  onSelect: (task: Task) => void;
  onSelectForBulk?: (task: Task) => void;
  isAnimating: boolean;
  isSelected: boolean;
  isBulkEnabled: boolean;
  isBulkActive: boolean;
  isBulkSelected: boolean;
  t: (k: string, opts?: any) => string;
  index: number;
  onMakeSubtask?: (taskId: string, parentId: string) => void;
  isDragOver: boolean;
  onRowDragStart: (task: Task, event: React.DragEvent) => void;
  onRowDragOver: (task: Task, event: React.DragEvent) => void;
  onRowDragLeave: () => void;
  onRowDrop: (task: Task, event: React.DragEvent) => void;
  onRowDragEnd: () => void;
  onRestore?: (taskId: string) => void;
  deferOffscreen: boolean;
  inOverdueGroup?: boolean;
}) {
  const hasMeta = taskHasMetadata(task, subtaskStat);
  const isPending = task.id.startsWith('optimistic-');
  const identityColor = effectiveTaskColor(
    task.color,
    task.projectId ? projectMap.get(task.projectId)?.color : null,
  );
  // Once bulk selection is active, the left slot takes over as the
  // bulk-select checkbox (replacing complete) so there is only ever one
  // checkbox per row — the old layout showed complete (left) AND a
  // fully-opaque bulk checkbox (right) at the same time once bulk mode
  // was active, which read as two unrelated checkboxes on two ends.
  const showBulkOnLeft = isBulkEnabled && isBulkActive && !onRestore;

  const leading = onRestore ? (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      data-testid={`task-restore-${task.id}`}
      onClick={(e) => { e.stopPropagation(); onRestore(task.id); }}
      aria-label={t('list.restoreTask')}
      className="mt-0.5 h-5 w-5 shrink-0 text-muted hover:text-accent"
    >
      <RotateCcw className="h-3.5 w-3.5" />
    </Button>
  ) : showBulkOnLeft ? (
    <Checkbox
      data-testid={`task-select-${task.id}`}
      checked={isBulkSelected}
      onCheckedChange={() => onSelectForBulk?.(task)}
      aria-label={t('list.selectTask', { title: task.title })}
      className="mt-0.5 shrink-0"
    />
  ) : (
    <Checkbox
      data-testid={`task-toggle-${task.id}`}
      checked={!!task.completedAt}
      onCheckedChange={() => onToggle(task)}
      aria-label={t('list.toggleComplete', { title: task.title })}
      className="mt-0.5 shrink-0"
    />
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.015, 0.12) }}
      style={deferOffscreen ? { contentVisibility: 'auto', containIntrinsicSize: 'auto 3.5rem' } : undefined}
    >
      <KitTaskRow
        as="div"
        task={{ id: task.id, title: task.title, done: Boolean(task.completedAt) }}
        onOpen={() => onSelect(task)}
        openLabel={null}
        selected={isSelected}
        divided={false}
        leading={leading}
        titleProps={{ 'data-testid': `task-title-${task.id}` }}
        details={hasMeta ? <TaskMeta task={task} projectMap={projectMap} tagMap={tagMap} subtaskStat={subtaskStat} inOverdueGroup={inOverdueGroup} t={t} /> : undefined}
        actions={isBulkEnabled && !isBulkActive && !onRestore ? (
          <Checkbox
            data-testid={`task-select-${task.id}`}
            checked={isBulkSelected}
            onCheckedChange={() => onSelectForBulk?.(task)}
            aria-label={t('list.selectTask', { title: task.title })}
            className="h-4 w-4 rounded-chip border-muted/45 bg-background/80 shadow-none opacity-0 transition-opacity hover:bg-default group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
          />
        ) : undefined}
        data-testid={`task-${task.id}`}
        inert={isPending}
        aria-busy={isPending || undefined}
        nativeDraggable={!isPending && Boolean(onMakeSubtask)}
        onDragStart={event => onRowDragStart(task, event)}
        onDragOver={event => onRowDragOver(task, event)}
        onDragLeave={onRowDragLeave}
        onDrop={event => onRowDrop(task, event)}
        onDragEnd={onRowDragEnd}
        className={cn(
          'task-row-density group relative transition-colors',
          hasMeta && 'task-row-density-has-meta',
          // The row's colour (its own, else its project's) is a slim bar at the
          // left edge, not a wash across the row.
          identityColor && 'task-row-identity',
          taskColorClass(identityColor),
          isAnimating && 'task-completing',
          isDragOver && 'ring-2 ring-inset ring-accent bg-accent/5',
        )}
      />
    </motion.div>
  );
});

function BulkActionBar({
  selectedCount,
  canComplete,
  canSelectVisible,
  onSelectVisible,
  onComplete,
  onDelete,
  onClear,
  t,
}: {
  selectedCount: number;
  canComplete: boolean;
  canSelectVisible: boolean;
  onSelectVisible: () => void;
  onComplete?: () => void;
  onDelete?: () => void;
  onClear: () => void;
  t: (k: string, opts?: any) => string;
}) {
  if (selectedCount === 0) return null;

  return (
    <div data-testid="bulk-action-bar" className="mb-2 flex min-h-10 flex-wrap items-center gap-2 rounded-md border border-border/70 bg-default/35 px-2 py-1.5 text-xs text-muted">
      <span data-testid="bulk-selected-count" className="mr-auto font-medium text-foreground">
        {t('list.selectedCount', { count: selectedCount })}
      </span>
      {canSelectVisible && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="bulk-select-visible"
          onClick={onSelectVisible}
          className="h-8 gap-1.5 px-2 text-xs"
        >
          <ListChecks className="h-3.5 w-3.5" />
          {t('list.selectVisible')}
        </Button>
      )}
      {onComplete && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="bulk-complete"
          disabled={!canComplete}
          onClick={onComplete}
          className="h-8 gap-1.5 px-2 text-xs"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {t('list.bulkComplete')}
        </Button>
      )}
      {onDelete && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="bulk-delete"
          onClick={onDelete}
          className="h-8 gap-1.5 px-2 text-xs text-danger hover:text-danger"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {t('list.bulkDelete')}
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        data-testid="bulk-clear"
        aria-label={t('list.clearSelection')}
        onClick={onClear}
        className="h-8 w-8"
      >
        <X className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

function EmptyState({ view, t }: { view: SidebarView; t: (k: string) => string }) {
  const emptyKeyMap: Record<SidebarView, string> = {
    summary: 'list.emptySearch',
    all: 'list.emptyInbox',
    inbox: 'list.emptyInbox',
    today: 'list.emptyToday',
    next7: 'list.emptyNext7',
    overdue: 'list.emptyOverdue',
    completed: 'list.emptyCompleted',
    trashed: 'list.emptyTrashed',
    projects: 'list.emptyProject',
    tags: 'list.emptyTag',
    notes: 'list.emptySearch',
    calendar: 'list.emptySearch',
    countdown: 'list.emptySearch',
    import: 'list.emptySearch',
    settings: 'list.emptySearch',
    export: 'list.emptySearch',
    admin: 'list.emptySearch',
  };

  const iconMap: Record<SidebarView, React.ComponentType<{ className?: string }>> = {
    summary: Inbox,
    all: Inbox,
    inbox: Inbox,
    today: CalendarDays,
    next7: CalendarRange,
    overdue: AlertTriangle,
    completed: CheckCircle2,
    trashed: Trash2,
    projects: Inbox,
    tags: Inbox,
    notes: Inbox,
    calendar: CalendarDays,
    countdown: Inbox,
    import: Inbox,
    settings: Inbox,
    export: Inbox,
    admin: Inbox,
  };

  const Icon = iconMap[view];

  return (
    <EmptyBlock data-testid="empty-message" dashed className="mx-auto mt-6 max-w-md" icon={<Icon />} title={t(emptyKeyMap[view])} />
  );
}

function LoadingSkeleton() {
  return (
    <div data-testid="task-list-loading" className="flex-1">
      <div className="flex flex-col gap-0.5">
        <Skeleton className="h-14 w-full rounded-none border-b border-border/70" />
        <Skeleton className="h-14 w-full rounded-none border-b border-border/70" />
        <Skeleton className="h-14 w-3/4 rounded-none border-b border-border/70" />
        <Skeleton className="h-14 w-full rounded-none border-b border-border/70" />
      </div>
    </div>
  );
}

export function TaskList({ tasks, loading, error, onToggle, onSelect, onBulkComplete, onBulkDelete, onRetry, onMakeSubtask, onRestore, view, selectedTaskId, bulkSelectedIds: controlledBulkSelectedIds, onBulkSelectionChange, tags = [], projects = [] }: Props) {
  const { t, i18n } = useTranslation('tasks');
  const [animatingIds, setAnimatingIds] = useState<Set<string>>(new Set());
  const [internalBulkSelectedIds, setInternalBulkSelectedIds] = useState<Set<string>>(new Set());
  const bulkSelectedIds = controlledBulkSelectedIds ?? internalBulkSelectedIds;
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverTaskId, setDragOverTaskId] = useState<string | null>(null);
  const prevCompletedRef = useRef<Set<string>>(new Set());
  const tagMap = useMemo(() => new Map(tags.map(tag => [tag.id, tag])), [tags]);
  const projectMap = useMemo(() => new Map(projects.map(project => [project.id, project])), [projects]);
  const rowToggle = useStableHandler(onToggle);
  const rowSelect = useStableHandler(onSelect);
  const stableMakeSubtask = useStableHandler((taskId: string, parentId: string) => onMakeSubtask?.(taskId, parentId));
  const stableRestore = useStableHandler((taskId: string) => onRestore?.(taskId));
  // Rows read whether these exist (restore button, bulk slot), so keep undefined as undefined.
  const rowMakeSubtask = onMakeSubtask ? stableMakeSubtask : undefined;
  const rowRestore = onRestore ? stableRestore : undefined;

  const subtaskStats = useMemo(() => {
    const map = new Map<string, SubtaskStat>();
    for (const task of tasks) {
      if (!task.parentId) continue;
      const stat = map.get(task.parentId) || { done: 0, total: 0 };
      stat.total += 1;
      if (task.completedAt) stat.done += 1;
      map.set(task.parentId, stat);
    }
    return map;
  }, [tasks]);

  const handleRowDragStart = useCallback((task: Task, event: React.DragEvent) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData(TASK_DRAG_TYPE, task.id);
    event.dataTransfer.setData(CALENDAR_TASK_DRAG_TYPE, task.id);
    event.dataTransfer.setData(TASK_DURATION_DRAG_TYPE, String(task.estimateMin ?? 60));
    // The kit calendars (TimeGrid, EventCalendar) read the kit drag payload.
    event.dataTransfer.setData(KIT_DRAG_TYPE, JSON.stringify({ id: task.id, kind: 'task', title: task.title, duration: task.estimateMin ?? 60 }));
    setDraggedTaskId(task.id);
  }, []);

  const handleRowDragOver = useCallback((task: Task, event: React.DragEvent) => {
    if (!event.dataTransfer.types.includes(TASK_DRAG_TYPE)) return;
    // Cannot drop onto a subtask (only 1 level of nesting allowed)
    if (task.parentId) {
      event.dataTransfer.dropEffect = 'none';
      return;
    }
    event.preventDefault();
    if (draggedTaskId && draggedTaskId !== task.id) setDragOverTaskId(task.id);
  }, [draggedTaskId]);

  const handleRowDragLeave = useCallback(() => setDragOverTaskId(null), []);

  const handleRowDrop = useCallback((task: Task, event: React.DragEvent) => {
    if (!event.dataTransfer.types.includes(TASK_DRAG_TYPE)) return;
    event.preventDefault();
    const draggedId = event.dataTransfer.getData(TASK_DRAG_TYPE) || draggedTaskId;
    setDraggedTaskId(null);
    setDragOverTaskId(null);
    if (task.parentId) return;
    if (draggedId && draggedId !== task.id) stableMakeSubtask(draggedId, task.id);
  }, [draggedTaskId, stableMakeSubtask]);

  const handleRowDragEnd = useCallback(() => {
    setDraggedTaskId(null);
    setDragOverTaskId(null);
  }, []);

  useEffect(() => {
    const newCompleted = new Set<string>();
    tasks.forEach(t => {
      if (t.completedAt && !prevCompletedRef.current.has(t.id)) {
        newCompleted.add(t.id);
      }
    });
    prevCompletedRef.current = new Set(tasks.filter(t => t.completedAt).map(t => t.id));

    if (newCompleted.size > 0) {
      setAnimatingIds(prev => new Set([...prev, ...newCompleted]));
      const timer = setTimeout(() => {
        setAnimatingIds(prev => {
          const next = new Set(prev);
          newCompleted.forEach(id => next.delete(id));
          return next;
        });
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [tasks]);

  const displayTasks = useMemo(() => {
    // Sub-tasks are managed from their parent's detail panel, not as rows in the main list.
    const topLevel = tasks.filter(task => !task.parentId);
    if (view === 'inbox') return topLevel.filter(task => !task.projectId && !task.deadline && !task.completedAt && !task.deletedAt);
    if (view === 'today') {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      return topLevel.filter(task => {
        const start = task.startDate?.slice(0, 10);
        const due = task.deadline?.date;
        if (!start && !due) return true;
        if (due && due <= today) return true;
        return Boolean(start && start <= today && (!due || due >= today));
      });
    }
    if (view !== 'completed') return topLevel;
    return [...topLevel].sort((a, b) => {
      const aTime = a.completedAt ? new Date(a.completedAt).getTime() : 0;
      const bTime = b.completedAt ? new Date(b.completedAt).getTime() : 0;
      return bTime - aTime;
    });
  }, [tasks, view]);

  const bulkEnabled = Boolean(onBulkComplete || onBulkDelete);
  const selectableTasks = useMemo(() => displayTasks.filter(task => !task.id.startsWith('optimistic-')), [displayTasks]);

  const commitBulkSelection = useCallback((next: Set<string>) => {
    if (controlledBulkSelectedIds === undefined) setInternalBulkSelectedIds(next);
    onBulkSelectionChange?.(next);
  }, [controlledBulkSelectedIds, onBulkSelectionChange]);

  useEffect(() => {
    if (bulkSelectedIds.size > 0) {
      const visibleIds = new Set(selectableTasks.map(task => task.id));
      const next = new Set(Array.from(bulkSelectedIds).filter(id => visibleIds.has(id)));
      if (next.size !== bulkSelectedIds.size) commitBulkSelection(next);
    }
  }, [bulkSelectedIds, commitBulkSelection, selectableTasks]);

  const selectedBulkTasks = useMemo(
    () => selectableTasks.filter(task => bulkSelectedIds.has(task.id)),
    [bulkSelectedIds, selectableTasks],
  );

  const incompleteBulkTasks = useMemo(
    () => selectedBulkTasks.filter(task => !task.completedAt),
    [selectedBulkTasks],
  );

  const toggleBulkSelection = useCallback((task: Task) => {
    const next = new Set(bulkSelectedIds);
    if (next.has(task.id)) next.delete(task.id);
    else next.add(task.id);
    commitBulkSelection(next);
  }, [bulkSelectedIds, commitBulkSelection]);

  const clearBulkSelection = useCallback(() => commitBulkSelection(new Set()), [commitBulkSelection]);

  const handleSelectVisible = useCallback(() => {
    commitBulkSelection(new Set(selectableTasks.map(task => task.id)));
  }, [commitBulkSelection, selectableTasks]);

  const handleBulkComplete = useCallback(() => {
    if (incompleteBulkTasks.length === 0) return;
    onBulkComplete?.(incompleteBulkTasks);
    clearBulkSelection();
  }, [clearBulkSelection, incompleteBulkTasks, onBulkComplete]);

  const handleBulkDelete = useCallback(() => {
    if (selectedBulkTasks.length === 0) return;
    onBulkDelete?.(selectedBulkTasks);
    clearBulkSelection();
  }, [clearBulkSelection, onBulkDelete, selectedBulkTasks]);

  const groupedTasks = useMemo(() => {
    if (view !== 'completed' && view !== 'next7' && view !== 'today') return null;
    const day = new Date();
    const today = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    const groups = new Map<string, Task[]>();
    for (const task of displayTasks) {
      let key: string;
      if (view === 'completed') {
        key = task.completedAt ? toDayKey(task.completedAt) : 'unknown';
      } else if (view === 'today') {
        const start = task.startDate?.slice(0, 10);
        const due = task.deadline?.date;
        key = !start && !due ? 'anytime' : due && due < today ? 'overdue' : 'today';
      } else {
        key = task.deadline?.date || 'no-date';
      }
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(task);
    }
    if (view === 'today') {
      // What is late, then what is due, then the undated backlog — the list
      // used to open on whichever group the API happened to return first.
      const order = ['overdue', 'today', 'anytime'];
      return new Map(order.filter(key => groups.has(key)).map(key => [key, groups.get(key)!] as const));
    }
    if (view === 'next7') {
      // Chronological days; tasks inside a day by time, untimed ones last.
      const keys = [...groups.keys()].sort((a, b) => (a === 'no-date' ? 1 : b === 'no-date' ? -1 : a.localeCompare(b)));
      return new Map(keys.map(key => [key, [...groups.get(key)!].sort((a, b) => (a.deadline?.time ?? '99').localeCompare(b.deadline?.time ?? '99'))] as const));
    }
    return groups;
  }, [displayTasks, view]);

  if (loading) return <LoadingSkeleton />;

  return (
    <div data-testid="task-list" className="flex-1">
      {error && (
        <div
          data-testid="error-banner"
          role="alert"
          aria-live="assertive"
          className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger-soft-foreground"
        >
          <span>{error}</span>
          {onRetry && (
            <Button variant="outline" size="sm" data-testid="retry-btn" onClick={onRetry} className="min-h-11 text-xs">
              {t('list.retry')}
            </Button>
          )}
        </div>
      )}

      {displayTasks.length === 0 && !error && <EmptyState view={view || 'inbox'} t={t} />}

      {bulkEnabled && selectedBulkTasks.length > 0 && !error && (
        <BulkActionBar
          selectedCount={selectedBulkTasks.length}
          canComplete={incompleteBulkTasks.length > 0}
          canSelectVisible={selectedBulkTasks.length < selectableTasks.length}
          onSelectVisible={handleSelectVisible}
          onComplete={onBulkComplete ? handleBulkComplete : undefined}
          onDelete={onBulkDelete ? handleBulkDelete : undefined}
          onClear={clearBulkSelection}
          t={t}
        />
      )}

      {(view === 'completed' || view === 'today') && groupedTasks ? (
        Array.from(groupedTasks.entries()).map(([dayKey, dayTasks]) => (
          <div key={dayKey} data-testid={`completed-group-${dayKey}`} className="mt-6 first:mt-0">
            <h4 className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              {view === 'today' ? t(`myDay.${dayKey}`) : formatDateHeading(dayKey, t, i18n.language)}
            </h4>
            <div className="task-list-card flex flex-col overflow-hidden rounded-3xl bg-surface shadow-surface">
              {dayTasks.map((task, index) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  projectMap={projectMap}
                  tagMap={tagMap}
                  subtaskStat={subtaskStats.get(task.id)}
                  onToggle={rowToggle}
                  onSelect={rowSelect}
                  onSelectForBulk={toggleBulkSelection}
                  isAnimating={animatingIds.has(task.id)}
                  isSelected={selectedTaskId === task.id}
                  isBulkEnabled={bulkEnabled}
                  isBulkActive={selectedBulkTasks.length > 0}
                  isBulkSelected={bulkSelectedIds.has(task.id)}
                  t={t}
                  index={index}
                  onMakeSubtask={rowMakeSubtask}
                  isDragOver={dragOverTaskId === task.id}
                  onRowDragStart={handleRowDragStart}
                  onRowDragOver={handleRowDragOver}
                  onRowDragLeave={handleRowDragLeave}
                  onRowDrop={handleRowDrop}
                  onRowDragEnd={handleRowDragEnd}
                  onRestore={rowRestore}
                  deferOffscreen={displayTasks.length > 50}
                  inOverdueGroup={view === 'today' && dayKey === 'overdue'}
                />
              ))}
            </div>
          </div>
        ))
      ) : groupedTasks ? (
        Array.from(groupedTasks.entries()).map(([dayKey, dayTasks]) => (
          <div key={dayKey} data-testid={`group-${dayKey}`} className="mt-6 first:mt-0">
            <h4 className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              {formatDateHeading(dayKey, t, i18n.language)}
            </h4>
            <div className="task-list-card flex flex-col overflow-hidden rounded-3xl bg-surface shadow-surface">
              {dayTasks.map((task, index) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  projectMap={projectMap}
                  tagMap={tagMap}
                  subtaskStat={subtaskStats.get(task.id)}
                  onToggle={rowToggle}
                  onSelect={rowSelect}
                  onSelectForBulk={toggleBulkSelection}
                  isAnimating={animatingIds.has(task.id)}
                  isSelected={selectedTaskId === task.id}
                  isBulkEnabled={bulkEnabled}
                  isBulkActive={selectedBulkTasks.length > 0}
                  isBulkSelected={bulkSelectedIds.has(task.id)}
                  t={t}
                  index={index}
                  onMakeSubtask={rowMakeSubtask}
                  isDragOver={dragOverTaskId === task.id}
                  onRowDragStart={handleRowDragStart}
                  onRowDragOver={handleRowDragOver}
                  onRowDragLeave={handleRowDragLeave}
                  onRowDrop={handleRowDrop}
                  onRowDragEnd={handleRowDragEnd}
                  onRestore={rowRestore}
                  deferOffscreen={displayTasks.length > 50}
                />
              ))}
            </div>
          </div>
        ))
      ) : (
        <div className="task-list-card flex flex-col overflow-hidden rounded-3xl bg-surface shadow-surface">
          {displayTasks.map((task, index) => (
            <TaskRow
              key={task.id}
              task={task}
              projectMap={projectMap}
              tagMap={tagMap}
              subtaskStat={subtaskStats.get(task.id)}
              onToggle={rowToggle}
              onSelect={rowSelect}
              onSelectForBulk={toggleBulkSelection}
              isAnimating={animatingIds.has(task.id)}
              isSelected={selectedTaskId === task.id}
              isBulkEnabled={bulkEnabled}
              isBulkActive={selectedBulkTasks.length > 0}
              isBulkSelected={bulkSelectedIds.has(task.id)}
              t={t}
              index={index}
              onMakeSubtask={rowMakeSubtask}
              isDragOver={dragOverTaskId === task.id}
              onRowDragStart={handleRowDragStart}
              onRowDragOver={handleRowDragOver}
              onRowDragLeave={handleRowDragLeave}
              onRowDrop={handleRowDrop}
              onRowDragEnd={handleRowDragEnd}
              onRestore={rowRestore}
              deferOffscreen={displayTasks.length > 50}
            />
          ))}
        </div>
      )}
    </div>
  );
}
