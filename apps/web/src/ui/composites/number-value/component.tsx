'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export type NumberAnimation = 'roll' | 'count' | false

export interface NumberValueProps extends DomProps {
  /** The number; `null` shows a dash and says "No data" (a missing value is not 0). */
  value: number | null
  /** Intl.NumberFormat options: currency, percent, unit, compact, signDisplay, fraction digits… */
  format?: Intl.NumberFormatOptions
  /** Overrides the page locale (KitI18nProvider / HeroUI I18nProvider). */
  locale?: string
  /** Text or an icon before / after the number, in the muted colour: "$", "ms", "/s". Hidden when there is no value. */
  prefix?: ReactNode
  suffix?: ReactNode
  /**
   * How a new value is shown: `roll` turns each digit like an odometer (default), `count` runs the number from the old
   * value to the new one, `false` swaps it. Off when the user asks for reduced motion.
   */
  animate?: NumberAnimation
  /**
   * Animate in when the component first appears: `count` runs from this value (0 for a count-up), `roll` turns every
   * digit up from 0. By default the first value just shows and only later changes animate.
   */
  from?: number
  /** Animation length in ms. */
  duration?: number
  /** Shown instead of the number when `value` is null. */
  nullText?: string
  className?: string
}

const reducedMotion = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

// Formatters are slow to build and a dashboard renders many numbers, so they are kept.
const cache = new Map<string, Intl.NumberFormat>()
function formatter(locale: string, opts?: Intl.NumberFormatOptions) {
  const key = `${locale}|${JSON.stringify(opts ?? {})}`
  let f = cache.get(key)
  if (!f) cache.set(key, (f = new Intl.NumberFormat(locale, opts)))
  return f
}

/** The ten digits as the locale writes them (Latin, Arabic-Indic, Devanagari…), so a roll shows the right glyphs. */
function digitsOf(locale: string, opts?: Intl.NumberFormatOptions) {
  const f = formatter(locale, { numberingSystem: (opts as { numberingSystem?: string } | undefined)?.numberingSystem, useGrouping: false, maximumFractionDigits: 0 })
  return Array.from({ length: 10 }, (_, i) => f.format(i))
}

/** Tween a number from its previous value to the next with requestAnimationFrame (ease-out cubic). */
function useTween(target: number, enabled: boolean, duration: number, from?: number) {
  const [n, setN] = useState(enabled && from !== undefined ? from : target)
  const prev = useRef(enabled && from !== undefined ? from : target)
  const raf = useRef(0)
  useEffect(() => {
    const start = prev.current
    prev.current = target
    if (!enabled || start === target || reducedMotion()) {
      setN(target)
      return
    }
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration)
      setN(start + (target - start) * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [target, enabled, duration])
  return n
}

/**
 * One digit as a column of the ten glyphs that slides to the current one; the glyphs are CSS content, so the DOM text
 * stays the number. A column that appears later (99 → 100) or on a count-up rolls in from 0.
 */
function Digit({ index, glyphs, duration, enter }: { index: number; glyphs: string; duration: number; enter: boolean }) {
  const [pos, setPos] = useState(() => (enter && !reducedMotion() ? 0 : index))
  useEffect(() => {
    if (pos === index) return
    // Two frames: the start position must be painted once, or the browser skips the transition.
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setPos(index))))
    return () => cancelAnimationFrame(id)
  }, [index, pos])
  return (
    <span className="inline-block h-[1lh] overflow-clip">
      <span
        data-digits={glyphs}
        className="block whitespace-pre text-center transition-transform ease-out before:content-[attr(data-digits)] motion-reduce:transition-none"
        style={{ transform: `translateY(-${pos * 10}%)`, transitionDuration: `${duration}ms` }}
      />
    </span>
  )
}

/**
 * A formatted number that animates when it changes (HeroUI Pro Number Value, AntD Statistic, NumberFlow): Intl
 * formatting for currency, percent, units and compact notation, a prefix and suffix, digits that roll or count to the
 * new value, and a "No data" state. Screen readers get the final value at once, never the frames in between.
 */
export function NumberValue({ value, format, locale, prefix, suffix, animate = 'roll', from, duration = 600, nullText, className, ...rest }: NumberValueProps) {
  const { locale: pageLocale, t } = useKitI18n()
  const loc = locale ?? pageLocale
  const f = formatter(loc, format)
  const missing = value === null || Number.isNaN(value)
  const target = missing ? 0 : value
  const counted = useTween(target, animate === 'count', duration, from)
  // After the first render, a new digit column rolls in; on the first render only when `from` asks for an entrance.
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
  }, [])
  const enter = mounted.current || from !== undefined
  const digits = useMemo(() => digitsOf(loc, format), [loc, format])
  const glyphs = useMemo(() => digits.join('\n'), [digits])
  const finalText = missing ? '' : f.format(target)

  let visible: ReactNode
  if (missing) visible = nullText ?? '–'
  else if (animate === 'count') visible = f.format(counted)
  else if (animate === 'roll') {
    const parts = f.formatToParts(target)
    // Key digits by their place from the end, so a number that gains a digit keeps its columns.
    let place = parts.reduce((n, p) => n + (p.type === 'integer' || p.type === 'fraction' ? p.value.length : 0), 0)
    visible = parts.map((p, i) => {
      if (p.type !== 'integer' && p.type !== 'fraction') return <span key={`s${i}-${p.type}`}>{p.value}</span>
      return [...p.value].map((ch) => {
        place -= 1
        const d = digits.indexOf(ch)
        return d < 0 ? <span key={`c${place}`}>{ch}</span> : <Digit key={`d${place}`} index={d} glyphs={glyphs} duration={duration} enter={enter} />
      })
    })
  } else visible = finalText

  return (
    <span {...rest} className={['inline-flex items-baseline whitespace-nowrap tabular-nums', className].filter(Boolean).join(' ')}>
      {prefix && !missing && <span className="me-0.5 text-[0.75em] font-normal text-muted">{prefix}</span>}
      <span aria-hidden className="inline-flex items-baseline">
        {visible}
      </span>
      <span className="sr-only">{missing ? t('number.noData') : finalText}</span>
      {suffix && !missing && <span className="ms-1 text-[0.75em] font-normal text-muted">{suffix}</span>}
    </span>
  )
}
