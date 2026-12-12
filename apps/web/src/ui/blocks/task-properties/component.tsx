'use client'

import type { ReactNode } from 'react'
import type { CalendarDate } from '@internationalized/date'
import { Avatar, Button, Calendar, DateField, DatePicker, Label, ListBox, Select, Tag, TagGroup } from '@heroui/react'
import { Xmark } from '@gravity-ui/icons'
import type { DomProps } from '../../composites/_dom/dom'
import { useKitI18n } from '../../composites/_i18n/i18n'

export interface TaskPropertyOption {
  id: string
  label: string
  /** Dot colour (projects, statuses), any CSS colour. */
  color?: string
  /** Avatar initials (people). */
  initials?: string
}

export interface TaskPropertiesValue {
  status?: string
  priority?: string
  assignee?: string | null
  due?: CalendarDate | null
  project?: string | null
  labels?: string[]
  /** Minutes. */
  estimate?: number | null
}

export interface TaskPropertiesProps extends DomProps {
  value: TaskPropertiesValue
  /** Gets only the property that changed. */
  onChange: (patch: Partial<TaskPropertiesValue>) => void
  /** A row shows only when its options are given (due date always shows unless `hideDue`). */
  statuses?: TaskPropertyOption[]
  priorities?: TaskPropertyOption[]
  people?: TaskPropertyOption[]
  projects?: TaskPropertyOption[]
  labels?: TaskPropertyOption[]
  /** Minutes to pick from: [15, 30, 60, 120]. */
  estimates?: number[]
  hideDue?: boolean
  /** Heading; `null` for none. */
  title?: ReactNode | null
  isReadOnly?: boolean
  /** Extra rows at the end (custom fields). */
  children?: ReactNode
  className?: string
}

const ROW = 'grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-3'

export interface TaskPropertyRowProps extends DomProps {
  label: ReactNode
  /** Icon before the label. */
  icon?: ReactNode
  /** Top-aligns the label when the value wraps onto several lines. */
  alignTop?: boolean
  children: ReactNode
  className?: string
}

/**
 * One custom row in the same label | value grid as the built-in rows, for a property TaskProperties has no picker for
 * (colour, repeat, planned time). Mindoist addition.
 */
export function TaskPropertyRow({ label, icon, alignTop, children, className, ...rest }: TaskPropertyRowProps) {
  return (
    <div {...rest} className={[ROW, alignTop ? 'items-start' : '', className].filter(Boolean).join(' ')}>
      <span className={`flex min-w-0 items-center gap-1.5 text-sm text-muted ${alignTop ? 'pt-1.5' : ''}`}>
        {icon}
        <span className="truncate">{label}</span>
      </span>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">{children}</div>
    </div>
  )
}
const NONE = '__none'

function Dot({ o }: { o: TaskPropertyOption }) {
  if (o.initials)
    return (
      <Avatar size="sm" className="size-5 shrink-0" aria-hidden>
        <Avatar.Fallback className="text-[9px]">{o.initials}</Avatar.Fallback>
      </Avatar>
    )
  return o.color ? <span className="size-2 shrink-0 rounded-full" style={{ background: o.color }} aria-hidden /> : null
}

function PropSelect({
  label,
  value,
  options,
  onChange,
  none,
  isReadOnly,
}: {
  label: string
  value: string | null | undefined
  options: TaskPropertyOption[]
  onChange: (v: string | null) => void
  none?: string
  isReadOnly?: boolean
}) {
  const items = none ? [{ id: NONE, label: none }, ...options] : options
  return (
    <Select className={ROW} value={value ?? (none ? NONE : null)} onChange={(k) => onChange(k === NONE || k == null ? null : String(k))} isDisabled={isReadOnly}>
      <Label className="text-sm text-muted">{label}</Label>
      <Select.Trigger className="min-w-0">
        <Select.Value>
          {() => {
            const o = items.find((i) => i.id === (value ?? (none ? NONE : null)))
            return (
              <span className={`flex min-w-0 items-center gap-2 ${o?.id === NONE ? 'text-muted' : ''}`}>
                {o && <Dot o={o} />}
                <span className="truncate">{o?.label}</span>
              </span>
            )
          }}
        </Select.Value>
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {items.map((o) => (
            <ListBox.Item key={o.id} id={o.id} textValue={o.label}>
              <span className="flex items-center gap-2">
                <Dot o={o} />
                {o.label}
              </span>
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  )
}

/**
 * The properties of one task in a side panel or drawer (Linear / Todoist / Notion property list): status, priority,
 * assignee, due date, project, labels and estimate, each edited in place. Rows appear only for the options you pass.
 */
export function TaskProperties({ value, onChange, statuses, priorities, people, projects, labels, estimates, hideDue, title, isReadOnly, children, className, ...rest }: TaskPropertiesProps) {
  const { t, number } = useKitI18n()
  const chosen = new Set(value.labels ?? [])
  return (
    <section {...rest} aria-label={typeof title === 'string' ? title : t('task.properties')} className={['flex flex-col gap-3', className].filter(Boolean).join(' ')}>
      {title !== null && <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">{title ?? t('task.properties')}</h3>}
      {statuses && <PropSelect label={t('task.status')} value={value.status} options={statuses} onChange={(v) => v && onChange({ status: v })} isReadOnly={isReadOnly} />}
      {priorities && <PropSelect label={t('task.priority')} value={value.priority} options={priorities} onChange={(v) => v && onChange({ priority: v })} isReadOnly={isReadOnly} />}
      {people && <PropSelect label={t('task.assignee')} value={value.assignee} options={people} none={t('task.unassigned')} onChange={(v) => onChange({ assignee: v })} isReadOnly={isReadOnly} />}
      {!hideDue && (
        <div className="flex items-end gap-1">
          <DatePicker className={`${ROW} flex-1`} value={value.due ?? null} onChange={(d) => onChange({ due: d ?? null })} isReadOnly={isReadOnly}>
            <Label className="text-sm text-muted">{t('task.due')}</Label>
            <DateField.Group className="min-w-0">
              <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
              <DateField.Suffix>
                <DatePicker.Trigger>
                  <DatePicker.TriggerIndicator />
                </DatePicker.Trigger>
              </DateField.Suffix>
            </DateField.Group>
            <DatePicker.Popover>
              <Calendar aria-label={t('task.due')}>
                <Calendar.Header>
                  <Calendar.Heading />
                  <Calendar.NavButton slot="previous" />
                  <Calendar.NavButton slot="next" />
                </Calendar.Header>
                <Calendar.Grid>
                  <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
                  <Calendar.GridBody>{(d) => <Calendar.Cell date={d} />}</Calendar.GridBody>
                </Calendar.Grid>
              </Calendar>
            </DatePicker.Popover>
          </DatePicker>
          {value.due && !isReadOnly && (
            <Button isIconOnly size="sm" variant="ghost" aria-label={t('task.clearDate')} onPress={() => onChange({ due: null })}>
              <Xmark />
            </Button>
          )}
        </div>
      )}
      {projects && <PropSelect label={t('task.project')} value={value.project} options={projects} none={t('task.none')} onChange={(v) => onChange({ project: v })} isReadOnly={isReadOnly} />}
      {estimates && (
        <PropSelect
          label={t('task.estimate')}
          value={value.estimate != null ? String(value.estimate) : null}
          options={estimates.map((m) => ({ id: String(m), label: t('task.minutes', { count: number(m) }) }))}
          none={t('task.none')}
          onChange={(v) => onChange({ estimate: v == null ? null : Number(v) })}
          isReadOnly={isReadOnly}
        />
      )}
      {labels && (
        <TagGroup
          className={ROW}
          size="sm"
          selectionMode="multiple"
          selectedKeys={chosen}
          onSelectionChange={(keys) => !isReadOnly && onChange({ labels: keys === 'all' ? labels.map((l) => l.id) : [...keys].map(String) })}
        >
          <Label className="self-start pt-1 text-sm text-muted">{t('task.labels')}</Label>
          <TagGroup.List className="flex-wrap">
            {labels.map((l) => (
              <Tag key={l.id} id={l.id} textValue={l.label}>
                {l.color && <span className="size-2 rounded-full" style={{ background: l.color }} aria-hidden />}
                {l.label}
              </Tag>
            ))}
          </TagGroup.List>
        </TagGroup>
      )}
      {children}
    </section>
  )
}
