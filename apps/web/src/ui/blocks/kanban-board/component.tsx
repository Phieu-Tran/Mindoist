'use client'

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Button, Card, Dropdown, Label } from '@heroui/react'
import { EllipsisVertical, Grip, Plus } from '@gravity-ui/icons'
import { mergeRefs, type DomProps } from '../../composites/_dom/dom'
import { useKitI18n } from '../../composites/_i18n/i18n'

export interface KanbanColumn {
  id: string
  title: string
  /** Work-in-progress limit; the count turns to a warning above it. */
  limit?: number
}

export interface KanbanBoardProps<T> extends DomProps {
  columns: KanbanColumn[]
  items: T[]
  getId: (item: T) => string
  getColumn: (item: T) => string
  /** Card title; also names the card and its menu. */
  getTitle: (item: T) => string
  /** Everything under the title: id, tags, due date, assignee. */
  renderCard?: (item: T) => ReactNode
  /**
   * Drop, or the card menu (the keyboard path: Move up / Move down / Move to). `index` is the place among the target
   * column's other cards; it is missing for "Move to", which puts the card last. `moveCard()` applies it to a list.
   */
  onMove: (id: string, column: string, index?: number) => void
  /** Shows a + button in each column header. */
  onAdd?: (column: string) => void
  /** Minimum column width; the board scrolls sideways below it. */
  columnWidth?: string
  className?: string
}

/** Move `id` to `column` at `index` (among that column's other cards), keeping everything else in order. */
export function moveCard<T>(items: T[], getId: (i: T) => string, getColumn: (i: T) => string, setColumn: (i: T, column: string) => T, id: string, column: string, index?: number) {
  const card = items.find((i) => getId(i) === id)
  if (!card) return items
  const moved = setColumn(card, column)
  const others = items.filter((i) => getId(i) !== id)
  const inColumn = others.filter((i) => getColumn(i) === column)
  const at = index === undefined || index >= inColumn.length ? null : inColumn[index]
  const pos = at ? others.indexOf(at) : others.length
  return [...others.slice(0, pos), moved, ...others.slice(pos)]
}

interface Drag {
  id: string
  pointerId: number
  /** Where the pointer grabbed the card, relative to its corner. */
  dx: number
  dy: number
  x: number
  y: number
  width: number
  column: string | null
  index: number
}

/**
 * Columns of cards moved by dragging (mouse anywhere on a card, touch and pen by its grip; pointer events, so it works
 * on phones too), reordered inside a column, or moved from the keyboard with the card menu (Trello-style board).
 */
export function KanbanBoard<T>({ columns, items, getId, getColumn, getTitle, renderCard, onMove, onAdd, columnWidth = '16rem', className, ...rest }: KanbanBoardProps<T>) {
  const { t } = useKitI18n()
  const [drag, setDrag] = useState<Drag | null>(null)
  const board = useRef<HTMLDivElement>(null)

  /** Column and index under the pointer: the index counts the column's cards above it, the dragged card left out. */
  const target = (x: number, y: number, id: string): { column: string | null; index: number } => {
    const col = board.current?.querySelectorAll<HTMLElement>('[data-kanban-column]') ?? []
    for (const el of col) {
      const r = el.getBoundingClientRect()
      if (x < r.left || x > r.right) continue
      const cards = [...el.querySelectorAll<HTMLElement>('[data-kanban-card]')].filter((c) => c.dataset.kanbanCard !== id)
      const index = cards.filter((c) => {
        const b = c.getBoundingClientRect()
        return b.top + b.height / 2 < y
      }).length
      return { column: el.dataset.kanbanColumn!, index }
    }
    return { column: null, index: 0 }
  }

  const start = (e: PointerEvent<HTMLElement>, id: string, card: HTMLElement) => {
    if (e.button !== 0) return
    e.preventDefault()
    const r = card.getBoundingClientRect()
    setDrag({ id, pointerId: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, width: r.width, ...target(e.clientX, e.clientY, id) })
  }

  // While dragging, follow the pointer anywhere on the page (the card under it leaves its column, so the board cannot
  // rely on pointer capture), drop on release, cancel on Escape or a cancelled pointer.
  const dragId = drag?.id
  const dragPointer = drag?.pointerId
  const latest = useRef(drag)
  useLayoutEffect(() => {
    latest.current = drag
  })
  useEffect(() => {
    if (dragId === undefined) return
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== dragPointer) return
      setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY, ...target(e.clientX, e.clientY, d.id) } : d))
    }
    const up = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== dragPointer) return
      const d = latest.current
      if (d?.column) onMove(d.id, d.column, d.index)
      setDrag(null)
    }
    const cancel = () => setDrag(null)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setDrag(null)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', esc)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragId, dragPointer])

  return (
    <div
      {...rest}
      ref={mergeRefs(board, rest.ref)}
      className={['grid w-full grid-flow-col gap-4 overflow-x-auto pb-2', drag ? 'select-none' : '', className].filter(Boolean).join(' ')}
      style={{ ...rest.style, gridAutoColumns: `minmax(${columnWidth}, 1fr)` }}
    >
      {columns.map((c) => {
        const cards = items.filter((i) => getColumn(i) === c.id)
        const full = c.limit !== undefined && cards.length > c.limit
        const placeholderAt = drag?.column === c.id ? drag.index : -1
        return (
          <section
            key={c.id}
            aria-label={c.title}
            data-kanban-column={c.id}
            className={`flex min-h-96 flex-col gap-3 rounded-2xl p-3 transition-colors ${drag?.column === c.id ? 'bg-accent-soft' : 'bg-surface'}`}
          >
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                {c.title}{' '}
                <span className={full ? 'text-warning' : 'text-default'}>
                  {cards.length}
                  {c.limit !== undefined && ` / ${c.limit}`}
                  {full && <span className="sr-only"> {t('kanban.overLimit')}</span>}
                </span>
              </h2>
              {onAdd && (
                <Button isIconOnly size="sm" variant="ghost" aria-label={t('kanban.add', { column: c.title })} onPress={() => onAdd(c.id)}>
                  <Plus />
                </Button>
              )}
            </header>
            {cards
              .filter((item) => getId(item) !== drag?.id || drag.column === null)
              .flatMap((item, i, shown) => {
                const id = getId(item)
                const title = getTitle(item)
                const pos = cards.indexOf(item)
                const node = (
                  <Card
                    key={id}
                    variant="secondary"
                    data-kanban-card={id}
                    aria-label={title}
                    className="cursor-grab active:cursor-grabbing"
                    onPointerDown={(e: PointerEvent<HTMLElement>) => {
                      // Mice drag the whole card; touch and pen use the grip, so a swipe over cards still scrolls.
                      if (e.pointerType !== 'mouse' || (e.target as HTMLElement).closest('button, a, input, [role="menu"]')) return
                      start(e, id, e.currentTarget)
                    }}
                  >
                    <Card.Content className="flex flex-col gap-2 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="flex min-w-0 items-start gap-1.5">
                          <span
                            aria-hidden
                            className="-ms-1 mt-0.5 flex size-5 shrink-0 cursor-grab touch-none items-center justify-center rounded text-default hover:bg-default"
                            onPointerDown={(e) => {
                              if (e.pointerType === 'mouse') return
                              e.stopPropagation()
                              start(e, id, e.currentTarget.closest<HTMLElement>('[data-kanban-card]')!)
                            }}
                          >
                            <Grip className="size-3.5" />
                          </span>
                          <span className="text-sm font-medium">{title}</span>
                        </span>
                        <Dropdown>
                          <Button isIconOnly size="sm" variant="ghost" aria-label={t('kanban.moveCard', { title })} className="-me-1 -mt-1 shrink-0">
                            <EllipsisVertical />
                          </Button>
                          <Dropdown.Popover>
                            <Dropdown.Menu
                              aria-label={t('kanban.moveMenu')}
                              onAction={(k) => {
                                const key = String(k)
                                if (key === '__up') onMove(id, c.id, pos - 1)
                                else if (key === '__down') onMove(id, c.id, pos + 1)
                                else onMove(id, key)
                              }}
                              disabledKeys={[c.id, ...(pos === 0 ? ['__up'] : []), ...(pos === cards.length - 1 ? ['__down'] : [])]}
                            >
                              {[
                                <Dropdown.Item key="__up" id="__up" textValue={t('kanban.moveUp')}>
                                  <Label>{t('kanban.moveUp')}</Label>
                                </Dropdown.Item>,
                                <Dropdown.Item key="__down" id="__down" textValue={t('kanban.moveDown')}>
                                  <Label>{t('kanban.moveDown')}</Label>
                                </Dropdown.Item>,
                                ...columns.map((to) => (
                                  <Dropdown.Item key={to.id} id={to.id} textValue={to.title}>
                                    <Label>{t('kanban.moveTo', { column: to.title })}</Label>
                                  </Dropdown.Item>
                                )),
                              ]}
                            </Dropdown.Menu>
                          </Dropdown.Popover>
                        </Dropdown>
                      </div>
                      {renderCard?.(item)}
                    </Card.Content>
                  </Card>
                )
                const line = <div key={`drop-${c.id}`} className="h-1 shrink-0 rounded-full bg-accent" aria-hidden />
                // The insertion line sits where the card would land.
                if (i === placeholderAt) return [line, node]
                if (i === shown.length - 1 && placeholderAt >= shown.length) return [node, line]
                return [node]
              })}
            {placeholderAt === 0 && cards.filter((item) => getId(item) !== drag?.id).length === 0 && <div className="h-1 shrink-0 rounded-full bg-accent" aria-hidden />}
          </section>
        )
      })}
      {drag && (
        // The card follows the pointer; pointer-events off so the board underneath still answers hit tests.
        <div className="pointer-events-none fixed z-50 rotate-1 opacity-90" style={{ left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.width }} aria-hidden>
          <Card variant="secondary" className="shadow-overlay">
            <Card.Content className="p-3 text-sm font-medium">{getTitle(items.find((i) => getId(i) === drag.id)!)}</Card.Content>
          </Card>
        </div>
      )}
    </div>
  )
}
