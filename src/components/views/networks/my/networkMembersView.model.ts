import {
  type NetworkMembersView_MembershipsQuery,
  NetworkPermissionType,
} from '@/graphql/api/generated'

export type MembershipRecord = {
  id: string
  permission: NetworkPermissionType
  status: string
  user: {
    id: string
    slug: string
    email: string
    fullname: string
    firstname?: string | null
    lastname?: string | null
    roles?: string[]
    avatar?: {
      contentUrl?: string | null
    } | null
  }
}

export const normalizeMemberships = (
  data: NetworkMembersView_MembershipsQuery['networkMemberships'] | undefined
): MembershipRecord[] =>
  data?.edges
    ?.map((edge) => edge?.node)
    .filter((node): node is NonNullable<typeof node> =>
      Boolean(
        node?.id &&
        node.user?.id &&
        node.user.slug &&
        node.user.fullname &&
        node.user.email &&
        node.permission &&
        node.status
      )
    )
    .map((node) => ({
      id: node.id,
      permission: node.permission,
      status: node.status,
      user: {
        id: node.user.id,
        slug: node.user.slug,
        email: node.user.email,
        fullname: node.user.fullname,
        firstname: node.user.firstname,
        lastname: node.user.lastname,
        roles: node.user.roles ?? [],
        avatar: node.user.avatar,
      },
    })) ?? []
