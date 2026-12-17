'use client'

import { useState, type ReactNode } from 'react'
import { Avatar, Button, Card, Chip, Form, Input, Label, Link, ListBox, Select, TextArea, TextField } from '@heroui/react'
import { CircleCheckFill, Envelope, MapPin, Smartphone } from '@gravity-ui/icons'
import { Carousel } from '../../composites/carousel/component'
import { Shape } from '../../composites/shape/component'
import { Statistic } from '../../composites/statistic/component'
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
      {subtitle && <p className="max-w-2xl text-lg text-muted">{subtitle}</p>}
      {actions && <div className="flex flex-wrap justify-center gap-3">{actions}</div>}
      {note && <p className="text-sm text-muted">{note}</p>}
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
      <p className="mb-4 text-center text-sm text-muted">{title}</p>
      <ul className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-lg font-semibold text-muted">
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
      {subtitle && <p className="mb-10 text-center text-muted">{subtitle}</p>}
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
                  <span className="text-muted">{q.role}</span>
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

export interface StatItem {
  label: ReactNode
  value: number
  prefix?: ReactNode
  suffix?: ReactNode
  /** Number format (compact, percent…). */
  format?: Intl.NumberFormatOptions
  caption?: ReactNode
}

export interface StatsSectionProps extends DomProps {
  title?: ReactNode
  subtitle?: ReactNode
  stats: StatItem[]
  /** Numbers count up when they scroll into view (off with reduced motion). Default true. */
  countUp?: boolean
  className?: string
}

/** Big numbers that prove a claim: customers, uptime, events a day, countries (Tailwind Plus stats sections). */
export function StatsSection({ title, subtitle, stats, countUp = true, className, ...rest }: StatsSectionProps) {
  const { t } = useKitI18n()
  return (
    <section {...rest} aria-label={typeof title === 'string' ? title : t('stats.label')} className={wrap(className, 'mx-auto w-full max-w-6xl px-4 py-12')}>
      {title && <h2 className="mb-2 text-center text-3xl font-semibold tracking-tight">{title}</h2>}
      {subtitle && <p className="mb-10 text-center text-muted">{subtitle}</p>}
      <ul className={`grid gap-6 sm:grid-cols-2 ${stats.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {stats.map((s, i) => (
          <li key={i} className="flex flex-col items-center rounded-3xl bg-surface-secondary px-6 py-8 text-center">
            <Statistic label={s.label} value={s.value} prefix={s.prefix} suffix={s.suffix} format={s.format} caption={s.caption} countUp={countUp} size="lg" className="items-center text-center" />
          </li>
        ))}
      </ul>
    </section>
  )
}

export interface TeamMember {
  name: string
  role: string
  photo?: string
  bio?: ReactNode
  /** Links under the card: { label: "LinkedIn", href }. */
  links?: { label: string; href: string }[]
}

export interface TeamSectionProps extends DomProps {
  title: ReactNode
  subtitle?: ReactNode
  members: TeamMember[]
  className?: string
}

/** The people behind the product: photo or initials, name, role, a line and links (Tailwind Plus team sections). */
export function TeamSection({ title, subtitle, members, className, ...rest }: TeamSectionProps) {
  const { t } = useKitI18n()
  return (
    <section {...rest} aria-label={typeof title === 'string' ? title : t('site.team')} className={wrap(className, 'mx-auto w-full max-w-6xl px-4 py-12')}>
      <h2 className="mb-2 text-center text-3xl font-semibold tracking-tight">{title}</h2>
      {subtitle && <p className="mb-10 text-center text-muted">{subtitle}</p>}
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {members.map((m, i) => (
          <li key={m.name} className="flex flex-col items-center gap-3 text-center">
            <Avatar className="size-24 text-2xl" color={(['accent', 'success', 'warning', 'danger', 'default'] as const)[i % 5]} variant="soft">
              {m.photo && <Avatar.Image src={m.photo} alt="" />}
              <Avatar.Fallback>{m.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</Avatar.Fallback>
            </Avatar>
            <div className="flex flex-col">
              <h3 className="font-semibold">{m.name}</h3>
              <span className="text-sm text-accent">{m.role}</span>
            </div>
            {m.bio && <p className="text-sm text-muted">{m.bio}</p>}
            {m.links && (
              <div className="flex gap-3 text-sm">
                {m.links.map((l) => (
                  <Link key={l.href} href={l.href} aria-label={`${l.label}: ${m.name}`}>
                    {l.label}
                  </Link>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export interface NewsletterSignupProps extends DomProps {
  title: ReactNode
  text?: ReactNode
  /** Subscribe on your server; throw to show an error. */
  onSubscribe: (email: string) => void | Promise<void>
  /** Under the field: "We send one email a month. Unsubscribe any time." */
  note?: ReactNode
  /** card: a band on its own · inline: a heading and a field for a footer or sidebar. */
  variant?: 'card' | 'inline'
  className?: string
}

/** Collect an email for a newsletter or waitlist, with validation, a pending button and a thank-you state (Tailwind Plus newsletter sections). */
export function NewsletterSignup({ title, text, onSubscribe, note, variant = 'card', className, ...rest }: NewsletterSignupProps) {
  const { t } = useKitI18n()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')
  const submit = async () => {
    setState('busy')
    try {
      await onSubscribe(email.trim())
      setState('done')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setState('error')
    }
  }
  const body = (
    <div className={`flex flex-col gap-4 ${variant === 'card' ? 'items-center text-center lg:flex-row lg:items-end lg:justify-between lg:text-start' : ''}`}>
      <div className="flex max-w-xl flex-col gap-1">
        <h2 className={variant === 'card' ? 'text-2xl font-semibold tracking-tight' : 'text-sm font-semibold'}>{title}</h2>
        {text && <p className="text-sm text-muted">{text}</p>}
      </div>
      {state === 'done' ? (
        <p role="status" className="flex items-center gap-2 text-sm font-medium text-success">
          <CircleCheckFill aria-hidden />
          {t('news.thanks')}
        </p>
      ) : (
        <Form
          className="flex w-full max-w-md flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <div className="flex w-full gap-2">
            <TextField type="email" value={email} onChange={setEmail} isRequired aria-label={t('news.email')} className="flex-1" isInvalid={state === 'error'}>
              <Input placeholder={t('news.placeholder')} autoComplete="email" />
            </TextField>
            <Button type="submit" isPending={state === 'busy'}>
              {t('news.subscribe')}
            </Button>
          </div>
          {state === 'error' && (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          )}
          {note && <p className="text-xs text-muted">{note}</p>}
        </Form>
      )}
    </div>
  )
  if (variant === 'inline') return <section {...rest} className={className}>{body}</section>
  return (
    <section {...rest} className={wrap(className, 'mx-auto w-full max-w-6xl px-4 py-12')}>
      <div className="rounded-3xl bg-surface-secondary px-6 py-10 sm:px-10">{body}</div>
    </section>
  )
}

export interface ContactSectionProps extends DomProps {
  title: ReactNode
  subtitle?: ReactNode
  /** Ways to reach you beside the form. */
  email?: string
  phone?: string
  address?: ReactNode
  /** What the message is about ("Sales", "Support"). */
  topics?: { id: string; label: string }[]
  onSubmit: (data: { name: string; email: string; company?: string; topic?: string; message: string }) => void | Promise<void>
  className?: string
}

/** A contact page section: how to reach you on one side, a short form on the other, and a confirmation after sending (Tailwind Plus contact sections). */
export function ContactSection({ title, subtitle, email, phone, address, topics, onSubmit, className, ...rest }: ContactSectionProps) {
  const { t } = useKitI18n()
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [topic, setTopic] = useState<string | undefined>(topics?.[0]?.id)
  return (
    <section {...rest} aria-label={typeof title === 'string' ? title : t('contact.title')} className={wrap(className, 'mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[2fr_3fr]')}>
      <div className="flex flex-col gap-4">
        <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="text-muted">{subtitle}</p>}
        <ul className="flex flex-col gap-3 text-sm">
          {email && (
            <li className="flex items-center gap-3">
              <Shape color={0} size="sm">
                <Envelope />
              </Shape>
              <Link href={`mailto:${email}`}>{email}</Link>
            </li>
          )}
          {phone && (
            <li className="flex items-center gap-3">
              <Shape color={1} size="sm">
                <Smartphone />
              </Shape>
              <Link href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</Link>
            </li>
          )}
          {address && (
            <li className="flex items-start gap-3">
              <Shape color={2} size="sm">
                <MapPin />
              </Shape>
              <address className="not-italic">{address}</address>
            </li>
          )}
        </ul>
      </div>
      <Card>
        <Card.Content>
          {sent ? (
            <div role="status" className="flex flex-col items-center gap-2 py-10 text-center">
              <CircleCheckFill className="size-8 text-success" aria-hidden />
              <p className="font-semibold">{t('contact.sent')}</p>
              <p className="text-sm text-muted">{t('contact.sentBody')}</p>
            </div>
          ) : (
            <Form
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={async (e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                setBusy(true)
                try {
                  await onSubmit({ name: String(f.get('name')), email: String(f.get('email')), company: String(f.get('company') || '') || undefined, topic, message: String(f.get('message')) })
                  setSent(true)
                } finally {
                  setBusy(false)
                }
              }}
            >
              <TextField name="name" isRequired autoComplete="name">
                <Label>{t('contact.name')}</Label>
                <Input />
              </TextField>
              <TextField name="email" type="email" isRequired autoComplete="email">
                <Label>{t('contact.email')}</Label>
                <Input />
              </TextField>
              <TextField name="company" autoComplete="organization">
                <Label>{t('contact.company')}</Label>
                <Input />
              </TextField>
              {topics && topics.length > 0 && (
                <Select selectedKey={topic} onSelectionChange={(k) => setTopic(String(k))}>
                  <Label>{t('contact.topic')}</Label>
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {topics.map((tp) => (
                        <ListBox.Item key={tp.id} id={tp.id} textValue={tp.label}>
                          {tp.label}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
              )}
              <TextField name="message" isRequired className="sm:col-span-2">
                <Label>{t('contact.message')}</Label>
                <TextArea rows={5} />
              </TextField>
              <div className="sm:col-span-2">
                <Button type="submit" isPending={busy}>
                  {t('contact.send')}
                </Button>
              </div>
            </Form>
          )}
        </Card.Content>
      </Card>
    </section>
  )
}
