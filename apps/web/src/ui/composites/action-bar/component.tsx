'use client'

import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Button, Separator, Toolbar } from '@heroui/react'
import { Xmark } from '@gravity-ui/icons'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export interface ActionBarProps extends DomProps {
  /** Shown while true (slides up), hidden when false (slides away). Usually `selectedIds.length > 0`. */
  isOpen: boolean
  /** How many items are selected: shown as "3 selected" and announced to screen readers when it changes. */
  count?: number
  /** Your own text instead of "{count} selected". */
  label?: ReactNode
  /** The actions: Buttons, a Dropdown, a Popconfirm. Wrap a button's text in `<span data-label>` to hide it on phones. */
  children: ReactNode
  /** Clear the selection: an × button at the end, and Escape while focus is in the bar. */
  onClear?: () => void
  /** Name of the toolbar; default "Actions for the selection". */
  'aria-label'?: string
  /** `fixed` floats at the bottom centre of the window (default); `absolute` at the bottom of the nearest positioned parent. */
  position?: 'fixed' | 'absolute'
  className?: string
}

const reducedMotion = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/**
 * A floating bar of actions for the current selection (HeroUI Pro Action Bar, Gmail / Linear bulk bar): it slides up
 * at the bottom centre while items are selected, so the actions stay in reach however far the list scrolls. It is a
 * toolbar (arrow keys move between its buttons), says how many items are selected, and Escape or × clears them.
 */
export function ActionBar({ isOpen, count, label, children, onClear, 'aria-label': ariaLabel, position = 'fixed', className, style, ...rest }: ActionBarProps) {
  const { t, number } = useKitI18n()
  // Stay mounted while sliding away; `shown` drives the transition one frame after mounting.
  const [mounted, setMounted] = useState(isOpen)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (isOpen) {
      setMounted(true)
      let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setShown(true))))
      return () => cancelAnimationFrame(id)
    }
    setShown(false)
    if (reducedMotion()) setMounted(false)
    else {
      const id = window.setTimeout(() => setMounted(false), 220)
      return () => window.clearTimeout(id)
    }
  }, [isOpen])
  const text = label ?? (count !== undefined ? t('table.selected', { count: number(count) }) : null)
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && onClear) {
      e.stopPropagation()
      onClear()
    }
  }
  return (
    <>
      {/* Always in the page, so the count is announced when the bar appears and when it changes. */}
      <span className="sr-only" aria-live="polite">
        {isOpen && typeof text === 'string' ? text : ''}
      </span>
      {mounted && (
        <div
          {...rest}
          data-open={shown || undefined}
          onKeyDown={onKeyDown}
          style={{ ...style, bottom: position === 'fixed' ? 'max(1rem, env(safe-area-inset-bottom))' : '1rem' }}
          className={[
            'pointer-events-none inset-x-0 z-40 flex justify-center px-4 transition-[translate,opacity] duration-200 ease-out motion-reduce:transition-none',
            'translate-y-4 opacity-0 data-[open]:translate-y-0 data-[open]:opacity-100',
            position === 'fixed' ? 'fixed' : 'absolute',
          ].join(' ')}
        >
          <Toolbar
            aria-label={ariaLabel ?? t('actionBar.label')}
            className={[
              'pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl bg-overlay py-1.5 ps-3 pe-1.5 text-overlay-foreground shadow-overlay',
              '[&_[data-label]]:max-sm:sr-only',
              className,
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {text && <span className="me-1 shrink-0 text-sm font-medium whitespace-nowrap tabular-nums">{text}</span>}
            {text && <Separator orientation="vertical" className="h-5" />}
            <div className="flex shrink-0 items-center gap-1.5">{children}</div>
            {onClear && (
              <>
                <Separator orientation="vertical" className="h-5" />
                <Button isIconOnly size="sm" variant="ghost" aria-label={t('actionBar.clear')} onPress={onClear}>
                  <Xmark />
                </Button>
              </>
            )}
          </Toolbar>
        </div>
      )}
    </>
  )
}
