/**
 * Circle IRIs that manage a material via main or co-ownership (not user ownership).
 */
export function collectOwnerCircleIris(
  mainOwnership: string | undefined | null,
  ownerships?: string[] | null
): string[] {
  const out: string[] = []
  const push = (iri: string | undefined | null) => {
    if (!iri || !iri.startsWith('/circles/')) return
    if (!out.includes(iri)) out.push(iri)
  }
  push(mainOwnership ?? undefined)
  for (const iri of ownerships ?? []) {
    push(iri)
  }
  return out
}
