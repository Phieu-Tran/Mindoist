'use client'

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { mergeRefs, type DomProps } from '../_dom/dom'
import { useKitI18n } from '../_i18n/i18n'

export interface SplitterProps extends DomProps {
  /** Exactly two panes. */
  children: [ReactNode, ReactNode]
  /** horizontal: side by side, the handle moves left/right · vertical: stacked. */
  orientation?: 'horizontal' | 'vertical'
  /** Size of the first pane in percent. */
  size?: number
  defaultSize?: number
  onSizeChange?: (size: number) => void
  min?: number
  max?: number
  /** Percent per arrow-key press. */
  step?: number
  /** Enter or a double click collapses the first pane to `min` and restores it. */
  collapsible?: boolean
  /** Accessible name of the handle, e.g. "Resize message list". */
  'aria-label'?: string
  className?: string
}

/**
 * Two resizable panes (AntD Splitter): drag the handle, or focus it and use arrow keys, Home/End,
 * Enter to collapse. The handle is a WAI-ARIA window splitter with its value in percent.
 */
export function Splitter({
  children,
  orientation = 'horizontal',
  size,
  defaultSize = 50,
  onSizeChange,
  min = 15,
  max = 85,
  step = 5,
  collapsible,
  'aria-label': ariaLabelIn,
  className,
  ...rest
}: SplitterProps) {
  const { t } = useKitI18n()
  const ariaLabel = ariaLabelIn ?? t('splitter.label')
  const [inner, setInner] = useState(defaultSize)
  const value = size ?? inner
  const restore = useRef(value)
  const box = useRef<HTMLDivElement>(null)
  const id = useId()
  const [dragging, setDragging] = useState(false)
  const horizontal = orientation === 'horizontal'

  const set = (v: number) => {
    const c = Math.round(Math.min(max, Math.max(min, v)) * 10) / 10
    if (size === undefined) setInner(c)
    onSizeChange?.(c)
  }

  const toggle = () => {
    if (!collapsible) return
    if (value > min) {
      restore.current = value
      set(min)
    } else set(restore.current > min ? restore.current : defaultSize)
  }

  const fromPointer = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    const rtl = getComputedStyle(box.current!).direction === 'rtl'
    const p = horizontal ? (rtl ? r.right - e.clientX : e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height
    set(p * 100)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const rtl = getComputedStyle(box.current!).direction === 'rtl'
    const dec = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp'
    const inc = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown'
    const map: Record<string, () => void> = {
      [dec]: () => set(value - step),
      [inc]: () => set(value + step),
      Home: () => set(min),
      End: () => set(max),
      Enter: toggle,
    }
    if (map[e.key]) {
      e.preventDefault()
      map[e.key]()
    }
  }

  return (
    <div {...rest} ref={mergeRefs(box, rest.ref)} className={`flex min-h-0 min-w-0 ${horizontal ? 'flex-row' : 'flex-col'} ${dragging ? (horizontal ? 'cursor-col-resize select-none' : 'cursor-row-resize select-none') : ''} ${className ?? ''}`}>
      <div id={`${id}-a`} className="min-h-0 min-w-0 overflow-auto" style={{ flexBasis: `${value}%`, flexGrow: 0, flexShrink: 0 }}>
        {children[0]}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-orientation={horizontal ? 'vertical' : 'horizontal'}
        aria-controls={`${id}-a`}
        aria-valuenow={Math.round(value)}
        aria-valuemin={min}
        aria-valuemax={max}
        onKeyDown={onKeyDown}
        onDoubleClick={toggle}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setDragging(true)
        }}
        onPointerMove={(e) => dragging && fromPointer(e)}
        onPointerUp={(e) => {
          e.currentTarget.releasePointerCapture(e.pointerId)
          setDragging(false)
        }}
        className={`group relative flex shrink-0 touch-none items-center justify-center outline-none ${horizontal ? 'w-3 cursor-col-resize' : 'h-3 cursor-row-resize'}`}
      >
        <span className={`absolute bg-separator transition-colors group-hover:bg-accent group-focus-visible:bg-focus ${dragging ? 'bg-accent' : ''} ${horizontal ? 'inset-y-0 w-px' : 'inset-x-0 h-px'}`} aria-hidden />
        <span
          className={`relative rounded-full border border-separator bg-surface shadow-sm transition-colors group-hover:border-accent group-focus-visible:ring-2 group-focus-visible:ring-focus ${horizontal ? 'h-8 w-2' : 'h-2 w-8'}`}
          aria-hidden
        />
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-auto">{children[1]}</div>
    </div>
  )
}
