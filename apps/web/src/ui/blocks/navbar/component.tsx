'use client'

import { useId, useState, type ReactNode } from 'react'
import { Button, Link } from '@heroui/react'
import { Bars, Xmark } from '@gravity-ui/icons'
import type { DomProps } from '../../composites/_dom/dom'
import { useKitI18n } from '../../composites/_i18n/i18n'

export interface NavbarLink {
  label: string
  href: string
}

export interface NavbarProps extends DomProps {
  /** Logo and product name. */
  brand: ReactNode
  brandHref?: string
  links: NavbarLink[]
  /** href of the page being shown; that link is marked as current. */
  current?: string
  /** Always visible at the end: theme switch, sign in, the main call to action. */
  actions?: ReactNode
  /** Id of the page's main element; renders a "Skip to content" link first. */
  skipTo?: string
  sticky?: boolean
  /** Name of the navigation landmark. */
  'aria-label'?: string
  className?: string
}

const linkClass = (on: boolean) => `rounded-lg px-3 py-1.5 text-sm no-underline hover:bg-default ${on ? 'font-medium text-foreground' : 'text-default'}`

/** Top bar for public pages: brand, links, actions; the links fold into a menu on phones (Tailwind Plus navbar). */
export function Navbar({ brand, brandHref = '/', links, current, actions, skipTo, sticky = true, 'aria-label': ariaLabelIn, className, ...rest }: NavbarProps) {
  const { t } = useKitI18n()
  const ariaLabel = ariaLabelIn ?? t('nav.main')
  const [open, setOpen] = useState(false)
  const menuId = useId()
  return (
    <header {...rest} className={['z-30 w-full border-b border-separator bg-background/85 backdrop-blur', sticky && 'sticky top-0', className].filter(Boolean).join(' ')}>
      {skipTo && (
        <a href={`#${skipTo}`} className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-3 focus:py-2">
          {t('nav.skip')}
        </a>
      )}
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
        <Link href={brandHref} className="flex items-center gap-2 font-semibold text-foreground no-underline">
          {brand}
        </Link>
        <nav aria-label={ariaLabel} className="hidden md:block">
          <ul className="flex items-center gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={current === l.href ? 'page' : undefined} className={linkClass(current === l.href)}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ms-auto flex items-center gap-2">
          {actions}
          {links.length > 0 && (
            <Button isIconOnly size="sm" variant="ghost" className="md:hidden" aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')} aria-expanded={open} aria-controls={menuId} onPress={() => setOpen((o) => !o)}>
              {open ? <Xmark /> : <Bars />}
            </Button>
          )}
        </div>
      </div>
      {open && (
        <nav id={menuId} aria-label={ariaLabel} className="border-t border-separator px-4 py-2 md:hidden">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={current === l.href ? 'page' : undefined} className={`block ${linkClass(current === l.href)}`} onPress={() => setOpen(false)}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
