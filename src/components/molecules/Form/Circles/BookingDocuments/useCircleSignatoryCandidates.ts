import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import {
  CirclePermissionType,
  CircleSignatoryCandidatesDocument,
} from '@/graphql/api/generated'

export type SignatoryCandidate = {
  membershipId: string
  name: string
  email: string
  avatarUrl: string | null
  permission: CirclePermissionType
  communityRole: string | null
}

/** The members who may sign for the community: active owners and administrators (filtered here, the query has no role filter). */
export function useCircleSignatoryCandidates(slug: string) {
  const query = useQuery(CircleSignatoryCandidatesDocument, {
    variables: { slug },
  })

  const candidates = useMemo<SignatoryCandidate[]>(
    () =>
      (query.data?.circleMemberships?.edges ?? [])
        .map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => Boolean(node))
        .filter(
          (node) =>
            node.permission === CirclePermissionType.Owner ||
            node.permission === CirclePermissionType.Administrator
        )
        .map((node) => ({
          membershipId: node.id,
          name: node.user.fullname ?? node.user.email ?? '',
          email: node.user.email ?? '',
          avatarUrl: node.user.avatar?.contentUrl ?? null,
          permission: node.permission,
          communityRole: node.communityRole ?? null,
        }))
        .sort((a, b) =>
          a.permission === b.permission
            ? a.name.localeCompare(b.name)
            : a.permission === CirclePermissionType.Owner
              ? -1
              : 1
        ),
    [query.data]
  )

  return { candidates, loading: query.loading }
}
