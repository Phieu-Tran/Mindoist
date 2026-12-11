import type { AriaAttributes, CSSProperties, Ref, RefCallback } from 'react'

/**
 * What every kit component passes through to its root element, like a plain HTML element would: an `id`, inline
 * `style`, `aria-*` and `data-*` attributes, and a `ref` (React 19 passes `ref` as a prop). `className` is a prop of
 * each component already.
 */
export type DomProps = AriaAttributes & {
  id?: string
  style?: CSSProperties
  // The root element differs per component (div, section, figure…), so the ref is not narrowed.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ref?: Ref<any>
  [data: `data-${string}`]: string | number | boolean | undefined
}

/** One ref callback that feeds several refs: a component's own and the one passed in by its user. */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return (node) => {
    for (const r of refs) {
      if (typeof r === 'function') r(node)
      else if (r) (r as { current: T | null }).current = node
    }
  }
}
