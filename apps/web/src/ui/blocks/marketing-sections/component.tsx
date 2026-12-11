'use client'

import type { ReactNode } from 'react'
import { Avatar, Card, Chip } from '@heroui/react'
import { Carousel } from '../../composites/carousel/component'
import { Shape } from '../../composites/shape/component'
import type { DomProps } from '../../composites/_dom/dom'
import { useKitI18n } from '../../composites/_i18n/i18n'

const wrap = (className?: string, base = 'mx-auto w-full max-w-6xl px-4') => [base, className].filter(Boolean).join(' ')

export interface HeroProps extends DomProps {
  /** Small chip above the title: "New in 2.14…". */
  eyebrow?: ReactNode
  /** The page `h1`. */
  title: ReactNode
  subtitle?: ReactNode
  /** Primary and secondary buttons. */
  actions?: ReactNode
  /** A line under the buttons: "No credit card." */
  note?: ReactNode
  /** Product shot under the text, e.g. a MockupBrowser. */
  media?: ReactNode
  className?: string
}

/** The top of a landing page: eyebrow, headline, one sentence, the main actions and a product shot (Tailwind Plus hero sections). */
export function Hero({ eyebrow, title, subtitle, actions, note, media, className, ...rest }: HeroProps) {
  return (
    <section {...rest} className={wrap(className, 'mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-4 pt-16 pb-10 text-center')}>
      {eyebrow && (
        <Chip variant="soft" color="accent">
          {eyebrow}
        </Chip>
      )}
      <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      {subtitle && <p className="max-w-2xl text-lg text-default">{subtitle}</p>}
      {actions && <div className="flex flex-wrap justify-center gap-3">{actions}</div>}
      {note && <p className="text-sm text-default">{note}</p>}
      {media && <div className="mt-4 w-full max-w-5xl text-start">{media}</div>}
    </section>
  )
}

export interface LogoCloudProps extends DomProps {
  title?: ReactNode
  /** Names or logo elements. */
  logos: ReactNode[]
  className?: string
}

/** "Trusted by" row of customer names or logos. */
export function LogoCloud({ title: titleProp, logos, className, ...rest }: LogoCloudProps) {
  const { t } = useKitI18n()
  const title = titleProp ?? t('site.trustedBy')
  return (
    <section {...rest} aria-label={typeof title === 'string' ? title : t('site.customers')} className={wrap(className, 'mx-auto w-full max-w-6xl px-4 py-12')}>
      <p className="mb-4 text-center text-sm text-default">{title}</p>
      <ul className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-lg font-semibold text-default">
        {logos.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
    </section>
  )
}

export interface Feature {
  icon: ReactNode
  title: string
  text: ReactNode
}

export interface FeatureGridProps extends DomProps {
  title: ReactNode
  subtitle?: ReactNode
  features: Feature[]
  /** Cards per row on wide screens. */
  columns?: 2 | 3
  className?: string
}

/** Section heading and a grid of features, each with a tinted icon, a title and a sentence (Tailwind Plus feature sections). */
export function FeatureGrid({ title, subtitle, features, columns = 3, className, ...rest }: FeatureGridProps) {
  const { t } = useKitI18n()
  return (
    <section {...rest} aria-label={typeof title === 'string' ? title : t('site.features')} className={wrap(className, 'mx-auto w-full max-w-6xl px-4 py-12')}>
      <h2 className="mb-2 text-center text-3xl font-semibold tracking-tight">{title}</h2>
      {subtitle && <p className="mb-10 text-center text-default">{subtitle}</p>}
      <ul className={`grid gap-4 sm:grid-cols-2 ${columns === 3 ? 'lg:grid-cols-3' : ''}`}>
        {features.map((f, i) => (
          <li key={f.title}>
            <Card className="h-full">
              <Card.Header className="gap-3">
                <Shape color={i}>{f.icon}</Shape>
                <h3 className="font-semibold">{f.title}</h3>
                <Card.Description>{f.text}</Card.Description>
              </Card.Header>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}

export interface Testimonial {
  name: string
  role: string
  quote: string
  initials?: string
}

export interface TestimonialsProps extends DomProps {
  title: ReactNode
  items: Testimonial[]
  /** Quotes visible at once on wide screens; more scroll in a carousel. */
  perView?: 1 | 2 | 3
  /** Milliseconds between slides; pauses on hover and focus. */
  autoplay?: number
  className?: string
}

/** Customer quotes in a carousel with names and roles (Tailwind Plus testimonials). */
export function Testimonials({ title, items, perView = 2, autoplay, className, ...rest }: TestimonialsProps) {
  const { t } = useKitI18n()
  return (
    <section {...rest} aria-label={typeof title === 'string' ? title : t('site.testimonials')} className={wrap(className, 'mx-auto w-full max-w-6xl px-4 py-12')}>
      <h2 className="mb-8 text-center text-3xl font-semibold tracking-tight">{title}</h2>
      <Carousel aria-label={t('site.testimonials')} slidesPerView={perView} autoplay={autoplay}>
        {items.map((q) => (
          <Card key={q.name} className="h-full">
            <Card.Content className="flex h-full flex-col justify-between gap-4">
              <blockquote className="text-lg">“{q.quote}”</blockquote>
              <span className="flex items-center gap-3">
                <Avatar size="sm" aria-hidden>
                  <Avatar.Fallback>{q.initials ?? q.name.split(' ').map((w) => w[0]).join('')}</Avatar.Fallback>
                </Avatar>
                <span className="flex flex-col text-sm">
                  <span className="font-medium">{q.name}</span>
                  <span className="text-default">{q.role}</span>
                </span>
              </span>
            </Card.Content>
          </Card>
        ))}
      </Carousel>
    </section>
  )
}

export interface CallToActionProps extends DomProps {
  title: ReactNode
  text?: ReactNode
  actions: ReactNode
  className?: string
}

/** The closing band of a landing page: one line, one sentence, the main action on an accent background. */
export function CallToAction({ title, text, actions, className, ...rest }: CallToActionProps) {
  const { t } = useKitI18n()
  return (
    <section {...rest} aria-label={typeof title === 'string' ? title : t('site.getStarted')} className={wrap(className, 'mx-auto w-full max-w-6xl px-4 py-16')}>
      <div className="flex flex-col items-center gap-4 rounded-3xl bg-accent px-6 py-12 text-center text-accent-foreground">
        <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
        {text && <p className="max-w-xl opacity-90">{text}</p>}
        <div className="flex flex-wrap justify-center gap-3">{actions}</div>
      </div>
    </section>
  )
}
