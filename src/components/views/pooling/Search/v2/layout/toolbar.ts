/** The bar above the results: white surface separated from the canvas below. */
export const toolbarProps = {
  bg: 'bg.panel',
  borderBottomWidth: '2px',
  borderColor: 'border.muted',
} as const

/** Height of the fixed app header (HeadBar, `height="20"`): where the toolbar sticks. */
export const HEADER_HEIGHT = '5rem'

/** {@link HEADER_HEIGHT} in pixels, at the current root font size. */
export const headerHeightPx = (): number =>
  parseFloat(HEADER_HEIGHT) *
  (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16)

/**
 * The grid's focus targets keep clear of the sticky header and toolbar when the browser
 * scrolls them into view, so the bar never hides them (WCAG 2.4.11). The bottom edge of the
 * bar comes from `useStuck`.
 */
export const stickyClearanceCss = {
  '& a, & button, & input, & [tabindex]': {
    scrollMarginTop: 'calc(var(--search-sticky-bottom, 10rem) + 1rem)',
  },
} as const
