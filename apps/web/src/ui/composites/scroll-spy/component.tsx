'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export interface ScrollSpyItem {
  /** Id of the section element on the page. */
  id: string
  label: string
  /** 2 indents the entry under the previous one. */
  level?: 1 | 2
}

export interface ScrollSpyProps extends DomProps {
  items: ScrollSpyItem[]
  'aria-label'?: string
  /** Pixels hidden under a sticky header; sections count as current below this line. */
  offset?: number
  onActiveChange?: (id: string) => void
  className?: string
}

const reduceMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/**
 * "On this page" navigation that follows the reader (AntD Anchor, Tabler docs nav): the section at the top
 * of the viewport is marked aria-current="location"; links scroll smoothly and move focus to the section.
 */
export function ScrollSpy({ items, 'aria-label': ariaLabelIn, offset = 96, onActiveChange, className, ...rest }: ScrollSpyProps) {
  const { t } = useKitI18n()
  const ariaLabel = ariaLabelIn ?? t('scrollspy.label')
  const [active, setActive] = useState(items[0]?.id)
  // After a click, the chosen link stays current until the smooth scroll settles
  // (otherwise a short last section near the page bottom would steal it).
  const lock = useRef<string | null>(null)

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => Boolean(e))
    if (!els.length) return
    // The current section is the last one whose top has passed the offset line.
    const pick = () => {
      if (lock.current) return
      const doc = document.documentElement
      const atBottom = doc.scrollHeight > window.innerHeight && window.innerHeight + window.scrollY >= doc.scrollHeight - 2
      let current = els[0].id
      if (atBottom) current = els[els.length - 1].id
      else for (const el of els) if (el.getBoundingClientRect().top - offset <= 1) current = el.id
      setActive((a) => {
        if (a !== current) onActiveChange?.(current)
        return current
      })
    }
    pick()
    window.addEventListener('scroll', pick, { passive: true })
    window.addEventListener('resize', pick)
    return () => {
      window.removeEventListener('scroll', pick)
      window.removeEventListener('resize', pick)
    }
  }, [items, offset, onActiveChange])

  const jump = (e: MouseEvent, id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    e.preventDefault()
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset + 8, behavior: reduceMotion() ? 'auto' : 'smooth' })
    history.replaceState(null, '', `#${id}`)
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
    el.focus({ preventScroll: true })
    setActive(id)
    lock.current = id
    const release = () => {
      lock.current = null
      window.removeEventListener('scrollend', release)
    }
    window.addEventListener('scrollend', release)
    window.setTimeout(release, 1200)
  }

  return (
    <nav {...rest} aria-label={ariaLabel} className={className}>
      <p className="mb-2 text-xs font-medium tracking-wide text-default uppercase">{ariaLabel}</p>
      <ul className="flex flex-col border-s border-separator">
        {items.map((i) => {
          const on = i.id === active
          return (
            <li key={i.id}>
              <a
                href={`#${i.id}`}
                onClick={(e) => jump(e, i.id)}
                aria-current={on ? 'location' : undefined}
                className={`-ms-px block border-s-2 py-1 text-sm transition-colors outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-focus ${i.level === 2 ? 'ps-6' : 'ps-3'} ${on ? 'border-accent font-medium text-accent' : 'border-transparent text-default hover:border-separator hover:text-foreground'}`}
              >
                {i.label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
