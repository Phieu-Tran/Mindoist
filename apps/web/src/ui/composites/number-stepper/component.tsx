'use client'

import { useState, type ReactNode } from 'react'
import { Description, FieldError, Label, NumberField } from '@heroui/react'
import { Minus, Plus } from '@gravity-ui/icons'
import { tv } from 'tailwind-variants'
import type { DomProps } from '../_dom/dom'
import { NumberValue } from '../number-value/component'

const stepper = tv({
  slots: {
    group: 'inline-flex h-auto w-auto items-center gap-1 rounded-full border-0 bg-default p-1 shadow-none',
    button:
      'flex shrink-0 items-center justify-center rounded-full border-0 bg-surface text-foreground shadow-surface transition-transform outline-none data-[pressed=true]:scale-95 data-[disabled=true]:opacity-40 data-[disabled=true]:shadow-none data-[focus-visible=true]:ring-2 data-[focus-visible=true]:ring-focus motion-reduce:transition-none',
    value: 'relative grid place-items-center px-1 font-semibold tabular-nums',
  },
  variants: {
    size: {
      sm: { button: 'size-7 [&>svg]:size-3.5', value: 'min-w-8 text-sm' },
      md: { button: 'size-9 [&>svg]:size-4', value: 'min-w-10 text-base' },
      lg: { button: 'size-11 [&>svg]:size-5', value: 'min-w-14 text-xl' },
    },
  },
  defaultVariants: { size: 'md' },
})

export interface NumberStepperProps extends DomProps {
  value?: number
  defaultValue?: number
  onChange?: (value: number) => void
  minValue?: number
  maxValue?: number
  step?: number
  /** How the number is written: { style: 'currency', currency: 'USD' }, a unit… */
  formatOptions?: Intl.NumberFormatOptions
  /** Visible label; or give `aria-label`. */
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  /** A word after the number, outside the field: "seats", "replicas". */
  unit?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  isDisabled?: boolean
  isReadOnly?: boolean
  isInvalid?: boolean
  name?: string
  className?: string
  /** Mindoist: attributes on the input, such as `data-testid`. */
  inputProps?: Record<`data-${string}`, string>
}

/**
 * A count changed with large − and + buttons (HeroUI Pro Number Stepper, quantity steppers in shops): seats,
 * replicas, quantities. The number rolls to its new value; press to type one. A React Aria NumberField underneath:
 * arrows and Page Up / Down step, Home / End jump to the limits, holding a button repeats, the limits disable a button.
 */
export function NumberStepper({ value, defaultValue, onChange, minValue, maxValue, step = 1, formatOptions, label, description, errorMessage, unit, size, isDisabled, isReadOnly, isInvalid, name, className, inputProps, ...rest }: NumberStepperProps) {
  const s = stepper({ size })
  const [own, setOwn] = useState(defaultValue ?? minValue ?? 0)
  const current = value ?? own
  const [typing, setTyping] = useState(false)
  return (
    <NumberField
      {...rest}
      value={value}
      defaultValue={defaultValue ?? (value === undefined ? (minValue ?? 0) : undefined)}
      onChange={(v) => {
        if (v === undefined || Number.isNaN(v)) return
        if (value === undefined) setOwn(v)
        onChange?.(v)
      }}
      minValue={minValue}
      maxValue={maxValue}
      step={step}
      formatOptions={formatOptions}
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      isInvalid={isInvalid}
      name={name}
      className={['inline-flex w-auto flex-col items-start gap-1', className].filter(Boolean).join(' ')}
    >
      {label && <Label>{label}</Label>}
      <div className="flex items-center gap-2">
        <NumberField.Group className={s.group()}>
          <NumberField.DecrementButton className={s.button()}>
            <Minus />
          </NumberField.DecrementButton>
          {/* The rolling number is what you see; the real input sits on top and shows its text only while you type. */}
          <span className={s.value()}>
            <NumberValue value={current} format={formatOptions} aria-hidden className={typing ? 'invisible' : ''} />
            <NumberField.Input
              {...inputProps}
              onFocus={() => setTyping(true)}
              onBlur={() => setTyping(false)}
              className={`absolute inset-0 h-full w-full min-w-0 border-0 bg-transparent p-0 text-center font-[inherit] shadow-none outline-none ${typing ? 'text-foreground' : 'text-transparent caret-transparent'}`}
            />
          </span>
          <NumberField.IncrementButton className={s.button()}>
            <Plus />
          </NumberField.IncrementButton>
        </NumberField.Group>
        {unit && <span className="text-sm text-muted">{unit}</span>}
      </div>
      {description && <Description>{description}</Description>}
      {errorMessage && <FieldError>{errorMessage}</FieldError>}
    </NumberField>
  )
}
