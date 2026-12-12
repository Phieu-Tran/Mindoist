'use client'

import { useState, type ReactNode } from 'react'
import { Button, Card, SearchField } from '@heroui/react'
import { Calendar, GripHorizontal, Xmark } from '@gravity-ui/icons'
import type { DomProps } from '../../composites/_dom/dom'
import { setKitDrag } from '../../composites/_dom/drag'
import { useKitI18n } from '../../composites/_i18n/i18n'

export interface PlannerItem {
  id: string
  title: string
  /** Heading it is listed under: "Overdue", "Due this week", "No date". */
  group?: string
  /** Minutes; the event length when dropped on a TimeGrid. */
  duration?: number
  /** Bar colour (project), any CSS colour. */
  color?: string
  /** Second line, already formatted: "Due Dec 12 · 30 min". */
  meta?: string
  /** Shows the meta line in the danger colour. */
  overdue?: boolean
}

export interface PlannerPanelProps extends DomProps {
  items: PlannerItem[]
  /** The Schedule button on each item (and the only way on touch screens and from the keyboard): the app picks the slot. */
  onSchedule?: (id: string) => void
  /** Makes titles open the task. */
  onOpen?: (id: string) => void
  /** Shows a close button in the header. */
  onClose?: () => void
  title?: ReactNode
  /** Line under the title; the default explains drag and Schedule. */
  description?: ReactNode
  /** Default: when there are more than 6 items. */
  searchable?: boolean
  emptyText?: ReactNode
  className?: string
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase()

/**
 * A side panel of things still to plan (Sunsama / Akiflow / Todoist "Plan" sidebar): tasks without a time, grouped,
 * dragged onto a TimeGrid or EventCalendar next to it, or placed with a Schedule button.
 */
export function PlannerPanel({ items, onSchedule, onOpen, onClose, title, description, searchable, emptyText, className, ...rest }: PlannerPanelProps) {
  const { t } = useKitI18n()
  const [query, setQuery] = useState('')
  const q = fold(query.trim())
  const shown = q ? items.filter((i) => fold(i.title).includes(q)) : items
  const groups: { name?: string; items: PlannerItem[] }[] = []
  for (const i of shown) {
    const g = groups.find((x) => x.name === i.group)
    if (g) g.items.push(i)
    else groups.push({ name: i.group, items: [i] })
  }
  const heading = title ?? t('planner.title')
  return (
    <Card {...rest} role="complementary" aria-label={typeof heading === 'string' ? heading : t('planner.title')} className={['flex flex-col gap-3 p-4', className].filter(Boolean).join(' ')}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            {heading}
            <span className="text-xs font-normal text-muted tabular-nums">{items.length}</span>
          </h2>
          <p className="text-xs text-muted">{description ?? t('planner.hint')}</p>
        </div>
        {onClose && (
          <Button isIconOnly size="sm" variant="ghost" aria-label={t('planner.close')} onPress={onClose}>
            <Xmark />
          </Button>
        )}
      </div>
      {(searchable ?? items.length > 6) && (
        <SearchField aria-label={t('planner.search')} value={query} onChange={setQuery}>
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder={t('planner.search')} />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      )}
      {items.length === 0 && <p className="py-4 text-center text-sm text-muted">{emptyText ?? t('planner.empty')}</p>}
      {items.length > 0 && shown.length === 0 && <p className="py-4 text-center text-sm text-muted">{t('planner.noMatch', { query })}</p>}
      {groups.map((g, gi) => (
        <div key={(g.name ?? '') + gi} className="flex flex-col gap-1.5">
          {g.name && (
            <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
              {g.name}
              <span className="tabular-nums">{g.items.length}</span>
            </h3>
          )}
          <ul aria-label={g.name} className="flex flex-col gap-1.5">
            {g.items.map((i) => (
              <li
                key={i.id}
                draggable
                onDragStart={(e) => setKitDrag(e, { id: i.id, kind: 'task', title: i.title, duration: i.duration })}
                title={t('task.dragHint')}
                className="group flex cursor-grab items-center gap-2 rounded-lg border border-separator bg-surface-secondary/60 py-1.5 ps-1.5 pe-1 active:cursor-grabbing"
              >
                <GripHorizontal className="size-3.5 shrink-0 text-muted" aria-hidden />
                <span className="h-7 w-1 shrink-0 rounded-full" style={{ background: i.color ?? 'var(--accent)' }} aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col">
                  {onOpen ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={() => onOpen(i.id)}
                      aria-label={t('task.open', { title: i.title })}
                      className="h-auto min-h-0 justify-start rounded p-0 text-start text-sm font-medium whitespace-normal hover:bg-transparent hover:underline"
                    >
                      {i.title}
                    </Button>
                  ) : (
                    <span className="truncate text-sm font-medium">{i.title}</span>
                  )}
                  {i.meta && <span className={`truncate text-xs tabular-nums ${i.overdue ? 'font-medium text-danger' : 'text-muted'}`}>{i.meta}</span>}
                </span>
                {onSchedule && (
                  <Button isIconOnly size="sm" variant="ghost" aria-label={t('planner.schedule', { title: i.title })} onPress={() => onSchedule(i.id)} className="shrink-0">
                    <Calendar />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Card>
  )
}
