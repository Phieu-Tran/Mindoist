'use client'

import { createContext, useContext, useId, type ReactNode } from 'react'
import { Description, Label, Link, ListBox, Select, Slider, Switch } from '@heroui/react'
import { ChevronRight } from '@gravity-ui/icons'
import type { DomProps } from '../_dom/dom'

type CellVariant = 'default' | 'secondary'
const GroupCtx = createContext<{ inGroup: boolean }>({ inGroup: false })

export interface CellGroupProps extends DomProps {
  /** Small heading above the group ("Display", "Notifications"). */
  title?: ReactNode
  /** A note under the group: what the settings affect. */
  description?: ReactNode
  /** `default` is a raised surface (on the page background); `secondary` a quiet fill (inside a card). */
  variant?: CellVariant
  children: ReactNode
  className?: string
}

const GROUP: Record<CellVariant, string> = {
  default: 'bg-surface shadow-surface',
  secondary: 'bg-surface-secondary',
}

/**
 * A grouped list of settings rows (iOS Settings, HeroUI Pro cells): rows share one rounded surface and are split by
 * hairlines, with an optional heading above and a note below. Put Cell, CellSwitch, CellSelect and CellSlider inside.
 */
export function CellGroup({ title, description, variant = 'default', children, className, ...rest }: CellGroupProps) {
  const id = useId()
  return (
    <section {...rest} aria-labelledby={title ? `${id}-t` : rest['aria-labelledby']} className={['flex w-full flex-col gap-1.5', className].filter(Boolean).join(' ')}>
      {title && (
        <h3 id={`${id}-t`} className="px-4 text-xs font-medium tracking-wide text-muted">
          {title}
        </h3>
      )}
      <GroupCtx.Provider value={{ inGroup: true }}>
        <div className={`flex flex-col divide-y divide-separator overflow-hidden rounded-2xl ${GROUP[variant]}`}>{children}</div>
      </GroupCtx.Provider>
      {description && <p className="px-4 text-xs text-muted">{description}</p>}
    </section>
  )
}

/** Row padding, plus a rounded surface of its own when a cell is used outside a CellGroup. */
function useRowClass(variant: CellVariant = 'default') {
  const { inGroup } = useContext(GroupCtx)
  return `relative flex w-full items-center gap-3 px-4 py-3 text-start ${inGroup ? '' : `rounded-2xl ${GROUP[variant]}`}`
}

function Icon({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-default text-muted [&>svg]:size-4" aria-hidden>
      {children}
    </span>
  )
}

interface CellBase extends DomProps {
  /** Leading icon in a small tile. */
  icon?: ReactNode
  label: ReactNode
  /** One line under the label. */
  description?: ReactNode
  /** Look when the cell stands alone; inside a CellGroup the group draws the surface. */
  variant?: CellVariant
  isDisabled?: boolean
  className?: string
}

export interface CellProps extends CellBase {
  /** Text at the end, in the muted colour: the current value of a setting that opens elsewhere. */
  value?: ReactNode
  /** A control or badge at the end instead of `value`. */
  children?: ReactNode
  /** The row is a link (a chevron shows). */
  href?: string
  /** The row is a button: open a sub-page, a drawer or a modal (a chevron shows). */
  onPress?: () => void
}

/**
 * One row: icon, label and description at the start, a value or control at the end. With `href` or `onPress` the whole
 * row is one link or button with a chevron (drill-in to a sub-page).
 */
export function Cell({ icon, label, description, value, children, href, onPress, variant, isDisabled, className, ...rest }: CellProps) {
  const row = useRowClass(variant)
  const pressable = Boolean(href || onPress)
  const text = (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="truncate text-sm font-medium">{label}</span>
      {description && <span className="truncate text-xs text-muted">{description}</span>}
    </span>
  )
  const end = (
    <>
      {value !== undefined && <span className="shrink-0 text-sm text-muted">{value}</span>}
      {children}
      {pressable && <ChevronRight className="size-4 shrink-0 text-muted rtl:rotate-180" aria-hidden />}
    </>
  )
  const cls = [row, pressable && 'cursor-pointer outline-none transition-colors hover:bg-default/60 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset', isDisabled && 'pointer-events-none opacity-50', className].filter(Boolean).join(' ')
  if (href)
    return (
      <Link {...rest} href={href} isDisabled={isDisabled} className={`text-inherit no-underline hover:no-underline ${cls}`}>
        <Icon>{icon}</Icon>
        {text}
        {end}
      </Link>
    )
  if (onPress)
    return (
      <button {...rest} type="button" onClick={onPress} disabled={isDisabled} className={cls}>
        <Icon>{icon}</Icon>
        {text}
        {end}
      </button>
    )
  return (
    <div {...rest} className={cls}>
      <Icon>{icon}</Icon>
      {text}
      {end}
    </div>
  )
}

export interface CellSwitchProps extends CellBase {
  isSelected?: boolean
  defaultSelected?: boolean
  onChange?: (on: boolean) => void
  name?: string
}

/** A setting that is on or off; the whole row toggles (label and description are the switch's own label). */
export function CellSwitch({ icon, label, description, variant, isSelected, defaultSelected, onChange, isDisabled, name, className, ...rest }: CellSwitchProps) {
  const row = useRowClass(variant)
  return (
    <Switch {...rest} isSelected={isSelected} defaultSelected={defaultSelected} onChange={onChange} isDisabled={isDisabled} name={name} className={[row, 'cursor-pointer data-[focus-visible=true]:ring-2 data-[focus-visible=true]:ring-focus data-[focus-visible=true]:ring-inset', className].filter(Boolean).join(' ')}>
      <Switch.Content className="flex w-full items-center gap-3">
        <Icon>{icon}</Icon>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-medium">{label}</span>
          {description && <span className="text-xs text-muted">{description}</span>}
        </span>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
      </Switch.Content>
    </Switch>
  )
}

export interface CellOption {
  id: string
  label: string
  description?: string
}

export interface CellSelectProps extends CellBase {
  options: CellOption[]
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
  name?: string
  /** Text when nothing is picked. */
  placeholder?: string
}

/**
 * A choice from a short list, shown as a row with the current value and a chevron at the end; the list opens under it.
 * The whole row opens the list.
 */
export function CellSelect({ icon, label, description, variant, options, value, defaultValue, onChange, isDisabled, name, placeholder, className, ...rest }: CellSelectProps) {
  const row = useRowClass(variant)
  return (
    <Select
      {...rest}
      value={value}
      defaultValue={defaultValue}
      onChange={(k) => k !== null && onChange?.(String(k))}
      isDisabled={isDisabled}
      name={name}
      placeholder={placeholder}
      className={[row, 'flex-row gap-3', className].filter(Boolean).join(' ')}
    >
      <Icon>{icon}</Icon>
      <span className="flex min-w-0 flex-1 flex-col">
        <Label className="text-sm font-medium">{label}</Label>
        {description && <Description className="text-xs">{description}</Description>}
      </span>
      {/* The trigger stretches over the whole row, so a press anywhere opens the list. */}
      <Select.Trigger className="static min-h-0 max-w-[55%] shrink-0 items-center gap-1 border-0 bg-transparent p-0 text-sm text-muted shadow-none after:absolute after:inset-0 after:content-[''] hover:bg-transparent data-[hovered=true]:bg-transparent data-[focus-visible=true]:bg-transparent data-[focus-visible=true]:after:rounded-[inherit] data-[focus-visible=true]:after:ring-2 data-[focus-visible=true]:after:ring-focus data-[focus-visible=true]:after:ring-inset">
        <Select.Value className="truncate text-end text-sm text-muted" />
        <Select.Indicator className="static my-0 size-4" />
      </Select.Trigger>
      <Select.Popover placement="bottom end" className="min-w-48">
        <ListBox>
          {options.map((o) => (
            <ListBox.Item key={o.id} id={o.id} textValue={o.label}>
              {o.description ? (
                <span className="flex flex-col">
                  <Label>{o.label}</Label>
                  <Description>{o.description}</Description>
                </span>
              ) : (
                o.label
              )}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  )
}

export interface CellSliderProps extends CellBase {
  value?: number
  defaultValue?: number
  onChange?: (v: number) => void
  /** Called once when the user lets go: save here rather than on every step. */
  onChangeEnd?: (v: number) => void
  minValue?: number
  maxValue?: number
  step?: number
  /** How the value is written at the end of the row: { style: 'percent' }, { style: 'unit', unit: 'megabyte' }… */
  formatOptions?: Intl.NumberFormatOptions
  name?: string
}

/**
 * A number on a range as a whole row (HeroUI Pro Cell Slider, the brightness row in iOS): the row is the track, its
 * fill grows from the start, label and value sit on top. Drag anywhere on the row; arrows, Page Up / Down, Home / End.
 */
export function CellSlider({ icon, label, description, variant, value, defaultValue, onChange, onChangeEnd, minValue = 0, maxValue = 100, step = 1, formatOptions, isDisabled, className, ...rest }: CellSliderProps) {
  const row = useRowClass(variant)
  return (
    <Slider
      {...rest}
      value={value}
      defaultValue={defaultValue}
      onChange={(v) => onChange?.(Array.isArray(v) ? v[0] : v)}
      onChangeEnd={(v) => onChangeEnd?.(Array.isArray(v) ? v[0] : v)}
      minValue={minValue}
      maxValue={maxValue}
      step={step}
      formatOptions={formatOptions}
      isDisabled={isDisabled}
      className={[row, 'isolate flex-row gap-3 overflow-hidden', className].filter(Boolean).join(' ')}
    >
      <span className="pointer-events-none z-10 empty:hidden">
        <Icon>{icon}</Icon>
      </span>
      <span className="pointer-events-none z-10 flex min-w-0 flex-1 flex-col">
        <Label className="text-sm font-medium">{label}</Label>
        {description && <span className="text-xs text-muted">{description}</span>}
      </span>
      <Slider.Output className="pointer-events-none z-10 shrink-0 text-sm text-muted tabular-nums" />
      {/* The track covers the row: its fill is a soft accent wash, its thumb a thin bar at the edge of the fill. */}
      <Slider.Track className="absolute! inset-0 h-auto rounded-none border-0 bg-transparent">
        <Slider.Fill className="rounded-none bg-accent-soft" />
        <Slider.Thumb className="w-4 bg-transparent after:h-6 after:w-1 after:rounded-full after:bg-accent after:shadow-none" />
      </Slider.Track>
    </Slider>
  )
}
