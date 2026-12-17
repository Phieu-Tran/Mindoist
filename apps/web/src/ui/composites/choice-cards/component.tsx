'use client'

import type { ReactNode } from 'react'
import { Checkbox, CheckboxGroup, Description, FieldError, Label, Radio, RadioGroup } from '@heroui/react'
import type { DomProps } from '../_dom/dom'

export interface ChoiceCardOption {
  id: string
  title: ReactNode
  /** A line or two under the title. */
  description?: ReactNode
  /** Icon or logo at the start of the card (or on top with `layout="tile"`). */
  icon?: ReactNode
  /** Extra at the bottom or end: a price, a badge, "Recommended". */
  meta?: ReactNode
  isDisabled?: boolean
}

interface ChoiceCardsBase extends DomProps {
  options: ChoiceCardOption[]
  /** Visible label of the group; or give `aria-label`. */
  label?: ReactNode
  description?: ReactNode
  /** Shown under the cards while `isInvalid`. */
  errorMessage?: ReactNode
  isInvalid?: boolean
  isRequired?: boolean
  isDisabled?: boolean
  name?: string
  /** Cards per row on wide screens (1 on phones). */
  columns?: 1 | 2 | 3 | 4
  /** `row`: icon beside the text (default). `tile`: icon above the text, for short choices in a grid. */
  layout?: 'row' | 'tile'
  /** The radio or check in the top end corner; `none` lets the outline alone mark the pick. */
  indicator?: 'control' | 'none'
  className?: string
}

const COLS = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' }
// Mindoist: short `tile` choices (theme, density) keep up to 3 per row on phones instead of stacking.
const TILE_COLS = { 1: '', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-2 lg:grid-cols-4' }
const cols = (columns: 1 | 2 | 3 | 4, layout: 'row' | 'tile') => (layout === 'tile' ? TILE_COLS : COLS)[columns]

// The card is the control's clickable content; selection shows as an accent outline and tint, not colour alone (the control ticks).
const CARD =
  'relative flex h-full w-full items-start gap-3 rounded-2xl border border-border bg-surface p-4 text-start transition-colors motion-reduce:transition-none ' +
  'data-[selected=true]:border-accent data-[selected=true]:bg-accent-soft data-[focus-visible=true]:ring-2 data-[focus-visible=true]:ring-focus ' +
  'data-[hovered=true]:border-border-secondary data-[disabled=true]:opacity-50'

function Body({ o, layout, indicator }: { o: ChoiceCardOption; layout: 'row' | 'tile'; indicator: boolean }) {
  return (
    <span className={`flex min-w-0 flex-1 gap-3 ${layout === 'tile' ? 'flex-col' : 'items-start'} ${indicator ? 'pe-6' : ''}`}>
      {o.icon && (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-default text-foreground [&>svg]:size-5" aria-hidden>
          {o.icon}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-medium">{o.title}</span>
        {o.description && <span className="text-xs text-muted">{o.description}</span>}
        {o.meta && <span className="mt-2 text-sm font-semibold">{o.meta}</span>}
      </span>
    </span>
  )
}

export interface RadioCardGroupProps extends ChoiceCardsBase {
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
}

/**
 * Pick one of a few options shown as cards (HeroUI Pro Radio Button Group, Tailwind Plus radio cards): a plan, a data
 * region, a delivery or payment method. A RadioGroup underneath: arrow keys move, one tab stop, a form value.
 */
export function RadioCardGroup({ options, value, defaultValue, onChange, label, description, errorMessage, isInvalid, isRequired, isDisabled, name, columns = 1, layout = 'row', indicator = 'control', className, ...rest }: RadioCardGroupProps) {
  return (
    <RadioGroup {...rest} value={value} defaultValue={defaultValue} onChange={(v) => onChange?.(v)} isInvalid={isInvalid} isRequired={isRequired} isDisabled={isDisabled} name={name} className={['w-full gap-2', className].filter(Boolean).join(' ')}>
      {label && <Label>{label}</Label>}
      {description && <Description>{description}</Description>}
      <div className={`grid gap-2 ${cols(columns, layout)}`}>
        {options.map((o) => (
          <Radio key={o.id} value={o.id} isDisabled={o.isDisabled} className="mt-0 h-full">
            <Radio.Content className={CARD}>
              {indicator === 'control' && (
                <Radio.Control className="absolute end-3 top-3">
                  <Radio.Indicator />
                </Radio.Control>
              )}
              <Body o={o} layout={layout} indicator={indicator === 'control'} />
            </Radio.Content>
          </Radio>
        ))}
      </div>
      {errorMessage && <FieldError>{errorMessage}</FieldError>}
    </RadioGroup>
  )
}

export interface CheckboxCardGroupProps extends ChoiceCardsBase {
  value?: string[]
  defaultValue?: string[]
  onChange?: (ids: string[]) => void
}

/**
 * Pick several options shown as cards (HeroUI Pro Checkbox Button Group): data sources to connect, exporters to
 * install, add-ons, notification channels. A CheckboxGroup underneath, so it validates and submits like one.
 */
export function CheckboxCardGroup({ options, value, defaultValue, onChange, label, description, errorMessage, isInvalid, isRequired, isDisabled, name, columns = 2, layout = 'row', indicator = 'control', className, ...rest }: CheckboxCardGroupProps) {
  return (
    <CheckboxGroup {...rest} value={value} defaultValue={defaultValue} onChange={(v) => onChange?.(v)} isInvalid={isInvalid} isRequired={isRequired} isDisabled={isDisabled} name={name} className={['w-full gap-2', className].filter(Boolean).join(' ')}>
      {label && <Label>{label}</Label>}
      {description && <Description>{description}</Description>}
      <div className={`grid gap-2 ${cols(columns, layout)}`}>
        {options.map((o) => (
          <Checkbox key={o.id} value={o.id} isDisabled={o.isDisabled} className="mt-0 h-full">
            <Checkbox.Content className={CARD}>
              {indicator === 'control' && (
                <Checkbox.Control className="absolute end-3 top-3">
                  <Checkbox.Indicator />
                </Checkbox.Control>
              )}
              <Body o={o} layout={layout} indicator={indicator === 'control'} />
            </Checkbox.Content>
          </Checkbox>
        ))}
      </div>
      {errorMessage && <FieldError>{errorMessage}</FieldError>}
    </CheckboxGroup>
  )
}
