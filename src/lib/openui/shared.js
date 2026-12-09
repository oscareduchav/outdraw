import { h } from 'vue'
import { componentRenderProps, useIsStreaming } from '@openuidev/vue-lang'

/**
 * Shared OpenUI renderer wrapper ensuring Vue declares OpenUI's internal props cleanly
 * and gives every pack component reactive streaming state.
 */
export function makeRenderer(renderFn) {
  return {
    props: componentRenderProps,
    setup(p) {
      const streaming = useIsStreaming()
      return () => renderFn(p.props ?? {}, p.renderNode, streaming.value)
    },
  }
}

export const list = (value) => (Array.isArray(value) ? value : [])
export const propsOf = (node) => node?.props ?? {}
export const textOf = (value) => (value == null ? '' : String(value))

export function emptyPlaceholder(label) {
  return h(
    'div',
    { class: 'rounded-[var(--radius-xl)] bg-bg-subtle p-4 text-sm text-fg-muted' },
    label || 'Building visual...',
  )
}
