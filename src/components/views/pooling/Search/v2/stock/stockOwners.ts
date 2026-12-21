import type { StockLenderKind, StockSingle } from './stockCombination'

/**
 * Who lends each line of a combination, as a picture (COM-279): the logo of the community or
 * the avatar of the person, read from the hits of the results page (the combination itself
 * only names them). Pure, so the lookup is tested on its own.
 */

export type StockOwner = {
  /** The community or the person; the material's name when the API names nobody. */
  label: string
  /** Its logo or avatar; null: initials of the label instead. */
  src: string | null
  kind: StockLenderKind
}

/** What a result row tells of the owner of its material (`MaterialCard__Material_Ownership`). */
export type OwnerHit = {
  id: string
  slug: string
  mainOwnershipCircle?: {
    name?: string | null
    logo?: { contentUrl?: string | null } | null
  } | null
  mainOwnershipUser?: {
    fullname?: string | null
    avatar?: { contentUrl?: string | null } | null
  } | null
  /** The material's main picture (COM-281): the micro-cards of the batch show it. */
  coverImage?: { contentUrl?: string | null } | null
}

/** Looks the owner of a line up in the hits. */
export type OwnerOf = (
  line: Pick<StockSingle, 'materialId' | 'slug' | 'name' | 'lender'>
) => StockOwner

/** Looks the main picture of a line's material up in the hits; null: placeholder. */
export type CoverOf = (
  line: Pick<StockSingle, 'materialId' | 'slug'>
) => string | null

/** The hit's `id` is an IRI (`/materials/{uuid}`); the combination names the uuid alone. */
const sameMaterial = (hitId: string, materialId: string): boolean =>
  hitId === materialId || hitId.endsWith(`/${materialId}`)

const findHit = (
  hits: ReadonlyArray<OwnerHit>,
  bySlug: Map<string, OwnerHit>,
  line: Pick<StockSingle, 'materialId' | 'slug'>
): OwnerHit | undefined =>
  bySlug.get(line.slug) ??
  hits.find((candidate) => sameMaterial(candidate.id, line.materialId))

const ownerOfHit = (
  hit: OwnerHit
): Omit<StockOwner, 'label'> & { label: string | null } => {
  if (hit.mainOwnershipCircle) {
    return {
      label: hit.mainOwnershipCircle.name?.trim() || null,
      src: hit.mainOwnershipCircle.logo?.contentUrl || null,
      kind: 'circle',
    }
  }
  if (hit.mainOwnershipUser) {
    return {
      label: hit.mainOwnershipUser.fullname?.trim() || null,
      src: hit.mainOwnershipUser.avatar?.contentUrl || null,
      kind: 'user',
    }
  }

  return { label: null, src: null, kind: 'unknown' }
}

/**
 * The owner of each line, by the slug or the id of its material among `hits`. A line whose
 * material is not on the page (another page of results, or none) keeps the label and kind the
 * API gave, without picture: its initials stand for it.
 */
export const stockOwners = (hits: ReadonlyArray<OwnerHit>): OwnerOf => {
  const bySlug = new Map(hits.map((hit) => [hit.slug, hit]))

  return (line) => {
    const hit = findHit(hits, bySlug, line)
    const found = hit ? ownerOfHit(hit) : null

    return {
      label: line.lender.label ?? found?.label ?? line.name,
      src: found?.src ?? null,
      kind: found && found.kind !== 'unknown' ? found.kind : line.lender.kind,
    }
  }
}

/** Without hits: labels and initials only. */
export const noOwners: OwnerOf = stockOwners([])

/**
 * The main picture of each line's material, by the slug or the id of the material among `hits`
 * (COM-281). Null for a material not on the page, or without picture: the placeholder stands.
 */
export const stockCovers = (hits: ReadonlyArray<OwnerHit>): CoverOf => {
  const bySlug = new Map(hits.map((hit) => [hit.slug, hit]))

  return (line) => findHit(hits, bySlug, line)?.coverImage?.contentUrl || null
}

/** Without hits: placeholders only. */
export const noCovers: CoverOf = stockCovers([])
