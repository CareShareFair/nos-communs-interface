import type { MaterialOptionPolymorphicFieldsFragment } from '@/graphql/api/generated'

/** Polymorphic option node (list / booking fragments). */
export type MaterialOptionPolymorphicNode =
  MaterialOptionPolymorphicFieldsFragment

/** Minimal shape read by {@link materialOptionDisplayTitle}. */
export type MaterialOptionDisplayTitleInput = {
  __typename?: string
  title?: string | null
  linkedMaterial?: {
    name?: string | null
  } | null
}

export function materialOptionDisplayTitle(
  n: MaterialOptionDisplayTitleInput
): string {
  if (n.__typename === 'MaterialOptionAccessory') {
    const name = n.linkedMaterial?.name?.trim()
    return name && name !== '' ? name : '—'
  }
  const t = n.title?.trim()
  return t && t !== '' ? t : '—'
}

/** Minimal shape read by {@link materialOptionDisplayDescription}. */
export type MaterialOptionDisplayDescriptionInput = {
  __typename?: string
  description?: string | null
  linkedMaterial?: {
    description?: string | null
  } | null
}

export function materialOptionDisplayDescription(
  n: MaterialOptionDisplayDescriptionInput
): string | undefined {
  if (n.__typename === 'MaterialOptionAccessory') {
    const d = n.linkedMaterial?.description?.trim()
    return d && d !== '' ? d : undefined
  }
  const d = n.description?.trim()
  return d && d !== '' ? d : undefined
}

/** Image edge shape consumed when resolving a preview URL. */
type MaterialOptionImageEdges =
  | Array<{
      node?: {
        contentUrl?: string | null
        originalContentUrl?: string | null
      } | null
    } | null>
  | null
  | undefined

/** Minimal shape read by {@link materialOptionPreviewImageUrl}. */
export type MaterialOptionPreviewImageInput = {
  __typename?: string
  images?: {
    edges?: MaterialOptionImageEdges
  } | null
  linkedMaterial?: {
    images?: {
      edges?: MaterialOptionImageEdges
    } | null
  } | null
}

/** First option image URL (basic/consumable) or linked material (accessory). */
export function materialOptionPreviewImageUrl(
  n: MaterialOptionPreviewImageInput
): string | null {
  const fromEdges = (
    edges:
      | Array<{
          node?: {
            contentUrl?: string | null
            originalContentUrl?: string | null
          } | null
        } | null>
      | null
      | undefined
  ): string | null => {
    if (!edges) {
      return null
    }
    for (const ie of edges) {
      const im = ie?.node
      const u = im?.originalContentUrl ?? im?.contentUrl
      if (u && String(u).trim() !== '') {
        return String(u)
      }
    }
    return null
  }

  if (n.__typename === 'MaterialOptionAccessory') {
    return fromEdges(n.linkedMaterial?.images?.edges ?? null)
  }
  return fromEdges(n.images?.edges ?? null)
}
