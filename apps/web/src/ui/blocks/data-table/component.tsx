'use client'

import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { Key, Selection, SortDescriptor } from '@heroui/react'
import { Button, Checkbox, Dropdown, Header, Input, Label, ListBox, Pagination, Select, Spinner, Table, TableLayout, Virtualizer } from '@heroui/react'
import { ArrowDownToLine, ChevronRight, PencilToLine, Sliders } from '@gravity-ui/icons'
import { ActionBar } from '../../composites/action-bar/component'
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
  /** Width in px (or a CSS fraction like "1fr" with `resizable`). Pinned columns need a number. */
  width?: number | `${number}fr` | `${number}%`
  /** Narrowest width when the table is `resizable` (px). */
  minWidth?: number
  /** Keep the column in view while the table scrolls sideways (needs a numeric `width`). */
  pin?: 'start'
  /** Starts hidden in the Columns menu (`columnMenu`). */
  defaultHidden?: boolean
  /** Can be hidden from the Columns menu (default true, false for the row header). */
  hideable?: boolean
  /** The cell's value in a CSV export; default `sortValue`, then the cell's text. */
  csvValue?: (row: T) => string | number
  /** Edit the cell in place: double-click, Enter or F2 opens a field; Enter saves, Esc cancels. */
  edit?: CellEdit<T>
}

export interface CellEdit<T> {
  /** The raw value to edit. */
  value: (row: T) => string | number
  /** Save it; return an error message to keep the field open. */
  onSave: (row: T, value: string) => void | string | Promise<void | string>
  /** Field kind: text, number, or a choice from `options`. */
  type?: 'text' | 'number' | 'select'
  options?: { id: string; label: string }[]
}

export type TableDensity = 'compact' | 'normal' | 'comfortable'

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
   * Server-side mode: `rows` are the server's current page, already sorted and filtered. The table does not sort or
   * slice them; send `onSortChange` / `onPageChange` to your API and pass `totalRows`.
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
  /**
   * Where the bulk actions go: `toolbar` above the table (default), or `floating`, an ActionBar at the bottom of the
   * window that stays in reach on long, scrolled tables.
   */
  bulkBar?: 'toolbar' | 'floating'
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
  /** Drag the edge of a header to change a column's width (keyboard: focus the edge, arrows). */
  resizable?: boolean
  /** A View menu above the table: show or hide columns, and the row density. */
  columnMenu?: boolean
  /** Controlled hidden columns (ids). */
  hiddenColumns?: string[]
  onHiddenColumnsChange?: (ids: string[]) => void
  /** Row height: compact for dense data, comfortable for few rows. */
  density?: TableDensity
  defaultDensity?: TableDensity
  onDensityChange?: (d: TableDensity) => void
  /** An Export button: every row that passes the filters (not only this page), visible columns, as CSV. */
  exportCsv?: boolean | { filename?: string }
  /** Child rows shown under a row with a chevron (a tree: folders, an order's lines, a team's members). */
  getSubRows?: (row: T) => T[] | undefined
  /** Rows open at first (ids), or "all". */
  defaultExpanded?: string[] | 'all'
  /**
   * Controlled open rows (ids), e.g. to open every branch that holds a search match (see `expandToMatches`). Pair it
   * with `onExpandedChange`, or the chevrons cannot change it.
   */
  expandedKeys?: string[]
  onExpandedChange?: (ids: string[]) => void
  /**
   * Render only the rows in view (thousands of rows, a tree whose branches open to 1,000+ children). The table gets a
   * fixed height and scrolls inside; every row is shown (no pages), rows have one fixed height, and pinned columns
   * do not stick. `true` uses 480 px and the row height of the density.
   */
  virtualized?: boolean | { height?: number; rowHeight?: number; headingHeight?: number }
}

/**
 * Ids of every row that holds a match below it, so a tree opens down to each match: pass the result as
 * `expandedKeys` while a search is on. Rows that match but have no matching children stay closed.
 */
export function expandToMatches<T>(rows: T[], getSubRows: (row: T) => T[] | undefined, getRowId: (row: T) => string, matches: (row: T) => boolean): string[] {
  const out: string[] = []
  const walk = (row: T): boolean => {
    let below = false
    for (const c of getSubRows(row) ?? []) if (walk(c)) below = true
    if (below) out.push(getRowId(row))
    return below || matches(row)
  }
  rows.forEach(walk)
  return out
}

/** Row and header heights (px) the virtualized table lays out with, per density. */
const VIRTUAL_ROW: Record<TableDensity, number> = { compact: 41, normal: 53, comfortable: 69 }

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

/** Quotes a CSV field when it needs it (comma, quote, new line) and doubles inner quotes. Formula-like text is prefixed so spreadsheets do not run it. */
export function csvCell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return ''
  let s = String(v)
  if (/^[=+\-@\t\r]/.test(s) && typeof v !== 'number') s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** Rows and columns to CSV text (header line first, CRLF line ends, as RFC 4180). */
export function toCsv<T>(rows: T[], columns: { header: string; value: (row: T) => string | number | null | undefined }[]): string {
  return [columns.map((c) => csvCell(c.header)).join(','), ...rows.map((r) => columns.map((c) => csvCell(c.value(r))).join(','))].join('\r\n')
}

/** Saves text as a file (a BOM keeps accents right when Excel opens a CSV). */
export function downloadText(text: string, filename: string, type = 'text/csv;charset=utf-8') {
  const blob = new Blob([type.startsWith('text/csv') ? '﻿' : '', text], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Text of a rendered cell when a column has no csvValue or sortValue (strings and numbers inside it). */
function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join(' ').trim()
  if (typeof node === 'object' && 'props' in node) return textOf((node.props as { children?: ReactNode }).children)
  return ''
}

/** A cell that edits in place: double-click, Enter or F2 opens a field; Enter saves, Esc cancels. Use it in `cell`, or set a column's `edit`. */
export function EditableCell({
  children,
  value,
  onSave,
  type = 'text',
  options,
  label,
}: {
  children: ReactNode
  value: string | number
  onSave: (value: string) => void | string | Promise<void | string>
  type?: 'text' | 'number' | 'select'
  options?: { id: string; label: string }[]
  /** Names the field ("Edit role of Mai Tran"). */
  label: string
}) {
  const { t } = useKitI18n()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(value))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const open = () => {
    setDraft(String(value))
    setError(null)
    setEditing(true)
  }
  const close = () => {
    setEditing(false)
    setError(null)
    // Back to the cell, where grid keys work again (or the pencil outside a grid).
    requestAnimationFrame(() => {
      const el = opener.current
      const cell = el?.closest<HTMLElement>('[role="gridcell"], [role="rowheader"]')
      ;(cell ?? el)?.focus()
    })
  }
  const save = async (v = draft) => {
    if (v === String(value)) return close()
    setSaving(true)
    const r = await onSave(v)
    setSaving(false)
    if (typeof r === 'string') setError(r)
    else close()
  }
  // Keys typed in the field stay in the field: the grid would take arrows, Space and letters for navigation.
  const stop = (e: KeyboardEvent) => {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
  }
  if (!editing) {
    return (
      <span className="group/edit flex min-w-0 items-center gap-1" onDoubleClick={open}>
        <span className="min-w-0 truncate">{children}</span>
        <button
          ref={opener}
          type="button"
          data-edit-trigger
          aria-label={label}
          aria-keyshortcuts="F2"
          className="shrink-0 rounded-md p-0.5 text-muted opacity-0 outline-none group-hover/edit:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-focus [@media(hover:none)]:opacity-100"
          onClick={open}
          onKeyDown={(e) => {
            if (e.key === 'F2' || e.key === 'Enter') {
              e.preventDefault()
              e.stopPropagation()
              open()
            }
          }}
        >
          <PencilToLine className="size-3.5" />
        </button>
      </span>
    )
  }
  if (type === 'select' && options) {
    return (
      <div onKeyDown={stop} className="min-w-32">
        <Select aria-label={label} selectedKey={draft} defaultOpen onSelectionChange={(k) => void save(String(k))} onOpenChange={(o) => !o && !saving && close()}>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {options.map((o) => (
                <ListBox.Item key={o.id} id={o.id} textValue={o.label}>
                  {o.label}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
      </div>
    )
  }
  return (
    <form
      className="flex min-w-0 flex-col gap-0.5"
      onKeyDown={stop}
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      <Input
        aria-label={label}
        aria-invalid={error ? true : undefined}
        autoFocus
        type={type === 'number' ? 'number' : 'text'}
        value={draft}
        disabled={saving}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => !saving && void save()}
        className="h-8 min-w-24 text-sm"
      />
      {error && (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      )}
      <span className="sr-only">{t('table.editHint')}</span>
    </form>
  )
}

const DENSITY: Record<TableDensity, string> = {
  compact: '[&_.table__cell]:py-1.5 [&_.table__column]:py-2',
  normal: '',
  comfortable: '[&_.table__cell]:py-4',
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
  bulkBar = 'toolbar',
  pageSize: pageSizeIn = 10,
  page: pageProp,
  onPageChange,
  toolbar,
  onRowAction,
  emptyState,
  summary,
  minWidth = 640,
  variant = 'secondary',
  resizable,
  columnMenu,
  hiddenColumns: hiddenProp,
  onHiddenColumnsChange,
  density: densityProp,
  defaultDensity = 'normal',
  onDensityChange,
  exportCsv,
  getSubRows,
  defaultExpanded,
  expandedKeys,
  onExpandedChange,
  virtualized,
  ...rest
}: DataTableProps<T>) {
  const { t, number } = useKitI18n()
  const [sortState, setSortState] = useState<SortDescriptor | undefined>(defaultSort)
  const [selected, setSelected] = useState<Selection>(new Set())
  const [pageState, setPageState] = useState(1)
  const [hiddenState, setHiddenState] = useState<string[]>(() => columns.filter((c) => c.defaultHidden).map((c) => c.id))
  const hidden = hiddenProp ?? hiddenState
  const setHidden = (ids: string[]) => {
    if (hiddenProp === undefined) setHiddenState(ids)
    onHiddenColumnsChange?.(ids)
  }
  const [densityState, setDensityState] = useState<TableDensity>(defaultDensity)
  const density = densityProp ?? densityState
  const setDensity = (d: TableDensity) => {
    if (densityProp === undefined) setDensityState(d)
    onDensityChange?.(d)
  }
  // "all" opens every row that has children at first; later rows start closed.
  const allExpandable = useMemo(() => (getSubRows ? rows.filter((r) => getSubRows(r)?.length).map(getRowId) : []), [rows, getSubRows, getRowId])
  const [expandedState, setExpandedState] = useState<Selection>(() => new Set(defaultExpanded === 'all' ? (getSubRows ? rows.filter((r) => getSubRows(r)?.length).map(getRowId) : []) : (defaultExpanded ?? [])))
  const expanded = useMemo<Selection>(() => (expandedKeys ? new Set(expandedKeys) : expandedState), [expandedKeys, expandedState])
  const setExpanded = (keys: Selection) => {
    if (expandedKeys === undefined) setExpandedState(keys)
    onExpandedChange?.(keys === 'all' ? allExpandable : [...keys].map(String))
  }
  const virtual = virtualized ? (typeof virtualized === 'object' ? virtualized : {}) : null
  // A virtualized table scrolls through every row instead of paging.
  const pageSize = virtual ? 0 : pageSizeIn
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
  const shown = columns.filter((c) => !hidden.includes(c.id) || c.id === rowHeader)
  const from = visible.length ? (current - 1) * (pageSize || total) + 1 : 0
  const to = visible.length ? from + visible.length - 1 : 0

  // Pinned columns sit at fixed offsets from the start edge: the selection column first, then each pinned column.
  const pinOffset = useMemo(() => {
    const out = new Map<string, number>()
    let x = selectable ? 48 : 0
    for (const c of shown) {
      if (virtualized || c.pin !== 'start' || typeof c.width !== 'number') continue
      out.set(c.id, x)
      x += c.width
    }
    return out
  }, [shown, selectable, virtualized])
  const hasPins = pinOffset.size > 0
  const lastPin = [...pinOffset.keys()].pop()
  const pinClass = (id: string) =>
    pinOffset.has(id) ? `sticky z-[1] bg-surface ${id === lastPin ? 'shadow-[inset_-1px_0_0_var(--separator)] rtl:shadow-[inset_1px_0_0_var(--separator)]' : ''}` : ''
  const pinStyle = (id: string) => (pinOffset.has(id) ? { insetInlineStart: pinOffset.get(id) } : undefined)


  const doExport = () => {
    const cols = shown.filter((c) => !c.hideHeader)
    const flat: T[] = []
    const walk = (list: T[]) =>
      list.forEach((r) => {
        flat.push(r)
        const sub = getSubRows?.(r)
        if (sub?.length) walk(sub)
      })
    walk(sorted)
    const csv = toCsv(
      flat,
      cols.map((c) => ({ header: c.header, value: (r: T) => (c.csvValue ? c.csvValue(r) : c.sortValue ? c.sortValue(r) : textOf(c.cell(r))) })),
    )
    const name = (typeof exportCsv === 'object' && exportCsv.filename) || `${ariaLabel.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'table'}.csv`
    downloadText(csv, name.endsWith('.csv') ? name : `${name}.csv`)
  }

  const showTools = Boolean(columnMenu || exportCsv)
  const inlineBulk = Boolean(bulkActions) && bulkBar === 'toolbar'
  const renderRow = (r: T, depth: number): ReactNode => {
    const id = getRowId(r)
    const sub = getSubRows?.(r)
    return (
      <Table.Row key={id} id={id} textValue={getRowLabel ? getRowLabel(r) : undefined}>
        {[
          ...(selectable
            ? [
                <Table.Cell key="__select" className={`pe-0 ${hasPins ? 'sticky start-0 z-[1] bg-surface' : ''}`}>
                  <SelectionBox label={t('table.selectRow', { name: getRowLabel ? getRowLabel(r) : id })} />
                </Table.Cell>,
              ]
            : []),
          ...shown.map((c) => {
            const content = c.edit ? (
              <EditableCell
                value={c.edit.value(r)}
                onSave={(v) => c.edit!.onSave(r, v)}
                type={c.edit.type}
                options={c.edit.options}
                label={t('table.editCell', { column: c.header, row: getRowLabel ? getRowLabel(r) : id })}
              >
                {c.cell(r)}
              </EditableCell>
            ) : (
              c.cell(r)
            )
            const cls = [c.align === 'end' && 'text-end', c.className, pinClass(c.id)].filter(Boolean).join(' ') || undefined
            if (getSubRows && c.id === rowHeader) {
              return (
                <Table.Cell key={c.id} className={cls} style={pinStyle(c.id)}>
                  {({ hasChildItems, isExpanded }) => (
                    <span className="flex items-center gap-1">
                      {hasChildItems ? (
                        <Button isIconOnly size="sm" variant="ghost" slot="chevron" aria-label={isExpanded ? t('table.collapse') : t('table.expand')} className="-ms-2 size-7 shrink-0">
                          <ChevronRight aria-hidden className={`size-4 text-muted transition-transform duration-150 ${isExpanded ? 'rotate-90' : 'rtl:rotate-180'}`} />
                        </Button>
                      ) : (
                        allExpandable.length > 0 && <span className="w-5 shrink-0" aria-hidden />
                      )}
                      <span className="min-w-0 flex-1">{content}</span>
                    </span>
                  )}
                </Table.Cell>
              )
            }
            return (
              <Table.Cell key={c.id} className={cls} style={pinStyle(c.id)}>
                {content}
              </Table.Cell>
            )
          }),
          ...(sub?.length
            ? [
                <Table.Collection key="__sub" items={sub}>
                  {(child: T) => renderRow(child, depth + 1)}
                </Table.Collection>,
              ]
            : []),
        ]}
      </Table.Row>
    )
  }

  const content = (
    <Table.Content
      aria-label={ariaLabel}
      style={virtual ? { minWidth, height: virtual.height ?? 480 } : { minWidth }}
      className={[DENSITY[density], virtual && 'overflow-auto'].filter(Boolean).join(' ')}
      selectionMode={selectable ? 'multiple' : 'none'}
      selectedKeys={selectable ? selected : undefined}
      onSelectionChange={selectable ? onSelect : undefined}
      sortDescriptor={sort}
      onSortChange={setSort}
      treeColumn={getSubRows ? rowHeader : undefined}
      expandedKeys={getSubRows ? expanded : undefined}
      onExpandedChange={getSubRows ? setExpanded : undefined}
      onRowAction={
        onRowAction
          ? (k: Key) => {
              const find = (list: T[]): T | undefined => {
                for (const r of list) {
                  if (getRowId(r) === k) return r
                  const s = getSubRows?.(r)
                  const hit = s && find(s)
                  if (hit) return hit
                }
              }
              const row = find(rows)
              if (row) onRowAction(row)
            }
          : undefined
      }
    >
      <Table.Header>
        {[
          ...(selectable
            ? [
                <Table.Column key="__select" id="__select" className={`pe-0 ${hasPins ? 'sticky start-0 z-[2] bg-surface-secondary' : ''}`} width={resizable || virtual ? 48 : undefined} minWidth={resizable || virtual ? 48 : undefined} style={hasPins && !resizable ? { width: 48, minWidth: 48 } : undefined}>
                  <SelectionBox label={t('table.selectAll')} />
                </Table.Column>,
              ]
            : []),
          ...shown.map((c, i) => {
            const align = c.align === 'end' ? 'text-end' : undefined
            const label = c.hideHeader ? <span className="sr-only">{c.header}</span> : c.align === 'end' ? <span className="block w-full text-end">{c.header}</span> : c.header
            const resizer = resizable && i < shown.length - 1 ? <Table.ColumnResizer aria-label={t('table.resize')} /> : null
            const cls = [align, pinOffset.has(c.id) ? 'sticky z-[2] bg-surface-secondary' : ''].filter(Boolean).join(' ') || undefined
            // Resizable and virtualized tables lay columns out themselves, from these sizes.
            const sizing = resizable || virtual ? { defaultWidth: c.width ?? ('1fr' as const), minWidth: c.minWidth ?? 80 } : {}
            const style = { ...pinStyle(c.id), ...(!resizable && !virtual && typeof c.width === 'number' ? { width: c.width, minWidth: c.width } : {}) }
            return c.sortValue ? (
              <Table.Column key={c.id} id={c.id} allowsSorting isRowHeader={c.id === rowHeader} className={cls} style={style} {...sizing}>
                {({ sortDirection }) => (
                  <>
                    <Table.SortableColumnHeader sortDirection={sortDirection}>{label}</Table.SortableColumnHeader>
                    {resizer}
                  </>
                )}
              </Table.Column>
            ) : (
              <Table.Column key={c.id} id={c.id} isRowHeader={c.id === rowHeader} className={cls} style={style} {...sizing}>
                {label}
                {resizer}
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
            (emptyState ?? <p className="py-6 text-center text-sm text-muted">{t('common.nothingToShow')}</p>)
          )
        }
      >
        {visible.map((r) => renderRow(r, 0))}
      </Table.Body>
    </Table.Content>
  )

  return (
    <div {...rest} className="flex w-full flex-col gap-4" aria-busy={loading || undefined}>
      {(toolbar || showTools || (inlineBulk && selectedIds.length > 0)) && (
        <div className="flex flex-wrap items-center gap-2">
          {toolbar}
          {inlineBulk && selectedIds.length > 0 && (
            <div className="ms-auto flex flex-wrap items-center gap-2" role="toolbar" aria-label={t('table.bulkActions')}>
              <span className="text-sm text-muted">{t('table.selected', { count: number(selectedIds.length) })}</span>
              {bulkActions?.(selectedIds, clear)}
            </div>
          )}
          {showTools && (
            <div className={`flex items-center gap-2 ${inlineBulk && selectedIds.length > 0 ? '' : 'ms-auto'}`}>
              {exportCsv && (
                <Button size="sm" variant="secondary" onPress={doExport} isDisabled={total === 0}>
                  <ArrowDownToLine />
                  {t('table.exportCsv')}
                </Button>
              )}
              {columnMenu && (
                <Dropdown>
                  <Button size="sm" variant="secondary" aria-label={t('table.view')}>
                    <Sliders />
                    {t('table.view')}
                  </Button>
                  <Dropdown.Popover placement="bottom end" className="min-w-56">
                    <Dropdown.Menu aria-label={t('table.view')} disabledKeys={columns.filter((c) => c.id === rowHeader || c.hideable === false).map((c) => c.id)}>
                      <Dropdown.Section selectionMode="single" selectedKeys={new Set([density])} onSelectionChange={(k) => k !== 'all' && k.size && setDensity([...k][0] as TableDensity)}>
                        <Header>{t('table.density')}</Header>
                        {(['compact', 'normal', 'comfortable'] as const).map((d) => (
                          <Dropdown.Item key={d} id={d} textValue={t(`table.density.${d}` as 'table.density.normal')}>
                            <Dropdown.ItemIndicator type="dot" />
                            <Label>{t(`table.density.${d}` as 'table.density.normal')}</Label>
                          </Dropdown.Item>
                        ))}
                      </Dropdown.Section>
                      <Dropdown.Section
                        selectionMode="multiple"
                        selectedKeys={new Set(columns.filter((c) => !hidden.includes(c.id)).map((c) => c.id))}
                        onSelectionChange={(k) => {
                          if (k === 'all') return setHidden([])
                          setHidden(columns.filter((c) => !k.has(c.id) && c.id !== rowHeader && c.hideable !== false).map((c) => c.id))
                        }}
                      >
                        <Header>{t('table.columns')}</Header>
                        {columns.map((c) => (
                          <Dropdown.Item key={c.id} id={c.id} textValue={c.header}>
                            <Dropdown.ItemIndicator />
                            <Label>{c.header}</Label>
                          </Dropdown.Item>
                        ))}
                      </Dropdown.Section>
                    </Dropdown.Menu>
                  </Dropdown.Popover>
                </Dropdown>
              )}
            </div>
          )}
        </div>
      )}
      {/* F2 or Enter on a focused cell that can be edited opens its field (the grid focuses cells, not the pencil). */}
      <div
        className="contents"
        onKeyDownCapture={(e) => {
          if (e.key !== 'F2' && e.key !== 'Enter') return
          const cell = e.target as HTMLElement
          if (!cell.matches('[role="gridcell"], [role="rowheader"]')) return
          const trigger = cell.querySelector<HTMLButtonElement>('[data-edit-trigger]')
          if (!trigger) return
          e.preventDefault()
          e.stopPropagation()
          trigger.click()
        }}
      >
      {virtual ? (
        <Virtualizer layout={TableLayout} layoutOptions={{ rowHeight: virtual.rowHeight ?? VIRTUAL_ROW[density], headingHeight: virtual.headingHeight ?? VIRTUAL_ROW.compact }}>
          <Table variant={variant}>{resizable ? <Table.ResizableContainer>{content}</Table.ResizableContainer> : <Table.ScrollContainer>{content}</Table.ScrollContainer>}</Table>
        </Virtualizer>
      ) : (
        <Table variant={variant}>{resizable ? <Table.ResizableContainer>{content}</Table.ResizableContainer> : <Table.ScrollContainer>{content}</Table.ScrollContainer>}</Table>
      )}
      </div>
      {pageSize > 0 && total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted" aria-live={manual ? 'polite' : undefined}>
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
      {bulkActions && bulkBar === 'floating' && (
        <ActionBar isOpen={selectedIds.length > 0} count={selectedIds.length} onClear={clear} aria-label={t('table.bulkActions')}>
          {bulkActions(selectedIds, clear)}
        </ActionBar>
      )}
    </div>
  )
}
