import { focusRing } from './markerButtons'

/**
 * The popup listing what a marker of a map groups (the results at one pickup place, the
 * communities at one seat), each a button: its content and its look.
 */

export const POPUP_CLASS = 'map-popup'
export const POPUP_CLOSE_CLASS = 'map-popup-close'
export const POPUP_HEADER_CLASS = 'map-popup-header'

/** The parts of an engine's popup, which each engine names with its own prefix. */
const part = (name: string) =>
  `:is(.maplibregl-popup-${name}, .mapboxgl-popup-${name})`
const CONTENT = part('content')
const TIP = part('tip')

/**
 * Content of the popup of a group (an engine's popup of `className: POPUP_CLASS`): a header
 * showing the list's name beside a close button named after the list (not the engine's own
 * "Close popup"), then the list, which then spans the popup's
 * width. The list keeps its own name for assistive technologies, so the visible one is hidden
 * from them. It closes on Escape from anywhere in it, close button included, and once the
 * focus leaves it (Tab past the close button): a popup never stays open behind the keyboard
 * user.
 */
export const mapPopupContent = (
  list: HTMLElement,
  closeLabel: string,
  onClose: () => void
): HTMLDivElement => {
  const content = document.createElement('div')
  const header = document.createElement('div')
  header.className = POPUP_HEADER_CLASS
  const title = document.createElement('span')
  title.textContent = list.getAttribute('aria-label') ?? ''
  title.setAttribute('aria-hidden', 'true')
  const close = document.createElement('button')
  close.type = 'button'
  close.className = POPUP_CLOSE_CLASS
  close.textContent = '×'
  close.setAttribute('aria-label', closeLabel)
  close.addEventListener('click', onClose)
  header.append(title, close)
  // After the list in the DOM, so Tab walks the results first; shown above it (`mapPopupCss`).
  content.append(list, header)
  content.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
    }
  })
  content.addEventListener('focusout', (event) => {
    const next = event.relatedTarget
    if (!(next instanceof Node) || content.contains(next)) {
      return
    }
    // Once the focus has moved: closing then never takes it back to the trigger.
    setTimeout(() => {
      if (content.isConnected && !content.contains(document.activeElement)) {
        onClose()
      }
    })
  })

  return content
}

/** Look of the popups, for the `css` of the map's container (theme tokens only). */
export const mapPopupCss = {
  // Over every marker, raised ones included (zIndex 2, `pointedMarkers.ts`): the engine gives the
  // popup none, so a pin drawn later covered its list.
  [`& .${POPUP_CLASS}`]: { zIndex: 3 },
  [`& .${POPUP_CLASS} ${CONTENT}`]: {
    bg: 'bg.panel',
    color: 'fg',
    rounded: '2xl',
    borderWidth: '2px',
    borderColor: 'fg',
    boxShadow: 'lg',
    p: 2,
    '& > div': { display: 'flex', flexDirection: 'column', gap: 1 },
    // Its own row, so the list spans the popup with an even margin on both sides.
    [`& .${POPUP_HEADER_CLASS}`]: {
      order: -1,
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      ps: 2.5,
      textStyle: 'xs',
      color: 'fg.muted',
    },
    '& ul': { listStyle: 'none', m: 0, p: 0, maxH: '12rem', overflowY: 'auto' },
    /*
     * A step lighter than the panel in dark mode: `bg.muted` is darker than `bg.panel` there,
     * and all but matched it.
     */
    '& li button': {
      display: 'block',
      width: 'full',
      textAlign: 'start',
      textStyle: 'sm',
      px: 2.5,
      py: 2,
      minH: '11',
      rounded: 'lg',
      cursor: 'pointer',
      transition: 'background-color 0.12s',
      _motionReduce: { transition: 'none' },
      _hover: { bg: { base: 'bg.muted', _dark: 'bg.emphasized' } },
      _focusVisible: { ...focusRing, outlineOffset: '-3px' },
    },
    [`& .${POPUP_CLOSE_CLASS}`]: {
      flexShrink: 0,
      ms: 'auto',
      fontSize: 'xl',
      lineHeight: 1,
      width: '8',
      height: '8',
      color: 'fg',
      rounded: 'lg',
      cursor: 'pointer',
      _hover: { bg: 'bg.emphasized' },
      _focusVisible: { ...focusRing, outlineOffset: '-3px' },
    },
  },
  [`& .${POPUP_CLASS}${part('anchor-bottom')} ${TIP}`]: {
    borderTopColor: 'fg',
  },
  [`& .${POPUP_CLASS}${part('anchor-top')} ${TIP}`]: {
    borderBottomColor: 'fg',
  },
} as const
