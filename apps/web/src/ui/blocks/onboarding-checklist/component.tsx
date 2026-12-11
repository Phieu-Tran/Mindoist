'use client'

import type { ReactNode } from 'react'
import { Button, Card, Checkbox, Label, ProgressBar } from '@heroui/react'
import { Xmark } from '@gravity-ui/icons'
import type { DomProps } from '../../composites/_dom/dom'
import { useKitI18n } from '../../composites/_i18n/i18n'

export interface ChecklistStep {
  id: string
  label: string
  description?: string
  done?: boolean
  /** The button that does the step: "Invite", "Connect". */
  action?: { label: string; onPress: () => void }
}

export interface OnboardingChecklistProps extends DomProps {
  title?: string
  steps: ChecklistStep[]
  /** Tick or untick a step by hand. */
  onToggle?: (id: string, done: boolean) => void
  /** A button in the header, e.g. "Take the tour". */
  headerAction?: ReactNode
  /** Hide the card; offered once everything is done, or always with `alwaysDismissible`. */
  onDismiss?: () => void
  alwaysDismissible?: boolean
  /** Shown when every step is done. */
  doneText?: ReactNode
  className?: string
}

/** First-run checklist on a dashboard: progress, steps with the button that does each one, and a way to hide it when done (Linear / Vercel-style getting started). */
export function OnboardingChecklist({ title: titleIn, steps, onToggle, headerAction, onDismiss, alwaysDismissible, doneText: doneTextIn, className, ...rest }: OnboardingChecklistProps) {
  const { t } = useKitI18n()
  const title = titleIn ?? t('onboarding.title')
  const doneText = doneTextIn ?? t('onboarding.done')
  const done = steps.filter((s) => s.done).length
  const complete = done === steps.length
  return (
    <Card {...rest} className={['w-full', className].filter(Boolean).join(' ')}>
      <Card.Header className="flex-row items-start justify-between gap-2">
        <div>
          <Card.Title>{title}</Card.Title>
          <Card.Description>{complete ? doneText : `${done} of ${steps.length} steps complete`}</Card.Description>
        </div>
        <div className="flex items-center gap-1">
          {headerAction}
          {onDismiss && (complete || alwaysDismissible) && (
            <Button isIconOnly size="sm" variant="ghost" aria-label={t('onboarding.hide', { title: String(title) })} onPress={onDismiss}>
              <Xmark />
            </Button>
          )}
        </div>
      </Card.Header>
      <Card.Content className="flex flex-col gap-4">
        <ProgressBar aria-label={`${title} progress`} size="sm" value={done} maxValue={steps.length} color={complete ? 'success' : 'accent'}>
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
        <ul className="flex flex-col gap-3">
          {steps.map((s) => (
            <li key={s.id} className="flex items-start justify-between gap-3">
              <Checkbox isSelected={Boolean(s.done)} onChange={(v) => onToggle?.(s.id, v)} isReadOnly={!onToggle} className="min-w-0">
                <Checkbox.Content>
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                  <span className="flex flex-col">
                    <Label className={s.done ? 'text-default line-through' : undefined}>{s.label}</Label>
                    {s.description && !s.done && <span className="text-xs text-default">{s.description}</span>}
                  </span>
                </Checkbox.Content>
              </Checkbox>
              {s.action && !s.done && (
                <Button size="sm" variant="secondary" className="shrink-0" onPress={s.action.onPress}>
                  {s.action.label}
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card.Content>
    </Card>
  )
}
