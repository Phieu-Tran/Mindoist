'use client'

import { Children, isValidElement, type ReactNode } from 'react'
import { Link } from '@heroui/react'
import { tv } from 'tailwind-variants'
import type { DomProps } from '../_dom/dom'

const card = tv({
  slots: {
    root: 'relative flex w-full items-center gap-3 rounded-2xl p-3',
    icon: 'flex size-10 shrink-0 items-center justify-center rounded-xl bg-default text-foreground [&>svg]:size-5',
    title: 'truncate text-sm font-medium',
    description: 'truncate text-xs text-muted',
    // Above the stretched link of a pressable card, so its own buttons stay clickable.
    action: 'relative z-20 flex shrink-0 items-center gap-2',
  },
  variants: {
    variant: {
      default: { root: 'bg-surface shadow-surface' },
      secondary: { root: 'bg-surface-secondary' },
      tertiary: { root: 'bg-surface-tertiary' },
      outline: { root: 'border border-border bg-transparent' },
      transparent: { root: 'bg-transparent' },
    },
    pressable: {
      true: { root: 'cursor-pointer transition-colors hover:bg-default/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-focus motion-reduce:transition-none' },
    },
  },
  defaultVariants: { variant: 'default' },
})

export type ItemCardVariant = 'default' | 'secondary' | 'tertiary' | 'outline' | 'transparent'

export interface ItemCardProps extends DomProps {
  /** Leading icon, logo or avatar in a rounded tile. */
  icon?: ReactNode
  title: ReactNode
  /** One line under the title; both are cut with an ellipsis rather than wrap, so rows stay even. */
  description?: ReactNode
  /** Trailing control: a Switch, a Select, a button, a status. */
  action?: ReactNode
  variant?: ItemCardVariant
  /** The card opens this page (the title becomes a link stretched over the card). */
  href?: string
  /** The card is a button (the title becomes a button stretched over the card). */
  onPress?: () => void
  className?: string
}

/**
 * One thing in a list of things, as its own small card (HeroUI Pro Item Card): an icon or logo, a title and a line of
 * detail, and a control at the end. Devices and sessions, connected accounts, integrations, wallets. The whole card can
 * be a link or a button while its own control stays separate (one tab stop each).
 */
export function ItemCard({ icon, title, description, action, variant, href, onPress, className, ...rest }: ItemCardProps) {
  const pressable = Boolean(href || onPress)
  const s = card({ variant, pressable })
  const stretch = 'outline-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit]'
  const name = href ? (
    <Link href={href} className={`${s.title()} text-inherit no-underline hover:no-underline ${stretch}`}>
      {title}
    </Link>
  ) : onPress ? (
    <button type="button" onClick={onPress} className={`${s.title()} text-start ${stretch}`}>
      {title}
    </button>
  ) : (
    <span className={s.title()}>{title}</span>
  )
  return (
    <div {...rest} className={s.root({ className })}>
      {icon && (
        <span className={s.icon()} aria-hidden>
          {icon}
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        {name}
        {description && <span className={s.description()}>{description}</span>}
      </div>
      {action && <div className={s.action()}>{action}</div>}
    </div>
  )
}

export interface ItemCardGroupProps extends DomProps {
  children: ReactNode
  /** `stack` (default) is one column; `grid` puts 2 or 3 cards per row on wide screens. */
  layout?: 'stack' | 'grid'
  columns?: 2 | 3
  'aria-label'?: string
  className?: string
}

const COLS = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3' }

/** Item cards stacked or in a grid with even gaps; a list for screen readers ("list, 4 items"). */
export function ItemCardGroup({ children, layout = 'stack', columns = 2, className, ...rest }: ItemCardGroupProps) {
  return (
    <ul {...rest} className={['grid w-full gap-2', layout === 'grid' ? COLS[columns] : '', className].filter(Boolean).join(' ')}>
      {Children.toArray(children).map((c, i) => (
        <li key={isValidElement(c) && c.key !== null ? c.key : i} className="flex">
          {c}
        </li>
      ))}
    </ul>
  )
}
