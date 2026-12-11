'use client'

import { useState, type ReactNode } from 'react'
import { Button, Chip, Disclosure, Link, Tooltip } from '@heroui/react'
import { ChevronDown } from '@gravity-ui/icons'
import { tv } from 'tailwind-variants'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export interface SideNavItem {
  id: string
  label: string
  href?: string
  icon?: ReactNode
  /** Count or short label shown at the end. */
  badge?: ReactNode
  children?: SideNavItem[]
  /** Extra attributes for the row's link, e.g. `{ 'data-testid': 'nav-today' }`. */
  attributes?: Record<`data-${string}`, string>
}

export interface SideNavSection {
  title?: string
  /** A small control after the section title, e.g. an "Add" icon button. */
  action?: ReactNode
  items: SideNavItem[]
  /** Shown in place of the items when there are none. */
  emptyText?: ReactNode
}

export interface SideNavProps extends DomProps {
  sections: SideNavSection[]
  /** id of the current item; its parents open automatically. */
  activeId?: string
  /** Icons only, labels in tooltips (Tabler folded sidebar). */
  collapsed?: boolean
  onNavigate?: (item: SideNavItem) => void
  'aria-label'?: string
}

const row = tv({
  base: 'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-foreground no-underline transition-colors hover:bg-default',
  variants: {
    active: { true: 'bg-accent-soft font-medium text-accent-soft-foreground hover:bg-accent-soft' },
    collapsed: { true: 'justify-center px-0' },
    depth: { 0: '', 1: 'ps-8', 2: 'ps-12' },
  },
})

const containsActive = (item: SideNavItem, id?: string): boolean =>
  item.id === id || Boolean(item.children?.some((c) => containsActive(c, id)))

function Badge({ children }: { children: ReactNode }) {
  return (
    <Chip size="sm" variant="soft" className="ms-auto">
      {children}
    </Chip>
  )
}

function NavLink({ item, depth, active, collapsed, onNavigate, trailing }: { item: SideNavItem; depth: 0 | 1 | 2; active: boolean; collapsed?: boolean; onNavigate?: SideNavProps['onNavigate']; trailing?: ReactNode }) {
  return (
    <Link
      {...item.attributes}
      href={item.href ?? '#'}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={row({ depth, active, collapsed })}
      onPress={() => onNavigate?.(item)}
    >
      {item.icon && <span className="flex size-4 shrink-0 items-center justify-center [&>svg]:size-4">{item.icon}</span>}
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!collapsed && item.badge !== undefined && <Badge>{item.badge}</Badge>}
      {trailing}
    </Link>
  )
}

function NavRow({ item, depth, activeId, collapsed, onNavigate }: { item: SideNavItem; depth: 0 | 1 | 2; activeId?: string; collapsed?: boolean; onNavigate?: SideNavProps['onNavigate'] }) {
  const { t } = useKitI18n()
  const [open, setOpen] = useState(() => containsActive(item, activeId))
  const active = item.id === activeId

  if (item.children?.length && !collapsed) {
    const children = (
      <ul className="mt-0.5 flex flex-col gap-0.5">
        {item.children.map((c) => (
          <li key={c.id}>
            <NavRow item={c} depth={Math.min(depth + 1, 2) as 1 | 2} activeId={activeId} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    )
    // A parent that is a page itself: the row navigates, a separate button folds its children.
    if (item.href) {
      return (
        <Disclosure isExpanded={open} onExpandedChange={setOpen}>
          <div className="relative">
            <NavLink item={item} depth={depth} active={active} onNavigate={onNavigate} trailing={<span className="size-6 shrink-0" aria-hidden />} />
            <Disclosure.Heading className="absolute end-1 top-1/2 -translate-y-1/2">
              <Button slot="trigger" isIconOnly size="sm" variant="ghost" className="size-6 min-w-6" aria-label={t(open ? 'sidenav.collapseItem' : 'sidenav.expandItem', { label: item.label })}>
                <ChevronDown className={`size-3.5 text-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
              </Button>
            </Disclosure.Heading>
          </div>
          <Disclosure.Content>{children}</Disclosure.Content>
        </Disclosure>
      )
    }
    return (
      <Disclosure isExpanded={open} onExpandedChange={setOpen}>
        <Disclosure.Heading>
          <Button slot="trigger" variant="ghost" className={row({ depth, active: false, className: 'h-auto min-h-0 justify-start font-normal' })}>
            {item.icon && <span className="size-4 shrink-0 [&>svg]:size-4">{item.icon}</span>}
            <span className="truncate">{item.label}</span>
            <ChevronDown className={`ms-auto size-3.5 text-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
          </Button>
        </Disclosure.Heading>
        <Disclosure.Content>{children}</Disclosure.Content>
      </Disclosure>
    )
  }

  const content = <NavLink item={item} depth={depth} active={active} collapsed={collapsed} onNavigate={onNavigate} />
  if (!collapsed) return content
  return (
    <Tooltip delay={200}>
      {content}
      <Tooltip.Content placement="right">
        <p>{item.label}</p>
      </Tooltip.Content>
    </Tooltip>
  )
}

/** Multi-level sidebar menu (AntD Menu inline mode, Tabler vertical / folded navbar). */
export function SideNav({ sections, activeId, collapsed, onNavigate, 'aria-label': ariaLabelIn, ...rest }: SideNavProps) {
  const { t } = useKitI18n()
  const ariaLabel = ariaLabelIn ?? t('sidenav.label')
  return (
    <nav {...rest} aria-label={ariaLabel} className="flex flex-col gap-4">
      {sections.map((s, i) => (
        <div key={s.title ?? i} className="flex flex-col gap-0.5">
          {s.title && !collapsed && (
            <div className="flex min-h-7 items-center justify-between gap-2 px-2 pb-1">
              <span className="text-xs font-semibold tracking-wide text-muted uppercase">{s.title}</span>
              {s.action}
            </div>
          )}
          {s.items.length === 0 && s.emptyText && !collapsed ? (
            <p className="px-2 py-1 text-xs text-muted">{s.emptyText}</p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {s.items.map((item) => (
                <li key={item.id}>
                  <NavRow item={item} depth={0} activeId={activeId} collapsed={collapsed} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </nav>
  )
}
