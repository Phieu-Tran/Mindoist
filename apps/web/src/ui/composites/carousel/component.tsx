'use client'

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@heroui/react'
import { ChevronLeft, ChevronRight, Pause, Play } from '@gravity-ui/icons'
import type { DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export interface CarouselProps extends DomProps {
  children: ReactNode
  'aria-label': string
  /** Slides visible at once from the sm breakpoint up; phones always show one. */
  slidesPerView?: 1 | 2 | 3
  /** Advance every N ms; pauses on hover and focus, and has a pause button (WCAG 2.2.2). */
  autoplay?: number
  loop?: boolean
  showArrows?: boolean
  showDots?: boolean
  /** Gap between slides in px. */
  gap?: number
  className?: string
}

const reduceMotion = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/**
 * Slides on native scroll-snap (swipe and trackpad just work), with arrows, dots, optional autoplay
 * and the WAI-ARIA carousel pattern: a labelled region, slides named "2 of 5", a live region while paused.
 */
export function Carousel({ children, 'aria-label': ariaLabel, slidesPerView = 1, autoplay, loop = true, showArrows = true, showDots = true, gap = 16, className, ...rest }: CarouselProps) {
  const slides = Children.toArray(children)
  const n = slides.length
  const track = useRef<HTMLDivElement>(null)
  const { t } = useKitI18n()
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(Boolean(autoplay))
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [perView, setPerView] = useState(1)

  // Slides per view follow the container width (1 below 640px).
  useEffect(() => {
    const el = track.current
    if (!el) return
    const ro = new ResizeObserver(() => setPerView(el.clientWidth >= 640 ? slidesPerView : 1))
    ro.observe(el)
    return () => ro.disconnect()
  }, [slidesPerView])

  const last = Math.max(0, n - perView)
  // Arrows float over the slide only for one-up carousels (images). Text carousels that collapse to one slide on phones
  // keep the arrows in the controls row, where they never cover words.
  const overlay = slidesPerView === 1

  const goTo = useCallback(
    (i: number) => {
      const el = track.current
      if (!el) return
      const target = loop ? (i < 0 ? last : i > last ? 0 : i) : Math.min(Math.max(i, 0), last)
      const slide = el.children[target] as HTMLElement | undefined
      if (!slide) return
      // Align the slide's start edge with the track's (right edges in RTL), without moving the page.
      const rtl = getComputedStyle(el).direction === 'rtl'
      const s = slide.getBoundingClientRect()
      const t = el.getBoundingClientRect()
      el.scrollBy({ left: rtl ? s.right - t.right : s.left - t.left, behavior: reduceMotion() ? 'auto' : 'smooth' })
      setIndex(target)
    },
    [last, loop],
  )

  // Keep the index in step with swipes and trackpad scrolling.
  const onScroll = () => {
    const el = track.current
    if (!el || !el.children.length) return
    const w = (el.children[0] as HTMLElement).offsetWidth + gap
    setIndex(Math.min(last, Math.round(Math.abs(el.scrollLeft) / w)))
  }

  const paused = !playing || hovered || focused
  useEffect(() => {
    if (!autoplay || paused || n <= perView) return
    const t = window.setInterval(() => goTo(index + 1), autoplay)
    return () => window.clearInterval(t)
  }, [autoplay, paused, index, goTo, n, perView])

  const basis = `calc((100% - ${(perView - 1) * gap}px) / ${perView})`

  return (
    <section {...rest}
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      className={`relative flex flex-col gap-3 ${className ?? ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
    >
      <div className="relative">
        <div
          ref={track}
          onScroll={onScroll}
          aria-live={autoplay && !paused ? 'off' : 'polite'}
          // Focusable so keyboard users can scroll it too (arrow keys), like any scrollable region.
          tabIndex={0}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-scrollbar]:hidden"
          style={{ gap }}
        >
          {slides.map((s, i) => (
            <div
              key={i}
              role="group"
              aria-roledescription="slide"
              aria-label={t('carousel.position', { n: i + 1, total: n })}
              aria-hidden={i < index || i >= index + perView ? true : undefined}
              inert={i < index || i >= index + perView ? true : undefined}
              className="shrink-0 snap-start"
              style={{ flexBasis: basis }}
            >
              {s}
            </div>
          ))}
        </div>
        {/* One slide per view: arrows float over the slide. Several: they sit in the controls row so they never cover content. */}
        {showArrows && overlay && n > perView && (
          <>
            {(loop || index > 0) && (
              <Button isIconOnly size="sm" variant="secondary" aria-label={t('carousel.previous')} onPress={() => goTo(index - 1)} className="absolute start-2 top-1/2 -translate-y-1/2 shadow-overlay">
                <ChevronLeft className="rtl:-scale-x-100" />
              </Button>
            )}
            {(loop || index < last) && (
              <Button isIconOnly size="sm" variant="secondary" aria-label={t('carousel.next')} onPress={() => goTo(index + 1)} className="absolute end-2 top-1/2 -translate-y-1/2 shadow-overlay">
                <ChevronRight className="rtl:-scale-x-100" />
              </Button>
            )}
          </>
        )}
      </div>
      {(showDots || autoplay || (showArrows && !overlay)) && n > perView && (
        <div className="flex items-center justify-center gap-2">
          {showArrows && !overlay && (
            <Button isIconOnly size="sm" variant="secondary" aria-label={t('carousel.previous')} onPress={() => goTo(index - 1)} isDisabled={!loop && index === 0} className="me-auto">
              <ChevronLeft className="rtl:-scale-x-100" />
            </Button>
          )}
          {autoplay && (
            <Button isIconOnly size="sm" variant="ghost" aria-label={playing ? t('carousel.pause') : t('carousel.play')} onPress={() => setPlaying((p) => !p)} className="size-7 min-w-7">
              {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            </Button>
          )}
          {showDots &&
            Array.from({ length: last + 1 }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={t('carousel.goTo', { n: i + 1 })}
                aria-current={i === index || undefined}
                onClick={() => goTo(i)}
                className="group flex h-6 items-center outline-none"
              >
                <span className={`block h-1.5 rounded-full transition-all motion-reduce:transition-none group-focus-visible:ring-2 group-focus-visible:ring-focus ${i === index ? 'w-6 bg-accent' : 'w-1.5 bg-default-foreground/25 group-hover:bg-default-foreground/50'}`} />
              </button>
            ))}
          {showArrows && !overlay && (
            <Button isIconOnly size="sm" variant="secondary" aria-label={t('carousel.next')} onPress={() => goTo(index + 1)} isDisabled={!loop && index >= last} className="ms-auto">
              <ChevronRight className="rtl:-scale-x-100" />
            </Button>
          )}
        </div>
      )}
    </section>
  )
}
