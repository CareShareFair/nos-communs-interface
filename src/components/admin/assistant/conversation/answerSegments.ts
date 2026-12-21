import { AdminRoutes } from '@/routes/_hooks/routes.enum'

import type { ListEntity } from '../../list/core/listSpec'
import { listHref } from '../../list/listHref'
import type { TurnRefs } from './turnEvents'

/** The admin list of each entity: a handle opens the row's preview in it. */
export const ENTITY_LIST_PATHS: Record<ListEntity, string> = {
  user: AdminRoutes.Users,
  material: AdminRoutes.Materials,
  booking: AdminRoutes.Bookings,
  network: AdminRoutes.Networks,
  community: AdminRoutes.Communities,
}

/** The link of a referenced row, built by the front: the list with `?peek=<id>`. */
export const refHref = (entity: ListEntity, id: string): string =>
  listHref(ENTITY_LIST_PATHS[entity], null, { peek: id })

export type AnswerSegment =
  | {
      readonly kind: 'text'
      readonly text: string
      /** `**…**` in the answer: shown in bold, still as a text node. */
      readonly strong?: true
    }
  | {
      readonly kind: 'ref'
      readonly handle: string
      readonly label: string
      readonly href: string
    }

const HANDLE = /\[\[([A-Za-z][A-Za-z0-9_-]{0,31})\]\]/g

/**
 * Cuts an answer into plain text (bold or not) and links. A handle the refs do not know stays as written (its
 * refs may not have arrived yet). The result is rendered as React text nodes: nothing the
 * server sent is ever read as HTML.
 */
export function answerSegments(text: string, refs: TurnRefs): AnswerSegment[] {
  const segments: AnswerSegment[] = []
  let last = 0
  const pushText = (value: string) => {
    if (value === '') return
    const previous = segments[segments.length - 1]
    if (previous?.kind === 'text')
      segments[segments.length - 1] = {
        kind: 'text',
        text: previous.text + value,
      }
    else segments.push({ kind: 'text', text: value })
  }
  for (const match of text.matchAll(HANDLE)) {
    const index = match.index ?? 0
    pushText(text.slice(last, index))
    const handle = match[1]
    const ref = Object.prototype.hasOwnProperty.call(refs, handle)
      ? refs[handle]
      : undefined
    if (ref)
      segments.push({
        kind: 'ref',
        handle,
        label: ref.label,
        href: refHref(ref.entity, ref.id),
      })
    else pushText(match[0])
    last = index + match[0].length
  }
  pushText(text.slice(last))
  return segments.flatMap(withBold)
}

const BOLD = /\*\*([^*\n]+?)\*\*/g

/** The one piece of markdown the answers use: `**bold**`, split out of a text segment. */
function withBold(segment: AnswerSegment): AnswerSegment[] {
  if (segment.kind !== 'text' || !segment.text.includes('**')) return [segment]
  const parts: AnswerSegment[] = []
  let last = 0
  for (const match of segment.text.matchAll(BOLD)) {
    const index = match.index ?? 0
    if (index > last)
      parts.push({ kind: 'text', text: segment.text.slice(last, index) })
    parts.push({ kind: 'text', text: match[1], strong: true })
    last = index + match[0].length
  }
  if (last < segment.text.length)
    parts.push({ kind: 'text', text: segment.text.slice(last) })
  return parts
}
