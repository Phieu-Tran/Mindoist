'use client'

import type { ReactNode } from 'react'
import { Button, Card } from '@heroui/react'
import { Steps } from '../../composites/steps/component'
import type { DomProps } from '../../composites/_dom/dom'
import { useKitI18n } from '../../composites/_i18n/i18n'

export interface WizardStep {
  title: string
  description?: string
}

export interface WizardProps extends DomProps {
  /** Names the progress indicator: "Checkout progress". */
  'aria-label': string
  steps: (string | WizardStep)[]
  /** Index of the step being shown (0-based). */
  current: number
  /** The fields of the current step. */
  children: ReactNode
  onBack?: () => void
  onNext?: () => void
  backLabel?: string
  /** Defaults to "Continue", and "Finish" on the last step. */
  nextLabel?: string
  isNextDisabled?: boolean
  /** Make Next submit this form (by id) instead of calling onNext: the form validates, then moves on. */
  nextFormId?: string
  /** Extra buttons before Next, e.g. "Skip". */
  extra?: ReactNode
  /** Heading of the card; defaults to the step title. */
  heading?: ReactNode
  className?: string
}

const asStep = (s: string | WizardStep): WizardStep => (typeof s === 'string' ? { title: s } : s)

/** A multi-step flow: progress steps, the current step in a card, Back / Continue (Tabler wizard, Tailwind Plus step forms). */
export function Wizard({ 'aria-label': ariaLabel, steps, current, children, onBack, onNext, backLabel, nextLabel, isNextDisabled, nextFormId, extra, heading, className, ...rest }: WizardProps) {
  const { t } = useKitI18n()
  const items = steps.map(asStep)
  const last = current >= items.length - 1
  return (
    <div {...rest} className={['flex w-full flex-col gap-6', className].filter(Boolean).join(' ')}>
      <Steps aria-label={ariaLabel} current={current} items={items} />
      <Card>
        <Card.Header>
          <Card.Title>{heading ?? items[current]?.title}</Card.Title>
          {items[current]?.description && <Card.Description>{items[current].description}</Card.Description>}
        </Card.Header>
        <Card.Content className="flex flex-col gap-5">{children}</Card.Content>
        <Card.Footer className="justify-between gap-2">
          <Button variant="secondary" isDisabled={!onBack} onPress={onBack}>
            {backLabel ?? t('step.back')}
          </Button>
          <span className="flex flex-wrap gap-2">
            {extra}
            {/* A fresh button per step: otherwise the press that leaves one step can land on the next step's submit button. */}
            <Button key={current} type={nextFormId ? 'submit' : 'button'} form={nextFormId} isDisabled={isNextDisabled} onPress={nextFormId ? undefined : onNext}>
              {nextLabel ?? (last ? t('step.finish') : t('step.continue'))}
            </Button>
          </span>
        </Card.Footer>
      </Card>
    </div>
  )
}
