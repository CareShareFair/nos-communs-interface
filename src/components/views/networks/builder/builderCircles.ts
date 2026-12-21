import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import type { CircleLogoFragment } from '@/graphql/api/generated'

import type { NetworkShowCircleNode } from '../useNetworkShowGraphData'
import { kindFromType, typeI18nKey } from './networkGraphUtils'

/** A network community as the builder (graph + panel) consumes it. */
export type BuilderCircle = CircleLogoFragment & {
  id: string
  slug: string
  name: string
  type?: string | null
  customTypeLabel?: string | null
  address?: string | null
  population?: number | null
  parentIds: string[]
  childIds: string[]
}

export const toBuilderCircles = (
  nodes: NetworkShowCircleNode[]
): BuilderCircle[] =>
  nodes.map((node) => ({
    ...node,
    parentIds:
      node.parents?.edges
        ?.map((edge) => edge?.node?.id)
        .filter((id): id is string => Boolean(id)) ?? [],
    childIds:
      node.children?.edges
        ?.map((edge) => edge?.node?.id)
        .filter((id): id is string => Boolean(id)) ?? [],
  }))

/** Sub-label of a community node: its kind, or its own type for « other » communities. */
export const useCommunityKindLabel = () => {
  const { t } = useTranslation()
  return useCallback(
    (circle: Pick<BuilderCircle, 'type' | 'customTypeLabel'>) => {
      if (circle.customTypeLabel?.trim()) return circle.customTypeLabel.trim()
      const kind = kindFromType(circle.type)
      if (kind !== 'other') return t(`networks.show.builder.kind.${kind}`)
      const key = typeI18nKey(circle.type)
      if (!key || key === 'other') return ''
      return t(`communities.new.type.${key}`, {
        defaultValue: '',
      })
    },
    [t]
  )
}
