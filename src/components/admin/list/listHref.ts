import { emptyListSpec, type ListSpec } from './core/listSpec'
import {
  encodeListUrl,
  type ListUrlPosition,
  toListSearchString,
} from './core/urlCodec'

/**
 * The link to an admin list showing `spec` (and, with `position`, a preview open in it): the
 * same URL the list writes for itself, so a cross-link lands on exactly that list. Without a
 * spec, the bare list (its first view) with only the position.
 */
export function listHref(
  path: string,
  spec: ListSpec | null,
  position: ListUrlPosition = {}
): string {
  const search = toListSearchString(
    encodeListUrl(spec ?? emptyListSpec('user'), position)
  )
  return search ? `${path}?${search}` : path
}
