'use client'

import type { ReactNode } from 'react'
import { Card, Link } from '@heroui/react'
import { ArrowDownRight, ArrowUpRight } from '@gravity-ui/icons'
import { Shape } from '../../composites/shape/component'
import { Sparkline } from '../../composites/sparkline/component'
import { Trending } from '../../composites/trending/component'
import type { DomProps } from '../../composites/_dom/dom'
import { useKitI18n } from '../../composites/_i18n/i18n'

export interface StatItem {
  id: string
  label: string
  /** A number is formatted with `format`; a string is shown as is. */
  value: number | string
  format?: Intl.NumberFormatOptions
  prefix?: ReactNode
  suffix?: ReactNode
  /** Change in percent against the comparison period. */
  trend?: number
  /** A rise is bad (latency, churn, cost). */
  invertTrend?: boolean
  /** What the trend compares with: "vs last month". */
  caption?: ReactNode
  /** Icon in a tinted tile before the label. */
  icon?: ReactNode
  /** Palette slot (0–7) for the tile and the sparkline. */
  slot?: number
  /** Recent values; drawn as a small area chart at the end of the card. */
  data?: number[]
  /** The one number that matters most: an accent card (use once per row). */
  highlight?: boolean
  /** Extra attributes for the card, e.g. a test id. */
  attributes?: Record<`data-${string}`, string>
  /** The whole card opens this page (the details behind the number). */
  href?: string
  /** The whole card is a button: filter the list below, open a drawer. */
  onPress?: () => void
  /**
   * What the number means right now, decided by you ("3 hosts down" is `danger` while the count is above 0): the
   * value takes the colour and a dot leads the label. Ignored on the `highlight` card.
   */
  tone?: StatTone
  /** Words for the tone, read by screen readers and shown as the dot's tooltip; default "Problem", "Warning", "OK". */
  toneLabel?: string
}

export type StatTone = 'default' | 'success' | 'warning' | 'danger' | 'accent'

const TONE: Record<Exclude<StatTone, 'default'>, { text: string; dot: string }> = {
  success: { text: 'text-success', dot: 'bg-success' },
  warning: { text: 'text-warning', dot: 'bg-warning' },
  danger: { text: 'text-danger', dot: 'bg-danger' },
  accent: { text: 'text-accent', dot: 'bg-accent' },
}

export interface StatsRowProps extends DomProps {
  items: StatItem[]
  /** Cards per row on wide screens; they wrap to 2 and then 1. */
  columns?: 2 | 3 | 4 | 5
  /** Custom cards placed before / after the items, sharing the grid. */
  leading?: ReactNode
  trailing?: ReactNode
  locale?: string
  'aria-label'?: string
  className?: string
  /** Every card is a button that reports its id (filter tabs made of numbers). An item's own `href` / `onPress` wins. */
  onSelect?: (id: string) => void
  /** The card that is on: outlined, and pressed for screen readers. */
  selectedId?: string | null
}

type Press = { href?: string; onPress?: () => void; pressed?: boolean }

/** The label as the card's one interactive element, stretched over the whole card (no nested buttons, one tab stop). */
function PressLabel({ press, children, className }: { press: Press; children: ReactNode; className?: string }) {
  const cls = `outline-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit] ${className ?? ''}`
  if (press.href)
    return (
      <Link href={press.href} className={`text-inherit no-underline hover:no-underline ${cls}`}>
        {children}
      </Link>
    )
  if (press.onPress)
    return (
      <button type="button" onClick={press.onPress} aria-pressed={press.pressed} className={`text-start ${cls}`}>
        {children}
      </button>
    )
  return <span className={className}>{children}</span>
}

const pressable = (p: Press) => Boolean(p.href || p.onPress)
const PRESS_CARD = 'relative cursor-pointer transition-shadow hover:shadow-md has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-focus motion-reduce:transition-none'

const COLS = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 xl:grid-cols-4', 5: 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5' }

const show = (s: StatItem, locale?: string) => (typeof s.value === 'number' ? new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...s.format }).format(s.value) : s.value)
const trendText = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}%`

function Highlight({ s, locale, press }: { s: StatItem; locale?: string; press: Press }) {
  return (
    <div {...s.attributes} className={`relative overflow-hidden rounded-3xl p-5 text-accent-foreground shadow-surface ${pressable(press) ? PRESS_CARD : ''} ${press.pressed ? 'ring-2 ring-foreground' : ''}`} style={{ background: 'linear-gradient(135deg, var(--accent), color-mix(in oklch, var(--accent) 55%, var(--chart-7)))' }}>
      <span className="pointer-events-none absolute -end-10 -top-12 size-40 rounded-full bg-white/10" aria-hidden />
      <span className="pointer-events-none absolute -bottom-16 end-16 size-32 rounded-full bg-white/10" aria-hidden />
      <div className="relative flex items-center gap-2 text-sm opacity-90">
        {s.icon && <span className="[&>svg]:size-4" aria-hidden>{s.icon}</span>}
        <PressLabel press={press}>{s.label}</PressLabel>
      </div>
      <p className="relative mt-3 text-3xl font-semibold tracking-tight tabular-nums">
        {s.prefix}
        {show(s, locale)}
        {s.suffix && <span className="ms-1 text-lg font-normal opacity-90">{s.suffix}</span>}
      </p>
      {(s.trend !== undefined || s.caption) && (
        <div className="relative mt-1 flex items-center gap-2 text-xs">
          {s.trend !== undefined && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-accent-foreground/20 px-2 py-0.5 font-medium">
              {s.trend >= 0 ? <ArrowUpRight className="size-3" aria-hidden /> : <ArrowDownRight className="size-3" aria-hidden />}
              {trendText(s.trend)}
            </span>
          )}
          {s.caption && <span className="opacity-90">{s.caption}</span>}
        </div>
      )}
      {s.data && s.data.length > 1 && (
        <div className="relative mt-4">
          <Sparkline data={s.data} color="var(--accent-foreground)" type="area" width="100%" height={48} aria-label={`${s.label} trend`} />
        </div>
      )}
    </div>
  )
}

function StatCard({ s, locale, press }: { s: StatItem; locale?: string; press: Press }) {
  const { t } = useKitI18n()
  const tone = s.tone && s.tone !== 'default' ? TONE[s.tone] : null
  const toneWord = s.toneLabel ?? (s.tone && s.tone !== 'default' ? t(`stats.tone.${s.tone}` as 'stats.tone.danger') : '')
  return (
    <Card {...s.attributes} data-tone={tone ? s.tone : undefined} className={[pressable(press) && PRESS_CARD, press.pressed && 'ring-2 ring-accent'].filter(Boolean).join(' ') || undefined}>
      <Card.Content className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          {s.icon && (
            <Shape color={s.slot ?? 0}>
              {s.icon}
            </Shape>
          )}
          {tone && <span className={`size-2 shrink-0 rounded-full ${tone.dot}`} title={toneWord} aria-hidden />}
          <PressLabel press={press} className="text-sm text-muted">
            {s.label}
            {tone && <span className="sr-only">, {toneWord}</span>}
          </PressLabel>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <span className={`text-2xl font-semibold tracking-tight tabular-nums ${tone?.text ?? ''}`}>
              {s.prefix && <span className="me-0.5 text-base font-normal text-muted">{s.prefix}</span>}
              {show(s, locale)}
              {s.suffix && <span className="ms-1 text-base font-normal text-muted">{s.suffix}</span>}
            </span>
            {(s.trend !== undefined || s.caption) && (
              <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                {s.trend !== undefined && <Trending value={s.trend} invert={s.invertTrend} size="sm" />}
                {s.caption}
              </span>
            )}
          </div>
          {s.data && s.data.length > 1 && <Sparkline data={s.data} color={s.slot ?? 0} type="area" width={96} height={36} aria-label={`${s.label} trend`} />}
        </div>
      </Card.Content>
    </Card>
  )
}

/** A row of KPI cards: label, value, trend against a period, optional icon tile, sparkline and one highlighted card (Tailwind Plus stats, Tabler cards). */
export function StatsRow({ items, columns = 4, leading, trailing, locale, 'aria-label': ariaLabelIn, className, onSelect, selectedId, ...rest }: StatsRowProps) {
  const { locale: pageLocale, t } = useKitI18n()
  const ariaLabel = ariaLabelIn ?? t('stats.label')
  locale ??= pageLocale
  return (
    <section {...rest} aria-label={ariaLabel} className={['grid w-full gap-4', COLS[columns], className].filter(Boolean).join(' ')}>
      {leading}
      {items.map((s) => {
        const press: Press = {
          href: s.href,
          onPress: s.onPress ?? (onSelect && !s.href ? () => onSelect(s.id) : undefined),
          pressed: selectedId !== undefined && !s.href ? selectedId === s.id : undefined,
        }
        return s.highlight ? <Highlight key={s.id} s={s} locale={locale} press={press} /> : <StatCard key={s.id} s={s} locale={locale} press={press} />
      })}
      {trailing}
    </section>
  )
}
