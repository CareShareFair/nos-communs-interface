type WithCircleMemberships<Circle> = {
  circleMemberships?: {
    edges?: ({ node?: { circle?: Circle | null } | null } | null)[] | null
  } | null
}

/**
 * The user's communities, for the support tools. The API can return a membership whose circle
 * the viewer may not see (filtered out, deleted): the node comes back null, and it is skipped.
 */
export function membershipCircles<Circle>(
  user: WithCircleMemberships<Circle>
): Circle[] {
  return (user.circleMemberships?.edges ?? []).flatMap((edge) =>
    edge?.node?.circle ? [edge.node.circle] : []
  )
}
