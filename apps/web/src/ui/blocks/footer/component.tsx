'use client'

import type { CSSProperties, ReactNode } from 'react'
import { Link } from '@heroui/react'
import type { DomProps } from '../../composites/_dom/dom'

export interface FooterColumn {
  title: string
  links: { label: string; href: string }[]
}

export interface FooterProps extends DomProps {
  brand: ReactNode
  /** One or two sentences under the brand. */
  blurb?: ReactNode
  columns: FooterColumn[]
  /** Bottom line: copyright, legal links, social icons. */
  bottom?: ReactNode
  className?: string
}

/** Site footer with a brand column and link columns, each a named navigation (Tailwind Plus footers). */
export function Footer({ brand, blurb, columns, bottom, className, ...rest }: FooterProps) {
  return (
    <footer {...rest} className={['w-full border-t border-separator', className].filter(Boolean).join(' ')}>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 md:grid-cols-[2fr_repeat(var(--cols),1fr)]" style={{ '--cols': columns.length } as CSSProperties}>
        <div className="flex flex-col gap-2">
          <span className="font-semibold">{brand}</span>
          {blurb && <p className="max-w-xs text-sm text-default">{blurb}</p>}
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title} className="flex flex-col gap-2">
            <span className="text-sm font-medium">{c.title}</span>
            {c.links.map((l) => (
              <Link key={l.href + l.label} href={l.href} className="text-sm text-default">
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      {bottom && <div className="border-t border-separator px-4 py-4 text-center text-xs text-default">{bottom}</div>}
    </footer>
  )
}
