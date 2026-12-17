'use client'

import { useState, type DragEvent, type FocusEvent, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { Avatar, Button, Checkbox, Chip, Label, toast } from '@heroui/react'
import { ArrowRotateLeft, ListCheck, TrashBin } from '@gravity-ui/icons'
import type { DomProps } from '../../composites/_dom/dom'
import { setKitDrag } from '../../composites/_dom/drag'
import { useKitI18n } from '../../composites/_i18n/i18n'
import { URGENCY_CLASS, useDueCountdown } from './countdown'

export { dueCountdown, useDueCountdown, URGENCY_CLASS, type DueCountdown, type DueUrgency } from './countdown'

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface TaskRowTask {
  id: string
  title: string
  done?: boolean
  priority?: TaskPriority
  /** Already formatted: "Dec 12", "Tomorrow". */
  due?: string
  overdue?: boolean
  /** The exact deadline (Date or ISO string), for the live countdown (`countdown` prop). */
  dueAt?: Date | string
  assignee?: { name: string; initials: string }
  tags?: string[]
  /** Shown under the title with its colour dot. */
  project?: { name: string; color?: string }
  subtasks?: { done: number; total: number }
  /** Minutes; shown, and used as the event length when the row is dropped on a TimeGrid. */
  duration?: number
  /** The task's own colour (any CSS colour): a slim bar at the start edge of the row. */
  color?: string
}

/** Keys held while a row was ticked for bulk selection: Shift picks a range, Ctrl / ⌘ adds one. */
export interface TaskPickModifiers {
  shiftKey: boolean
  metaKey: boolean
}

export interface TaskRowProps extends DomProps, Pick<HTMLAttributes<HTMLElement>, 'onDragStart' | 'onDragOver' | 'onDragLeave' | 'onDrop' | 'onDragEnd'> {
  task: TaskRowTask
  /** Shows the checkbox. */
  onToggle?: (id: string, done: boolean) => void
  /** Makes the title a button that opens the task (a detail panel, a drawer). */
  onOpen?: (id: string) => void
  /** The task open in the detail panel. */
  selected?: boolean
  /** Lets the row be dragged onto TimeGrid or EventCalendar (`onDropItem`). */
  draggable?: boolean
  /** Controls at the end (a menu). */
  actions?: ReactNode
  /**
   * After a task is checked off or deleted, show a toast with Undo for 6 s (Todoist, Gmail). Needs HeroUI's
   * `<Toast.Provider />` in the app; undoing a delete needs `onRestore`.
   */
  undoable?: boolean
  /** Turns on bulk selection: a "Select" checkbox at the end of the row, shown on hover and focus. */
  onBulkSelect?: (id: string, selected: boolean, mods: TaskPickModifiers) => void
  /** Picked for a bulk action. */
  bulkSelected?: boolean
  /**
   * Some rows are picked: the start checkbox selects instead of completing, and a click on the row picks it instead of
   * opening it (Gmail, Todoist).
   */
  bulkMode?: boolean
  /** Shows a Delete button at the end. */
  onDelete?: (id: string) => void
  /** Puts a deleted task back: the Undo of the delete toast, and the Restore button of a `deleted` row. */
  onRestore?: (id: string) => void
  /** The row is in a trash list: a Restore button replaces the checkbox. */
  deleted?: boolean
  /**
   * Lets the row be dragged onto another row to become its subtask (one level, as Todoist); the app moves it. `parentId`
   * null takes it out of its parent. Top-level rows (`depth` 0) accept drops.
   */
  onMakeSubtask?: (id: string, parentId: string | null) => void
  /** 1 for a subtask: indented, and not a drop target. */
  depth?: 0 | 1
  /** Shows a live countdown to `task.dueAt` ("2 h 15 min left"), coloured by how close it is. */
  countdown?: boolean
  /** `li` inside a list (default), `div` on its own. */
  as?: 'li' | 'div'
  /** Makes the row itself focusable (TaskList's keyboard shortcuts use a roving tab stop). */
  tabIndex?: number
  onFocus?: (e: FocusEvent<HTMLElement>) => void
  className?: string
  /** Mindoist: replaces the start control (an app checkbox, a bulk-select box, a restore button). */
  leading?: ReactNode
  /** Mindoist: a line under the title (app chips), in place of the built-in project / subtask / duration meta. */
  details?: ReactNode
  /** Mindoist: attributes on the title text, such as `data-testid`. */
  titleProps?: Record<`data-${string}`, string>
  /** Mindoist: the row is draggable and the app's `onDragStart` writes the drag data (kit type included). */
  nativeDraggable?: boolean
  /** Mindoist: the bottom hairline (default on). Off when the list draws its own separators. */
  divided?: boolean
  /** Mindoist: makes the row inert while it is being saved. */
  inert?: boolean
  /** Mindoist: `null` names the open button by the title alone ("Pay rent"), not "Open Pay rent". */
  openLabel?: string | null
}

const TONE = { low: 'default', medium: 'accent', high: 'warning', urgent: 'danger' } as const

/** MIME type of a TaskRow being dragged onto another row (the kit item type is set too, for the calendars). */
export const TASK_ROW_DRAG_TYPE = 'application/x-kit-task-row'

/** A toast with an Undo button for 6 s. Needs HeroUI's `<Toast.Provider />`. */
export function undoToast(message: string, undoLabel: string, onUndo: () => void) {
  const key = toast(message, {
    timeout: 6000,
    actionProps: {
      children: undoLabel,
      onPress: () => {
        onUndo()
        toast.close(key)
      },
    },
  })
  return key
}

const INNER = 'button, a, input, label, [role="checkbox"], [role="menu"], [role="dialog"]'

/**
 * One task in a list (Todoist / Things / Linear row): check it off, open it, pick it for a bulk action, delete and restore
 * it, drag it onto a calendar or onto another task to nest it, and watch a live countdown to its deadline. Title and
 * project on the first lines; priority, due date (overdue said in words), tags and assignee at the end.
 */
export function TaskRow({
  task: t,
  onToggle: onToggleIn,
  onOpen,
  selected,
  draggable: canDrag,
  actions,
  undoable,
  onBulkSelect,
  bulkSelected,
  bulkMode,
  onDelete,
  onRestore,
  deleted,
  onMakeSubtask,
  depth = 0,
  countdown,
  as: Tag = 'li',
  className,
  leading,
  details,
  titleProps,
  nativeDraggable,
  divided = true,
  inert,
  openLabel,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  ...rest
}: TaskRowProps) {
  const { t: say, number } = useKitI18n()
  const [over, setOver] = useState(false)
  const clock = useDueCountdown(countdown ? t.dueAt : null, t.done || deleted)
  const titleCls = t.done || deleted ? 'text-muted line-through' : undefined
  const onToggle =
    onToggleIn &&
    ((id: string, done: boolean) => {
      onToggleIn(id, done)
      if (done && undoable) undoToast(say('task.completed', { title: t.title }), say('task.undo'), () => onToggleIn(id, false))
    })
  const remove =
    onDelete &&
    (() => {
      onDelete(t.id)
      if (undoable && onRestore) undoToast(say('task.deleted', { title: t.title }), say('task.undo'), () => onRestore(t.id))
    })
  const pick = (v: boolean, e?: { shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean }) =>
    onBulkSelect?.(t.id, v, { shiftKey: Boolean(e?.shiftKey), metaKey: Boolean(e?.metaKey || e?.ctrlKey) })
  const picking = Boolean(onBulkSelect && bulkMode)
  const nests = Boolean(onMakeSubtask) && !deleted
  const draggable = (canDrag || nests) && !deleted
  const accepts = nests && depth === 0

  const meta = [
    t.project && (
      <span key="p" className="flex items-center gap-1">
        <span className="size-2 rounded-full" style={{ background: t.project.color ?? 'var(--accent)' }} aria-hidden />
        {t.project.name}
      </span>
    ),
    t.subtasks && t.subtasks.total > 0 && (
      <span key="s" className="flex items-center gap-1 tabular-nums" aria-label={say('task.subtasks', { done: t.subtasks.done, total: t.subtasks.total })}>
        <ListCheck className="size-3" aria-hidden />
        {t.subtasks.done}/{t.subtasks.total}
      </span>
    ),
    t.duration && (
      <span key="d" className="tabular-nums">
        {say('task.minutes', { count: number(t.duration) })}
      </span>
    ),
  ].filter(Boolean)

  const tick = (label: string, isSelected: boolean, onChange: (v: boolean) => void) => (
    <Checkbox isSelected={isSelected} onChange={onChange} aria-label={label} className="-m-1 mt-px">
      {/* Padding brings the target to 24 × 24 px (WCAG 2.5.8) without moving the box. */}
      <Checkbox.Content className="p-1">
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
      </Checkbox.Content>
    </Checkbox>
  )

  // The start slot holds one control: Restore in the trash, Select while picking, else Complete.
  let start: ReactNode = null
  if (deleted) {
    start = onRestore && (
      <Button isIconOnly size="sm" variant="ghost" className="-m-1.5 size-7 min-w-7" aria-label={say('task.restore', { title: t.title })} onPress={() => onRestore(t.id)}>
        <ArrowRotateLeft />
      </Button>
    )
  } else if (picking) {
    start = (
      <span
        className="contents"
        onClickCapture={(e) => {
          // Shift / Ctrl on the checkbox click picks a range / adds one; React Aria's onChange drops the modifiers.
          if (e.shiftKey || e.metaKey || e.ctrlKey) {
            e.preventDefault()
            e.stopPropagation()
            pick(!bulkSelected, e)
          }
        }}
      >
        {tick(say('task.select', { title: t.title }), Boolean(bulkSelected), (v) => pick(v))}
      </span>
    )
  } else if (onToggle) {
    start = tick(t.title, Boolean(t.done), (v) => onToggle(t.id, v))
  }
  if (leading !== undefined) start = leading
  const plainChecklist = leading === undefined && onToggle && !onOpen && !onBulkSelect && !deleted && !picking

  return (
    <Tag
      {...rest}
      data-task-id={t.id}
      inert={inert || undefined}
      draggable={draggable ? true : nativeDraggable}
      onDragStart={
        draggable || onDragStart
          ? (e: DragEvent<HTMLElement>) => {
              if (draggable) {
                setKitDrag(e, { id: t.id, kind: 'task', title: t.title, duration: t.duration })
                if (nests) e.dataTransfer.setData(TASK_ROW_DRAG_TYPE, t.id)
              }
              onDragStart?.(e)
            }
          : undefined
      }
      onDragOver={
        accepts || onDragOver
          ? (e: DragEvent<HTMLElement>) => {
              if (accepts && Array.from(e.dataTransfer.types).includes(TASK_ROW_DRAG_TYPE)) {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                if (!over) setOver(true)
              }
              onDragOver?.(e)
            }
          : undefined
      }
      onDragLeave={
        accepts || onDragLeave
          ? (e: DragEvent<HTMLElement>) => {
              if (accepts && !e.currentTarget.contains(e.relatedTarget as Node)) setOver(false)
              onDragLeave?.(e)
            }
          : undefined
      }
      onDrop={
        accepts || onDrop
          ? (e: DragEvent<HTMLElement>) => {
              if (accepts) {
                setOver(false)
                const id = e.dataTransfer.getData(TASK_ROW_DRAG_TYPE)
                if (id) {
                  e.preventDefault()
                  e.stopPropagation()
                  if (id !== t.id) onMakeSubtask?.(id, t.id)
                  return
                }
              }
              onDrop?.(e)
            }
          : undefined
      }
      aria-current={selected || undefined}
      onClick={
        picking || onOpen
          ? (e: MouseEvent) => {
              // The checkbox, buttons, links and menus keep their own click; the rest of the row opens (or, while picking, picks) the task.
              if ((e.target as HTMLElement).closest(INNER)) return
              if (picking) pick(!bulkSelected, e)
              else onOpen?.(t.id)
            }
          : undefined
      }
      title={draggable ? say(nests ? 'task.dragNestHint' : 'task.dragHint') : undefined}
      style={t.color ? { ...rest.style, boxShadow: `inset 3px 0 0 ${t.color}` } : rest.style}
      className={[
        // Mindoist: vertical padding follows --task-row-py (row density), 0.625rem by default; `divided` toggles the hairline.
        'group flex flex-wrap items-start gap-x-3 gap-y-1 px-2 py-[var(--task-row-py,0.625rem)] focus-visible:outline-2 focus-visible:outline-focus',
        divided ? 'border-b border-separator last:border-b-0' : '',
        depth === 1 ? 'ps-9' : '',
        selected || bulkSelected ? 'rounded-lg bg-accent-soft' : '',
        over ? 'rounded-lg ring-2 ring-accent ring-inset' : '',
        draggable ? 'cursor-grab' : onOpen || picking ? 'cursor-pointer' : '',
        (onOpen || picking) && !selected && !bulkSelected ? 'rounded-lg hover:bg-default/40' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex min-w-0 flex-1 basis-52 items-start gap-3">
        {plainChecklist ? (
          <Checkbox isSelected={Boolean(t.done)} onChange={(v) => onToggle(t.id, v)} className="mt-0.5 min-w-0">
            <Checkbox.Content>
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Label className={titleCls}>{t.title}</Label>
            </Checkbox.Content>
          </Checkbox>
        ) : (
          <>
            {start}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              {onOpen && !picking ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={() => onOpen(t.id)}
                  aria-label={openLabel === null ? undefined : (openLabel ?? say('task.open', { title: t.title }))}
                  className={`h-auto min-h-0 justify-start rounded p-0 text-start text-sm font-normal whitespace-normal hover:bg-transparent hover:underline ${titleCls ?? ''}`}
                >
                  <span {...titleProps} className={`min-w-0 ${titleCls ?? ''}`}>{t.title}</span>
                </Button>
              ) : (
                <span {...titleProps} className={`text-sm ${titleCls ?? ''}`}>{t.title}</span>
              )}
              {details}
            </div>
          </>
        )}
      </div>
      <div className="ms-auto flex shrink-0 flex-wrap items-center justify-end gap-1.5">
        {meta.length > 0 && <span className="flex items-center gap-2 text-xs text-muted">{meta}</span>}
        {t.tags?.map((g) => (
          <Chip key={g} size="sm" variant="secondary" className="hidden sm:inline-flex">
            {g}
          </Chip>
        ))}
        {t.priority && !t.done && !deleted && (
          <Chip size="sm" variant="soft" color={TONE[t.priority]}>
            {t.priority}
          </Chip>
        )}
        {t.due && !clock && <span className={`text-xs tabular-nums ${t.overdue && !t.done ? 'font-medium text-danger' : 'text-muted'}`}>{t.overdue && !t.done ? say('task.overdue', { due: t.due }) : t.due}</span>}
        {clock && (
          <time dateTime={clock.at.toISOString()} data-urgency={clock.urgency} className={`text-xs font-medium tabular-nums ${URGENCY_CLASS[clock.urgency]}`}>
            {t.due ? `${t.due} · ${clock.label}` : clock.label}
          </time>
        )}
        {t.assignee && (
          <Avatar size="sm" className="size-6" aria-label={say('task.assigned', { name: t.assignee.name })}>
            <Avatar.Fallback className="text-[10px]">{t.assignee.initials}</Avatar.Fallback>
          </Avatar>
        )}
        {remove && !deleted && (
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            className="size-7 min-w-7 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
            aria-label={say('task.delete', { title: t.title })}
            onPress={remove}
          >
            <TrashBin />
          </Button>
        )}
        {actions}
        {onBulkSelect && !picking && !deleted && (
          <span className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
            {tick(say('task.select', { title: t.title }), Boolean(bulkSelected), (v) => pick(v))}
          </span>
        )}
      </div>
    </Tag>
  )
}
