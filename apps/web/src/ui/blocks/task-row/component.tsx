'use client'

import type { MouseEvent, ReactNode } from 'react'
import { Avatar, Button, Checkbox, Chip, Label, toast } from '@heroui/react'
import { ListCheck } from '@gravity-ui/icons'
import type { DomProps } from '../../composites/_dom/dom'
import { setKitDrag } from '../../composites/_dom/drag'
import { useKitI18n } from '../../composites/_i18n/i18n'

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface TaskRowTask {
  id: string
  title: string
  done?: boolean
  priority?: TaskPriority
  /** Already formatted: "Dec 12", "Tomorrow". */
  due?: string
  overdue?: boolean
  assignee?: { name: string; initials: string }
  tags?: string[]
  /** Shown under the title with its colour dot. */
  project?: { name: string; color?: string }
  subtasks?: { done: number; total: number }
  /** Minutes; shown, and used as the event length when the row is dropped on a TimeGrid. */
  duration?: number
}

export interface TaskRowProps extends DomProps {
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
   * After a task is checked off, show a toast with Undo for 6 s (Todoist, Gmail). Needs HeroUI's `<Toast.Provider />`
   * in the app.
   */
  undoable?: boolean
  /** `li` inside a list (default), `div` on its own. */
  as?: 'li' | 'div'
  className?: string
}

const TONE = { low: 'default', medium: 'accent', high: 'warning', urgent: 'danger' } as const

/**
 * One task in a list (Todoist / Things / Linear row): check it off, open it, drag it onto a calendar. Title and project
 * on the first lines; priority, due date (overdue said in words), tags and assignee at the end.
 */
export function TaskRow({ task: t, onToggle: onToggleIn, onOpen, selected, draggable, actions, undoable, as: Tag = 'li', className, ...rest }: TaskRowProps) {
  const { t: say, number } = useKitI18n()
  const titleCls = t.done ? 'text-muted line-through' : undefined
  const onToggle =
    onToggleIn &&
    ((id: string, done: boolean) => {
      onToggleIn(id, done)
      if (!done || !undoable) return
      const key = toast(say('task.completed', { title: t.title }), {
        timeout: 6000,
        actionProps: {
          children: say('task.undo'),
          onPress: () => {
            onToggleIn(id, false)
            toast.close(key)
          },
        },
      })
    })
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

  return (
    <Tag
      {...rest}
      draggable={draggable || undefined}
      onDragStart={draggable ? (e) => setKitDrag(e, { id: t.id, kind: 'task', title: t.title, duration: t.duration }) : undefined}
      aria-current={selected || undefined}
      onClick={
        onOpen
          ? (e: MouseEvent) => {
              // The checkbox, buttons, links and menus keep their own click; the rest of the row opens the task.
              if (!(e.target as HTMLElement).closest('button, a, input, label, [role="checkbox"], [role="menu"], [role="dialog"]')) onOpen(t.id)
            }
          : undefined
      }
      title={draggable ? say('task.dragHint') : undefined}
      className={['flex flex-wrap items-start gap-x-3 gap-y-1 border-b border-separator px-2 py-2.5 last:border-b-0', selected ? 'rounded-lg bg-accent-soft' : '', draggable ? 'cursor-grab' : onOpen ? 'cursor-pointer' : '',
        onOpen && !selected ? 'rounded-lg hover:bg-default/40' : '', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex min-w-0 flex-1 basis-52 items-start gap-3">
        {onToggle && !onOpen ? (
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
            {onToggle && (
              <Checkbox isSelected={Boolean(t.done)} onChange={(v) => onToggle(t.id, v)} aria-label={t.title} className="-m-1 mt-px">
                {/* Padding brings the target to 24 × 24 px (WCAG 2.5.8) without moving the box. */}
                <Checkbox.Content className="p-1">
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                </Checkbox.Content>
              </Checkbox>
            )}
            <div className="flex min-w-0 flex-col gap-0.5">
              {onOpen ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={() => onOpen(t.id)}
                  aria-label={say('task.open', { title: t.title })}
                  className={`h-auto min-h-0 justify-start rounded p-0 text-start text-sm font-normal whitespace-normal hover:bg-transparent hover:underline ${titleCls ?? ''}`}
                >
                  {t.title}
                </Button>
              ) : (
                <span className={`text-sm ${titleCls ?? ''}`}>{t.title}</span>
              )}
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
        {t.priority && !t.done && (
          <Chip size="sm" variant="soft" color={TONE[t.priority]}>
            {t.priority}
          </Chip>
        )}
        {t.due && <span className={`text-xs tabular-nums ${t.overdue && !t.done ? 'font-medium text-danger' : 'text-muted'}`}>{t.overdue && !t.done ? say('task.overdue', { due: t.due }) : t.due}</span>}
        {t.assignee && (
          <Avatar size="sm" className="size-6" aria-label={say('task.assigned', { name: t.assignee.name })}>
            <Avatar.Fallback className="text-[10px]">{t.assignee.initials}</Avatar.Fallback>
          </Avatar>
        )}
        {actions}
      </div>
    </Tag>
  )
}
