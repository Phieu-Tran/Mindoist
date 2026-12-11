'use client'

import { useMemo, useState, type ReactNode } from 'react'
import type { Selection, SortDescriptor } from '@heroui/react'
import { Checkbox, Pagination, Spinner, Table } from '@heroui/react'
import type { DomProps } from '../../composites/_dom/dom'
import { useKitI18n } from '../../composites/_i18n/i18n'

export interface DataTableColumn<T> {
  id: string
  header: string
  cell: (row: T) => ReactNode
  /** Value to sort by; columns without it are not sortable. */
  sortValue?: (row: T) => string | number
  /** The column that names the row for screen readers (default: the first). */
  isRowHeader?: boolean
  align?: 'start' | 'end'
  /** Keep the header for screen readers only (an actions column). */
  hideHeader?: boolean
  className?: string
}

export interface DataTableProps<T> extends DomProps {
  'aria-label': string
  columns: DataTableColumn<T>[]
  rows: T[]
  getRowId: (row: T) => string
  /** Names the row's checkbox ("Select Mai Tran"); default: the id. */
  getRowLabel?: (row: T) => string
  defaultSort?: SortDescriptor
  /** Controlled sort, e.g. to send it to an API. */
  sortDescriptor?: SortDescriptor
  onSortChange?: (sort: SortDescriptor) => void
  /**
   * Server-side data: `rows` is the current page, already sorted and filtered by the server. The table does not sort or
   * slice; it shows `totalRows` in the summary and pages, and asks for the next page through `onPageChange`.
   */
  manual?: boolean
  /** All rows on the server (with `manual`); default rows.length. */
  totalRows?: number
  /** A request is running: the rows dim, the table is aria-busy, and an empty table shows a spinner. */
  loading?: boolean
  /** Checkbox column with select-all; selection is kept across pages. */
  selectable?: boolean
  /** Shown above the table while rows are selected: buttons that act on the ids. */
  bulkActions?: (ids: string[], clear: () => void) => ReactNode
  /** Rows per page; 0 shows all. */
  pageSize?: number
  /** Controlled page (1-based); reset it to 1 when filters change. */
  page?: number
  onPageChange?: (page: number) => void
  /** Filters above the table (e.g. a FilterBar). */
  toolbar?: ReactNode
  /** Row click / Enter: open a drawer or a page. */
  onRowAction?: (row: T) => void
  emptyState?: ReactNode
  /** Line before the pagination; default "Showing 1–10 of 42". */
  summary?: (info: { from: number; to: number; total: number }) => ReactNode
  /** Below this width the table scrolls sideways. */
  minWidth?: number
  variant?: 'primary' | 'secondary'
}

function SelectionBox({ label }: { label: string }) {
  return (
    <Checkbox aria-label={label} slot="selection">
      <Checkbox.Content>
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
      </Checkbox.Content>
    </Checkbox>
  )
}

/** Page numbers with gaps: 1 … 4 5 6 … 12. */
export function pageList(current: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const mid = [current - 1, current, current + 1].filter((p) => p > 1 && p < total)
  const out: (number | 'gap')[] = [1]
  if (mid[0] > 2) out.push('gap')
  out.push(...mid)
  if (mid[mid.length - 1] < total - 1) out.push('gap')
  out.push(total)
  return out
}

/** A table for records: sortable columns, selection with bulk actions, row actions, pagination and an empty state (Tailwind Plus tables, TanStack-style data table). */
export function DataTable<T>({
  'aria-label': ariaLabel,
  columns,
  rows,
  getRowId,
  getRowLabel,
  defaultSort,
  sortDescriptor,
  onSortChange,
  manual = false,
  totalRows,
  loading = false,
  selectable,
  bulkActions,
  pageSize = 10,
  page: pageProp,
  onPageChange,
  toolbar,
  onRowAction,
  emptyState,
  summary,
  minWidth = 640,
  variant = 'secondary',
  ...rest
}: DataTableProps<T>) {
  const { t, number } = useKitI18n()
  const [sortState, setSortState] = useState<SortDescriptor | undefined>(defaultSort)
  const [selected, setSelected] = useState<Selection>(new Set())
  const [pageState, setPageState] = useState(1)
  const page = pageProp ?? pageState
  const setPage = (p: number) => (onPageChange ? onPageChange(p) : setPageState(p))
  const sort = sortDescriptor ?? sortState
  const setSort = (d: SortDescriptor) => {
    if (sortDescriptor === undefined) setSortState(d)
    onSortChange?.(d)
    // A new order starts from the first page; on the server the old page means nothing any more.
    if (manual && current !== 1) setPage(1)
  }

  const sorted = useMemo(() => {
    if (manual) return rows
    const col = columns.find((c) => c.id === sort?.column)
    if (!col?.sortValue) return rows
    const v = col.sortValue
    return [...rows].sort((a, b) => {
      const av = v(a)
      const bv = v(b)
      const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv))
      return sort?.direction === 'descending' ? -cmp : cmp
    })
  }, [rows, columns, sort, manual])

  const total = manual ? (totalRows ?? rows.length) : sorted.length
  const pages = pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1
  const current = Math.min(Math.max(1, page), pages)
  const visible = manual || pageSize === 0 ? sorted : sorted.slice((current - 1) * pageSize, current * pageSize)
  const rowIds = new Set(rows.map(getRowId))
  // Selection survives paging and filtering, but only ids still in `rows` count (on the server, other pages are not
  // loaded, so every selected id is kept).
  const selectedIds = selected === 'all' ? [...rowIds] : [...selected].map(String).filter((id) => manual || rowIds.has(id))
  const clear = () => setSelected(new Set())
  // On the server only this page is loaded: "select all" means the rows on this page, and a change on this page
  // leaves the ids chosen on other pages alone.
  const onSelect = (keys: Selection) => {
    if (!manual) return setSelected(keys)
    const here = new Set(visible.map(getRowId))
    const prev = selected === 'all' ? new Set<string>() : new Set([...selected].map(String))
    for (const id of here) prev.delete(id)
    for (const id of keys === 'all' ? here : [...keys].map(String)) prev.add(id)
    setSelected(prev)
  }
  const rowHeader = columns.find((c) => c.isRowHeader)?.id ?? columns[0]?.id
  const from = visible.length ? (current - 1) * (pageSize || total) + 1 : 0
  const to = visible.length ? from + visible.length - 1 : 0

  return (
    <div {...rest} className="flex w-full flex-col gap-4" aria-busy={loading || undefined}>
      {(toolbar || (bulkActions && selectedIds.length > 0)) && (
        <div className="flex flex-wrap items-center gap-2">
          {toolbar}
          {bulkActions && selectedIds.length > 0 && (
            <div className="ms-auto flex flex-wrap items-center gap-2" role="toolbar" aria-label={t('table.bulkActions')}>
              <span className="text-sm text-default">{t('table.selected', { count: number(selectedIds.length) })}</span>
              {bulkActions(selectedIds, clear)}
            </div>
          )}
        </div>
      )}
      <Table variant={variant}>
        <Table.ScrollContainer>
          <Table.Content
            aria-label={ariaLabel}
            style={{ minWidth }}
            selectionMode={selectable ? 'multiple' : 'none'}
            selectedKeys={selectable ? selected : undefined}
            onSelectionChange={selectable ? onSelect : undefined}
            sortDescriptor={sort}
            onSortChange={setSort}
            onRowAction={onRowAction ? (k) => {
              const row = rows.find((r) => getRowId(r) === k)
              if (row) onRowAction(row)
            } : undefined}
          >
            <Table.Header>
              {[
                ...(selectable
                  ? [
                      <Table.Column key="__select" id="__select" className="pe-0">
                        <SelectionBox label={t('table.selectAll')} />
                      </Table.Column>,
                    ]
                  : []),
                ...columns.map((c) => {
                  const align = c.align === 'end' ? 'text-end' : undefined
                  const label = c.hideHeader ? <span className="sr-only">{c.header}</span> : c.align === 'end' ? <span className="block w-full text-end">{c.header}</span> : c.header
                  return c.sortValue ? (
                    <Table.Column key={c.id} id={c.id} allowsSorting isRowHeader={c.id === rowHeader} className={align}>
                      {({ sortDirection }) => <Table.SortableColumnHeader sortDirection={sortDirection}>{label}</Table.SortableColumnHeader>}
                    </Table.Column>
                  ) : (
                    <Table.Column key={c.id} id={c.id} isRowHeader={c.id === rowHeader} className={align}>
                      {label}
                    </Table.Column>
                  )
                }),
              ]}
            </Table.Header>
            <Table.Body
              className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}
              renderEmptyState={() =>
                loading ? (
                  <div className="flex justify-center py-6">
                    <Spinner size="sm" aria-label={t('table.loadingRows')} />
                  </div>
                ) : (
                  (emptyState ?? <p className="py-6 text-center text-sm text-default">{t('common.nothingToShow')}</p>)
                )
              }
            >
              {visible.map((r) => {
                const id = getRowId(r)
                return (
                  <Table.Row key={id} id={id}>
                    {[
                      ...(selectable
                        ? [
                            <Table.Cell key="__select" className="pe-0">
                              <SelectionBox label={t('table.selectRow', { name: getRowLabel ? getRowLabel(r) : id })} />
                            </Table.Cell>,
                          ]
                        : []),
                      ...columns.map((c) => (
                        <Table.Cell key={c.id} className={[c.align === 'end' && 'text-end', c.className].filter(Boolean).join(' ') || undefined}>
                          {c.cell(r)}
                        </Table.Cell>
                      )),
                    ]}
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      {pageSize > 0 && total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-default" aria-live={manual ? 'polite' : undefined}>
            {summary ? summary({ from, to, total }) : t('table.summary', { from: number(from), to: number(to), total: number(total) })}
          </span>
          {pages > 1 && (
            <Pagination size="sm">
              <Pagination.Content>
                <Pagination.Item>
                  <Pagination.Previous aria-label={t('pagination.previous')} isDisabled={current === 1} onPress={() => setPage(current - 1)}>
                    <Pagination.PreviousIcon />
                  </Pagination.Previous>
                </Pagination.Item>
                {pageList(current, pages).map((p, i) =>
                  p === 'gap' ? (
                    <Pagination.Item key={`gap${i}`}>
                      <Pagination.Ellipsis />
                    </Pagination.Item>
                  ) : (
                    <Pagination.Item key={p}>
                      <Pagination.Link isActive={p === current} onPress={() => setPage(p)} aria-label={t('pagination.page', { page: p })}>
                        {p}
                      </Pagination.Link>
                    </Pagination.Item>
                  ),
                )}
                <Pagination.Item>
                  <Pagination.Next aria-label={t('pagination.next')} isDisabled={current === pages} onPress={() => setPage(current + 1)}>
                    <Pagination.NextIcon />
                  </Pagination.Next>
                </Pagination.Item>
              </Pagination.Content>
            </Pagination>
          )}
        </div>
      )}
    </div>
  )
}
