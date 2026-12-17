'use client'

import { useId, useState, type ReactNode } from 'react'
import { CalendarDate, CalendarDateTime, getLocalTimeZone, now, Time, toCalendarDateTime, today, type DateValue } from '@internationalized/date'
import {
  Avatar,
  Button,
  Calendar,
  DateField,
  DatePicker,
  Label,
  ListBox,
  NumberField,
  Select,
  Tag,
  TagGroup,
  TimeField,
  ToggleButton,
  ToggleButtonGroup,
} from '@heroui/react'
import { Bell, Clock, Plus, Xmark } from '@gravity-ui/icons'
import type { DomProps } from '../../composites/_dom/dom'
import { useKitI18n } from '../../composites/_i18n/i18n'
import { nextOccurrence, presetOf, REPEAT_PRESETS, repeatFromPreset, type TaskRepeat, type TaskRepeatPreset } from './repeat'

export { fromRRule, isoWeekday, nextOccurrence, presetOf, REPEAT_PRESETS, repeatFromPreset, toRRule, type TaskRepeat, type TaskRepeatPreset } from './repeat'

export interface TaskPropertyOption {
  id: string
  label: string
  /** Dot colour (projects, statuses, task colours), any CSS colour. */
  color?: string
  /** Avatar initials (people). */
  initials?: string
}

/** A planned stretch of work on a day (Mindoist / Sunsama time block). */
export interface TaskTimeBlock {
  id: string
  date: CalendarDate
  start: Time
  end: Time
}

/** A reminder at a moment. `before` (minutes) says it was set relative to the due time, so it can follow the date. */
export interface TaskReminder {
  id: string
  at: CalendarDateTime
  before?: number
}

export interface TaskPropertiesValue {
  status?: string
  priority?: string
  assignee?: string | null
  due?: CalendarDate | null
  /** Time of day the task is due (`withTime`). */
  dueTime?: Time | null
  project?: string | null
  labels?: string[]
  /** Minutes. */
  estimate?: number | null
  /** Id of one of `colors`. */
  color?: string | null
  repeat?: TaskRepeat | null
  /** Planned time on the calendar (`planned`). */
  planned?: TaskTimeBlock[]
  reminders?: TaskReminder[]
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
  /** Colour swatches for the task (`{ id, label, color }`); turns the Colour row on. */
  colors?: TaskPropertyOption[]
  /** A time field beside the due date. */
  withTime?: boolean
  /** Turns the Repeat row on: `true` for every preset, or the presets to offer. */
  repeats?: boolean | TaskRepeatPreset[]
  /** Turns the Planned time row on: blocks of time on given days. */
  planned?: boolean
  /** Turns the Reminders row on, offering these minutes before the due time (0 = at the due time); a custom date and time is always offered. */
  reminders?: number[]
  hideDue?: boolean
  /** Heading; `null` for none. */
  title?: ReactNode | null
  isReadOnly?: boolean
  /** Extra rows at the end (custom fields). */
  children?: ReactNode
  className?: string
}

const ROW = 'grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-3'
const SUB = 'col-start-2 flex min-w-0 flex-col gap-2'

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
const LABEL = 'text-sm text-muted'

let seq = 0
const newId = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`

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
  className = ROW,
  hideLabel,
}: {
  label: string
  value: string | null | undefined
  options: TaskPropertyOption[]
  onChange: (v: string | null) => void
  none?: string
  isReadOnly?: boolean
  className?: string
  hideLabel?: boolean
}) {
  const items = none ? [{ id: NONE, label: none }, ...options] : options
  return (
    <Select className={className} value={value ?? (none ? NONE : null)} onChange={(k) => onChange(k === NONE || k == null ? null : String(k))} isDisabled={isReadOnly}>
      <Label className={hideLabel ? 'sr-only' : LABEL}>{label}</Label>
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

function DateInput({ label, value, onChange, isReadOnly, className, hideLabel }: { label: string; value: DateValue | null; onChange: (d: DateValue | null) => void; isReadOnly?: boolean; className?: string; hideLabel?: boolean }) {
  const minute = value instanceof CalendarDateTime
  return (
    <DatePicker className={className} value={value} onChange={onChange} isReadOnly={isReadOnly} granularity={minute ? 'minute' : 'day'} hourCycle={24} aria-label={hideLabel ? label : undefined}>
      {!hideLabel && <Label className={LABEL}>{label}</Label>}
      <DateField.Group className="min-w-0">
        <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
        <DateField.Suffix>
          <DatePicker.Trigger>
            <DatePicker.TriggerIndicator />
          </DatePicker.Trigger>
        </DateField.Suffix>
      </DateField.Group>
      <DatePicker.Popover>
        <Calendar aria-label={label}>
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
  )
}

function TimeInput({ label, value, onChange, isReadOnly, className }: { label: string; value: Time | null; onChange: (t: Time | null) => void; isReadOnly?: boolean; className?: string }) {
  return (
    <TimeField className={className} aria-label={label} value={value} onChange={(t) => onChange(t as Time | null)} hourCycle={24} isReadOnly={isReadOnly}>
      <TimeField.Group>
        <TimeField.Input>{(segment) => <TimeField.Segment segment={segment} />}</TimeField.Input>
      </TimeField.Group>
    </TimeField>
  )
}

/** "15 min", "2 h", "1 day" in the kit's words. */
function useSpan() {
  const { t, number } = useKitI18n()
  return (m: number) =>
    m % 1440 === 0 ? t('countdown.days', { days: number(m / 1440) }) : m % 60 === 0 ? t('countdown.hours', { hours: number(m / 60) }) : t('countdown.minutes', { minutes: number(m) })
}

function RepeatRow({ value, onChange, presets, due, isReadOnly }: { value: TaskRepeat | null | undefined; onChange: (r: TaskRepeat | null) => void; presets: TaskRepeatPreset[]; due?: CalendarDate | null; isReadOnly?: boolean }) {
  const { t, number, date, locale } = useKitI18n()
  const [custom, setCustom] = useState(false)
  const preset = value ? (custom ? 'custom' : presetOf(value)) : null
  const names: Record<TaskRepeatPreset, string> = {
    daily: t('repeat.daily'),
    weekdays: t('repeat.weekdays'),
    weekly: t('repeat.weekly'),
    biweekly: t('repeat.biweekly'),
    monthly: t('repeat.monthly'),
    yearly: t('repeat.yearly'),
    custom: t('repeat.custom'),
  }
  const options = presets.map((p) => ({ id: p, label: names[p] }))
  if (preset && !presets.includes(preset)) options.push({ id: preset, label: names[preset] })
  const dayName = (d: number) => new Date(2024, 0, d).toLocaleDateString(locale, { weekday: 'short' }) // Jan 1, 2024 was a Monday.
  const n = value?.interval ?? 1
  const unit = value?.freq ?? 'week'
  const summary = value
    ? [
        n > 1 ? t(`repeat.every.${unit}`, { count: number(n) }) : t(({ day: 'repeat.daily', week: 'repeat.weekly', month: 'repeat.monthly', year: 'repeat.yearly' } as const)[unit]),
        unit === 'week' && value.weekdays?.length ? t('repeat.on', { days: value.weekdays.map(dayName).join(', ') }) : '',
        due ? t('repeat.next', { date: date(nextOccurrence(value, due).toDate(getLocalTimeZone()), { weekday: 'short', day: 'numeric', month: 'short' }) }) : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  return (
    <div className={ROW}>
      <PropSelect
        className="contents"
        label={t('task.repeat')}
        value={preset}
        options={options}
        none={t('task.noRepeat')}
        isReadOnly={isReadOnly}
        onChange={(p) => {
          setCustom(p === 'custom')
          onChange(p ? (p === 'custom' && value ? { ...value } : repeatFromPreset(p as TaskRepeatPreset, value?.from)) : null)
        }}
      />
      {value && (
        <div className={SUB}>
          {preset === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <NumberField aria-label={t('repeat.interval')} minValue={1} maxValue={99} value={n} onChange={(v) => Number.isFinite(v) && onChange({ ...value, interval: v > 1 ? Math.floor(v) : undefined })} isDisabled={isReadOnly} className="w-28">
                <NumberField.Group>
                  <NumberField.DecrementButton />
                  <NumberField.Input className="w-10" />
                  <NumberField.IncrementButton />
                </NumberField.Group>
              </NumberField>
              <PropSelect
                className="min-w-0 flex-1"
                hideLabel
                label={t('repeat.unit')}
                value={unit}
                options={(['day', 'week', 'month', 'year'] as const).map((u) => ({ id: u, label: t(`repeat.unit.${u}`) }))}
                onChange={(u) => u && onChange({ ...value, freq: u as TaskRepeat['freq'], weekdays: u === 'week' ? value.weekdays : undefined })}
                isReadOnly={isReadOnly}
              />
            </div>
          )}
          {preset === 'custom' && unit === 'week' && (
            <ToggleButtonGroup
              aria-label={t('repeat.weekdaysLabel')}
              size="sm"
              isDetached
              selectionMode="multiple"
              isDisabled={isReadOnly}
              selectedKeys={(value.weekdays ?? []).map(String)}
              onSelectionChange={(k) => {
                const days = [...k].map(Number).sort()
                onChange({ ...value, weekdays: days.length ? days : undefined })
              }}
              className="flex-wrap"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <ToggleButton key={d} id={String(d)} className="min-w-10 px-2">
                  {dayName(d)}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          )}
          <ToggleButtonGroup
            aria-label={t('repeat.basis')}
            size="sm"
            selectionMode="single"
            disallowEmptySelection
            isDisabled={isReadOnly}
            selectedKeys={[value.from ?? 'due']}
            onSelectionChange={(k) => {
              const from = [...k][0] as 'due' | 'completion'
              onChange(from === 'completion' ? { ...value, from } : (({ from: _f, ...r }) => r)(value))
            }}
          >
            <ToggleButton id="due">{t('repeat.fromDue')}</ToggleButton>
            <ToggleButton id="completion">
              <ToggleButtonGroup.Separator />
              {t('repeat.fromCompletion')}
            </ToggleButton>
          </ToggleButtonGroup>
          <p className="text-xs text-muted">{summary}</p>
        </div>
      )}
    </div>
  )
}

function PlannedRow({ value, onChange, due, isReadOnly }: { value: TaskTimeBlock[]; onChange: (v: TaskTimeBlock[]) => void; due?: CalendarDate | null; isReadOnly?: boolean }) {
  const { t, date, time } = useKitI18n()
  const [draft, setDraft] = useState<Omit<TaskTimeBlock, 'id'> | null>(null)
  const labelId = useId()
  const tz = getLocalTimeZone()
  const when = (b: Omit<TaskTimeBlock, 'id'>) =>
    `${date(b.date.toDate(tz), { weekday: 'short', day: 'numeric', month: 'short' })} · ${time(toCalendarDateTime(b.date, b.start).toDate(tz))}–${time(toCalendarDateTime(b.date, b.end).toDate(tz))}`
  const sorted = [...value].sort((a, b) => a.date.compare(b.date) || a.start.compare(b.start))
  const bad = draft != null && draft.end.compare(draft.start) <= 0
  const begin = () => {
    const n = now(tz)
    const start = new Time(Math.min(22, n.minute > 30 ? n.hour + 1 : n.hour), n.minute > 0 && n.minute <= 30 ? 30 : 0)
    setDraft({ date: due ?? today(tz), start, end: start.add({ hours: 1 }) })
  }
  return (
    <div className={`${ROW} items-start`}>
      <span className={`${LABEL} pt-1.5`} id={labelId}>
        {t('task.planned')}
      </span>
      <div className="flex min-w-0 flex-col gap-2" role="group" aria-labelledby={labelId}>
        {sorted.length > 0 && (
          <ul className="flex flex-col gap-1">
            {sorted.map((b) => (
              <li key={b.id} className="flex items-center gap-2 rounded-lg bg-default/40 px-2 py-1 text-sm">
                <Clock className="size-3.5 shrink-0 text-muted" aria-hidden />
                <span className="min-w-0 flex-1 truncate tabular-nums">{when(b)}</span>
                {!isReadOnly && (
                  <Button isIconOnly size="sm" variant="ghost" className="size-7 min-w-7" aria-label={t('task.removeItem', { item: when(b) })} onPress={() => onChange(value.filter((x) => x.id !== b.id))}>
                    <Xmark />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {draft ? (
          <div className="flex flex-col gap-2 rounded-lg border border-separator p-2">
            <DateInput label={t('task.date')} hideLabel value={draft.date} onChange={(d) => d && setDraft({ ...draft, date: d as CalendarDate })} />
            <div className="flex items-center gap-2">
              <TimeInput label={t('task.start')} value={draft.start} onChange={(s) => s && setDraft({ ...draft, start: s })} className="flex-1" />
              <span className="text-muted" aria-hidden>
                –
              </span>
              <TimeInput label={t('task.end')} value={draft.end} onChange={(e) => e && setDraft({ ...draft, end: e })} className="flex-1" />
            </div>
            {bad && (
              <p className="text-xs text-danger" role="alert">
                {t('task.endBeforeStart')}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onPress={() => setDraft(null)}>
                {t('task.cancel')}
              </Button>
              <Button
                size="sm"
                isDisabled={bad}
                onPress={() => {
                  onChange([...value, { id: newId('tb'), ...draft }])
                  setDraft(null)
                }}
              >
                {t('task.addShort')}
              </Button>
            </div>
          </div>
        ) : (
          !isReadOnly && (
            <Button size="sm" variant="ghost" className="self-start" onPress={begin}>
              <Plus />
              {t('task.addTime')}
            </Button>
          )
        )}
      </div>
    </div>
  )
}

function RemindersRow({ value, onChange, presets, due, dueTime, isReadOnly }: { value: TaskReminder[]; onChange: (v: TaskReminder[]) => void; presets: number[]; due?: CalendarDate | null; dueTime?: Time | null; isReadOnly?: boolean }) {
  const { t, date, time } = useKitI18n()
  const span = useSpan()
  const [custom, setCustom] = useState<CalendarDateTime | null>(null)
  const labelId = useId()
  const tz = getLocalTimeZone()
  const dueAt = due ? toCalendarDateTime(due, dueTime ?? new Time(9)) : null
  const label = (r: TaskReminder) => `${date(r.at.toDate(tz), { weekday: 'short', day: 'numeric', month: 'short' })} ${time(r.at.toDate(tz))}`
  const sorted = [...value].sort((a, b) => a.at.compare(b.at))
  const [mounted] = useState(() => Date.now())
  const past = (r: TaskReminder) => r.at.toDate(tz).getTime() < mounted
  const add = (r: Omit<TaskReminder, 'id'>) => !value.some((x) => x.at.compare(r.at) === 0) && onChange([...value, { id: newId('rm'), ...r }])
  const options = [
    ...(dueAt ? presets.map((m) => ({ id: String(m), label: m === 0 ? t('task.atDue') : t('task.before', { span: span(m) }) })) : []),
    { id: 'custom', label: t('task.reminderCustom') },
  ]
  return (
    <div className={`${ROW} items-start`}>
      <span className={`${LABEL} pt-1.5`} id={labelId}>
        {t('task.reminders')}
      </span>
      <div className="flex min-w-0 flex-col gap-2" role="group" aria-labelledby={labelId}>
        {sorted.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {sorted.map((r) => (
              <li key={r.id} className={`flex items-center gap-1 rounded-full bg-default/50 py-0.5 ps-2 pe-0.5 text-xs tabular-nums ${past(r) ? 'text-muted line-through' : ''}`}>
                <Bell className="size-3 shrink-0" aria-hidden />
                <span>{r.before != null ? `${label(r)} (${r.before === 0 ? t('task.atDue') : t('task.before', { span: span(r.before) })})` : label(r)}</span>
                {!isReadOnly && (
                  <Button isIconOnly size="sm" variant="ghost" className="size-6 min-w-6 rounded-full" aria-label={t('task.removeItem', { item: label(r) })} onPress={() => onChange(value.filter((x) => x.id !== r.id))}>
                    <Xmark className="size-3" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {!isReadOnly && (
          <Select
            aria-label={t('task.addReminder')}
            placeholder={t('task.addReminder')}
            value={null}
            onChange={(k) => {
              if (k == null) return
              if (k === 'custom') return setCustom(dueAt ?? toCalendarDateTime(today(tz), new Time(9)))
              const m = Number(k)
              if (dueAt) add({ at: dueAt.subtract({ minutes: m }), before: m })
            }}
          >
            <Select.Trigger className="min-w-0">
              <Select.Value>{() => <span className="flex items-center gap-2 text-muted"><Plus className="size-4" aria-hidden />{t('task.addReminder')}</span>}</Select.Value>
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {options.map((o) => (
                  <ListBox.Item key={o.id} id={o.id} textValue={o.label}>
                    {o.label}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        )}
        {!dueAt && !isReadOnly && presets.length > 0 && <p className="text-xs text-muted">{t('task.reminderNeedsDue')}</p>}
        {custom && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-separator p-2">
            <DateInput label={t('task.reminderAt')} hideLabel value={custom} onChange={(d) => d && setCustom(d as CalendarDateTime)} className="min-w-0 flex-1" />
            <Button size="sm" variant="ghost" onPress={() => setCustom(null)}>
              {t('task.cancel')}
            </Button>
            <Button
              size="sm"
              onPress={() => {
                add({ at: custom })
                setCustom(null)
              }}
            >
              {t('task.addShort')}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * The properties of one task in a side panel or drawer (Linear / Todoist / Notion property list): status, priority,
 * assignee, due date and time, repeat, project, colour, labels, estimate, planned time and reminders, each edited in
 * place. Rows appear only for the options you pass.
 */
export function TaskProperties({
  value,
  onChange,
  statuses,
  priorities,
  people,
  projects,
  labels,
  estimates,
  colors,
  withTime,
  repeats,
  planned,
  reminders,
  hideDue,
  title,
  isReadOnly,
  children,
  className,
  ...rest
}: TaskPropertiesProps) {
  const { t, number } = useKitI18n()
  const chosen = new Set(value.labels ?? [])
  const colorId = useId()
  return (
    <section {...rest} aria-label={typeof title === 'string' ? title : t('task.properties')} className={['flex flex-col gap-3', className].filter(Boolean).join(' ')}>
      {title !== null && <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">{title ?? t('task.properties')}</h3>}
      {statuses && <PropSelect label={t('task.status')} value={value.status} options={statuses} onChange={(v) => v && onChange({ status: v })} isReadOnly={isReadOnly} />}
      {priorities && <PropSelect label={t('task.priority')} value={value.priority} options={priorities} onChange={(v) => v && onChange({ priority: v })} isReadOnly={isReadOnly} />}
      {people && <PropSelect label={t('task.assignee')} value={value.assignee} options={people} none={t('task.unassigned')} onChange={(v) => onChange({ assignee: v })} isReadOnly={isReadOnly} />}
      {!hideDue && (
        <div className="flex items-end gap-1">
          <DateInput label={t('task.due')} className={`${ROW} flex-1`} value={value.due ?? null} onChange={(d) => onChange({ due: (d as CalendarDate | null) ?? null })} isReadOnly={isReadOnly} />
          {withTime && <TimeInput label={t('task.dueTime')} className="w-24 shrink-0" value={value.dueTime ?? null} onChange={(tm) => onChange({ dueTime: tm })} isReadOnly={isReadOnly} />}
          {(value.due || value.dueTime) && !isReadOnly && (
            <Button isIconOnly size="sm" variant="ghost" aria-label={t('task.clearDate')} onPress={() => onChange(withTime ? { due: null, dueTime: null } : { due: null })}>
              <Xmark />
            </Button>
          )}
        </div>
      )}
      {repeats && <RepeatRow value={value.repeat} onChange={(r) => onChange({ repeat: r })} presets={repeats === true ? REPEAT_PRESETS : repeats} due={value.due} isReadOnly={isReadOnly} />}
      {projects && <PropSelect label={t('task.project')} value={value.project} options={projects} none={t('task.none')} onChange={(v) => onChange({ project: v })} isReadOnly={isReadOnly} />}
      {colors && (
        <div className={ROW}>
          <span className={LABEL} id={colorId}>
            {t('task.color')}
          </span>
          <ToggleButtonGroup
            aria-labelledby={colorId}
            size="sm"
            isDetached
            selectionMode="single"
            isDisabled={isReadOnly}
            selectedKeys={[value.color ?? NONE]}
            onSelectionChange={(k) => {
              const id = [...k][0]
              onChange({ color: id == null || id === NONE ? null : String(id) })
            }}
            className="flex-wrap gap-1"
          >
            <ToggleButton id={NONE} isIconOnly aria-label={t('task.noColor')} className="size-6 min-w-6 rounded-full data-[selected=true]:ring-2 data-[selected=true]:ring-foreground/70">
              <span className="size-3.5 rounded-full border border-dashed border-muted" aria-hidden />
            </ToggleButton>
            {colors.map((c) => (
              <ToggleButton key={c.id} id={c.id} isIconOnly aria-label={c.label} className="size-6 min-w-6 rounded-full data-[selected=true]:ring-2 data-[selected=true]:ring-foreground/70">
                <span className="size-3.5 rounded-full" style={{ background: c.color }} aria-hidden />
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </div>
      )}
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
      {planned && <PlannedRow value={value.planned ?? []} onChange={(p) => onChange({ planned: p })} due={value.due} isReadOnly={isReadOnly} />}
      {reminders && <RemindersRow value={value.reminders ?? []} onChange={(r) => onChange({ reminders: r })} presets={reminders} due={value.due} dueTime={value.dueTime} isReadOnly={isReadOnly} />}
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
