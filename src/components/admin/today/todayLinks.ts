import { ENTITY_LIST_PATHS } from '../assistant/conversation/answerSegments'
import { listHref } from '../list/listHref'
import { specFromCanonical } from '../list/views/savedViews'
import type { TodaySignal } from './todayApi'

/**
 * The list a signal counts, with its spec applied: the same URL the list writes for itself.
 * A watched view also gets `view=<id>`, so that its tab lights up; the spec stays the truth.
 */
export function signalHref(signal: TodaySignal): string {
  const href = listHref(
    ENTITY_LIST_PATHS[signal.entity],
    specFromCanonical(signal.spec)
  )
  if (!signal.viewId) return href
  const separator = href.includes('?') ? '&' : '?'
  return `${href}${separator}view=${encodeURIComponent(signal.viewId)}`
}
