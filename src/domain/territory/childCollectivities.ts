export type CollectivityDepth = 1 | 2 | 3

export interface ChildCollectivityCandidate {
  key: string
  name: string
  siren: string | null
  population: number | null
  postalCode: string | null
  address: string | null
  latitude: string | null
  longitude: string | null
  kindLabel: string
  /** Hierarchy depth under the root network (1 = direct child, 2 = grandchild, 3 = great-grandchild). */
  depth?: CollectivityDepth
  /** Candidate key of the parent collectivity when depth > 1 (e.g. "epci:244400404"). */
  parentKey?: string | null
  /** Display name of the parent collectivity for list clarity. */
  parentName?: string | null
}

export interface ChildCollectivitiesResult {
  kind: 'communes' | 'epcis' | 'departments'
  /** Parent territory level when known, used to label depth options accurately. */
  parentLevel: 'epci' | 'department' | 'region' | 'other'
  /** Maximum depth available for this parent (1 for EPCI, 2 for department, 3 for region). */
  maxDepth: CollectivityDepth
  depth: CollectivityDepth
  items: ChildCollectivityCandidate[]
}

export interface MutualisedServicePreset {
  key: string
  i18nKey: string
}

export const MUTUALISED_SERVICE_PRESETS: MutualisedServicePreset[] = [
  { key: 'technical', i18nKey: 'technical' },
  { key: 'culture', i18nKey: 'culture' },
  { key: 'sports', i18nKey: 'sports' },
  { key: 'green_spaces', i18nKey: 'greenSpaces' },
  { key: 'buildings', i18nKey: 'buildings' },
  { key: 'youth', i18nKey: 'youth' },
  { key: 'mobility', i18nKey: 'mobility' },
  { key: 'it', i18nKey: 'it' },
]

const GEO_API_BASE = 'https://geo.api.gouv.fr'
const REGISTRY_API_BASE = 'https://recherche-entreprises.api.gouv.fr/search'

interface GeoCommuneRow {
  code?: string
  nom?: string
  siren?: string
  population?: number
  codesPostaux?: string[]
  codeEpci?: string
  centre?: { coordinates?: [number, number] }
}

interface GeoEpciRow {
  code?: string
  nom?: string
  type?: string
  population?: number
}

interface GeoDepartmentRow {
  code?: string
  nom?: string
}

const mapCommuneRows = (
  rows: GeoCommuneRow[],
  options?: {
    depth?: CollectivityDepth
    epciNameByCode?: Map<string, string>
    fallbackParentKey?: string | null
    fallbackParentName?: string | null
  }
): ChildCollectivityCandidate[] =>
  rows
    .filter((row): row is GeoCommuneRow & { code: string; nom: string } =>
      Boolean(row?.code && row?.nom)
    )
    .map((row) => {
      const postalCode = row.codesPostaux?.[0] ?? null
      const coords = row.centre?.coordinates
      const longitude =
        Array.isArray(coords) && typeof coords[0] === 'number'
          ? String(coords[0])
          : null
      const latitude =
        Array.isArray(coords) && typeof coords[1] === 'number'
          ? String(coords[1])
          : null
      const depth = options?.depth ?? 1
      const hasKnownEpci =
        depth > 1 &&
        Boolean(row.codeEpci) &&
        (!options?.epciNameByCode || options.epciNameByCode.has(row.codeEpci!))
      const parentKey =
        depth > 1
          ? hasKnownEpci
            ? `epci:${row.codeEpci}`
            : (options?.fallbackParentKey ?? null)
          : null
      const parentName =
        depth > 1
          ? hasKnownEpci
            ? (options?.epciNameByCode?.get(row.codeEpci!) ?? null)
            : (options?.fallbackParentName ?? null)
          : null

      return {
        key: `commune:${row.code}`,
        name: row.nom,
        siren:
          typeof row.siren === 'string' && /^\d{9}$/.test(row.siren)
            ? row.siren
            : null,
        population: typeof row.population === 'number' ? row.population : null,
        postalCode,
        address: [postalCode, row.nom].filter(Boolean).join(' ') || row.nom,
        latitude,
        longitude,
        kindLabel: 'Commune',
        depth,
        parentKey,
        parentName,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }))

const mapEpciRows = (
  rows: GeoEpciRow[],
  options?: {
    depth?: CollectivityDepth
    parentKey?: string | null
    parentName?: string | null
  }
): ChildCollectivityCandidate[] =>
  rows
    .filter((row): row is GeoEpciRow & { code: string; nom: string } =>
      Boolean(row?.code && row?.nom)
    )
    .map((row) => ({
      key: `epci:${row.code}`,
      name: row.nom,
      siren: /^\d{9}$/.test(row.code) ? row.code : null,
      population: typeof row.population === 'number' ? row.population : null,
      postalCode: null,
      address: row.nom,
      latitude: null,
      longitude: null,
      kindLabel: row.type ?? 'EPCI',
      depth: options?.depth ?? 1,
      parentKey: options?.parentKey ?? null,
      parentName: options?.parentName ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }))

const mapDepartmentRows = (
  rows: GeoDepartmentRow[]
): ChildCollectivityCandidate[] =>
  rows
    .filter((row): row is GeoDepartmentRow & { code: string; nom: string } =>
      Boolean(row?.code && row?.nom)
    )
    .map((row) => ({
      key: `department:${row.code}`,
      name: `Département ${row.nom}`,
      siren: null,
      population: null,
      postalCode: null,
      address: row.nom,
      latitude: null,
      longitude: null,
      kindLabel: 'Département',
      depth: 1 as const,
      parentKey: null,
      parentName: null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }))

const fetchJson = async <T>(
  url: string,
  signal?: AbortSignal
): Promise<T | null> => {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) return null
  return (await response.json()) as T
}

const resolveRegistryArea = async (
  siren: string,
  signal?: AbortSignal
): Promise<{
  level: string | null
  areaCode: string | null
  deptCode: string | null
}> => {
  const payload = await fetchJson<{
    results?: Array<{
      siren?: string
      siege?: { code_postal?: string; departement?: string }
      complements?: {
        collectivite_territoriale?: { niveau?: string; code_insee?: string }
      }
    }>
  }>(`${REGISTRY_API_BASE}?q=${encodeURIComponent(siren)}&per_page=3`, signal)

  const match =
    payload?.results?.find((r) => r.siren === siren) ?? payload?.results?.[0]
  if (!match) {
    return { level: null, areaCode: null, deptCode: null }
  }
  const ct = match.complements?.collectivite_territoriale
  const level = typeof ct?.niveau === 'string' ? ct.niveau.toLowerCase() : null
  const areaCode = typeof ct?.code_insee === 'string' ? ct.code_insee : null
  const deptCode =
    typeof match.siege?.departement === 'string'
      ? match.siege.departement
      : typeof match.siege?.code_postal === 'string' &&
          match.siege.code_postal.length >= 2
        ? match.siege.code_postal.slice(0, 2)
        : null

  return { level, areaCode, deptCode }
}

/**
 * Fetches attached child collectivities for a parent local authority up to `depth` levels:
 * - EPCI / Métropole → communes (maxDepth: 1)
 * - Département → EPCIs (1) → Communes (2)
 * - Région → Départements (1) → EPCIs (2) → Communes (3)
 * - Syndicat mixte / PETR → EPCIs in the same department (maxDepth: 1)
 */
export const fetchChildCollectivities = async (
  params: {
    siren: string
    territoryType?: string | null
    depth?: CollectivityDepth
  },
  signal?: AbortSignal
): Promise<ChildCollectivitiesResult | null> => {
  const cleanSiren = params.siren.replace(/\D/g, '').slice(0, 9)
  if (cleanSiren.length !== 9) return null

  const requestedDepth: CollectivityDepth =
    params.depth === 1 ? 1 : params.depth === 2 ? 2 : 3
  const normalizedType = (params.territoryType ?? '').toLowerCase()

  // A standalone commune has no sub-collectivities underneath it.
  if (normalizedType === 'commune') {
    return null
  }

  // 1. Try EPCI / Métropole / CA / CC / CU directly on geo.api.gouv.fr (maxDepth = 1).
  const epciCommunes = await fetchJson<GeoCommuneRow[]>(
    `${GEO_API_BASE}/epcis/${encodeURIComponent(cleanSiren)}/communes?fields=nom,code,siren,population,codesPostaux,centre`,
    signal
  )
  if (Array.isArray(epciCommunes) && epciCommunes.length > 0) {
    return {
      kind: 'communes',
      parentLevel: 'epci',
      maxDepth: 1,
      depth: 1,
      items: mapCommuneRows(epciCommunes, { depth: 1 }),
    }
  }

  // 2. Resolve area code from SIRENE registry for departments, regions, syndicats mixtes, PETR.
  const area = await resolveRegistryArea(cleanSiren, signal)

  // Region: depth 1 = Départements, depth 2 = + EPCIs, depth 3 = + Communes.
  if (
    (normalizedType === 'region' ||
      area.level === 'région' ||
      area.level === 'region') &&
    area.areaCode
  ) {
    const depts = await fetchJson<GeoDepartmentRow[]>(
      `${GEO_API_BASE}/regions/${encodeURIComponent(area.areaCode)}/departements?fields=nom,code`,
      signal
    )
    if (Array.isArray(depts) && depts.length > 0) {
      const validDepts = depts.filter(
        (d): d is GeoDepartmentRow & { code: string; nom: string } =>
          Boolean(d.code && d.nom)
      )
      const mappedDepts = mapDepartmentRows(validDepts)
      if (requestedDepth === 1) {
        return {
          kind: 'departments',
          parentLevel: 'region',
          maxDepth: 3,
          depth: 1,
          items: mappedDepts,
        }
      }

      const epciGroups = await Promise.all(
        validDepts.map(async (dept) => {
          const rows = await fetchJson<GeoEpciRow[]>(
            `${GEO_API_BASE}/epcis?codeDepartement=${encodeURIComponent(dept.code)}&fields=nom,code,type,population`,
            signal
          )
          return mapEpciRows(rows ?? [], {
            depth: 2,
            parentKey: `department:${dept.code}`,
            parentName: `Département ${dept.nom}`,
          })
        })
      )

      const seenEpciKeys = new Set<string>()
      const epciNameByCode = new Map<string, string>()
      const uniqueEpcis: ChildCollectivityCandidate[] = []
      for (const group of epciGroups) {
        for (const epci of group) {
          if (!seenEpciKeys.has(epci.key)) {
            seenEpciKeys.add(epci.key)
            uniqueEpcis.push(epci)
            if (epci.siren) {
              epciNameByCode.set(epci.siren, epci.name)
            }
          }
        }
      }
      uniqueEpcis.sort((a, b) =>
        a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })
      )

      if (requestedDepth === 2) {
        return {
          kind: 'departments',
          parentLevel: 'region',
          maxDepth: 3,
          depth: 2,
          items: [...mappedDepts, ...uniqueEpcis],
        }
      }

      // Depth 3: fetch communes for each department in the region.
      const communeGroups = await Promise.all(
        validDepts.map(async (dept) => {
          const rows = await fetchJson<GeoCommuneRow[]>(
            `${GEO_API_BASE}/departements/${encodeURIComponent(dept.code)}/communes?fields=nom,code,siren,population,codesPostaux,centre,codeEpci`,
            signal
          )
          return mapCommuneRows(rows ?? [], {
            depth: 3,
            epciNameByCode,
            fallbackParentKey: `department:${dept.code}`,
            fallbackParentName: `Département ${dept.nom}`,
          })
        })
      )

      const seenCommuneKeys = new Set<string>()
      const uniqueCommunes: ChildCollectivityCandidate[] = []
      for (const group of communeGroups) {
        for (const commune of group) {
          if (!seenCommuneKeys.has(commune.key)) {
            seenCommuneKeys.add(commune.key)
            uniqueCommunes.push(commune)
          }
        }
      }
      uniqueCommunes.sort((a, b) =>
        a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })
      )

      return {
        kind: 'departments',
        parentLevel: 'region',
        maxDepth: 3,
        depth: 3,
        items: [...mappedDepts, ...uniqueEpcis, ...uniqueCommunes],
      }
    }
  }

  // Department: depth 1 = EPCIs, depth 2 = EPCIs + Communes (each linked to its parent EPCI).
  if (
    (normalizedType === 'department' ||
      area.level === 'département' ||
      area.level === 'departement') &&
    area.areaCode
  ) {
    const epcis = await fetchJson<GeoEpciRow[]>(
      `${GEO_API_BASE}/epcis?codeDepartement=${encodeURIComponent(area.areaCode)}&fields=nom,code,type,population`,
      signal
    )
    if (Array.isArray(epcis) && epcis.length > 0) {
      const effectiveDepth: CollectivityDepth = requestedDepth >= 2 ? 2 : 1
      const mappedEpcis = mapEpciRows(epcis, { depth: 1 })
      if (effectiveDepth === 1) {
        return {
          kind: 'epcis',
          parentLevel: 'department',
          maxDepth: 2,
          depth: 1,
          items: mappedEpcis,
        }
      }

      const epciNameByCode = new Map<string, string>()
      for (const row of epcis) {
        if (row.code && row.nom) epciNameByCode.set(row.code, row.nom)
      }

      const communes = await fetchJson<GeoCommuneRow[]>(
        `${GEO_API_BASE}/departements/${encodeURIComponent(area.areaCode)}/communes?fields=nom,code,siren,population,codesPostaux,centre,codeEpci`,
        signal
      )
      const mappedCommunes = mapCommuneRows(communes ?? [], {
        depth: 2,
        epciNameByCode,
      })

      return {
        kind: 'epcis',
        parentLevel: 'department',
        maxDepth: 2,
        depth: 2,
        items: [...mappedEpcis, ...mappedCommunes],
      }
    }
  }

  // 3. Fallback for syndicat mixte / PETR: propose EPCIs in the same department.
  if (area.deptCode) {
    const epcis = await fetchJson<GeoEpciRow[]>(
      `${GEO_API_BASE}/epcis?codeDepartement=${encodeURIComponent(area.deptCode)}&fields=nom,code,type,population`,
      signal
    )
    if (Array.isArray(epcis) && epcis.length > 0) {
      return {
        kind: 'epcis',
        parentLevel: 'other',
        maxDepth: 1,
        depth: 1,
        items: mapEpciRows(epcis, { depth: 1 }),
      }
    }
  }

  return null
}

/** Collects all descendant keys of `rootKey` recursively (arbitrary depth). */
const collectDescendantKeys = (
  rootKey: string,
  allCandidates: ChildCollectivityCandidate[]
): Set<string> => {
  const childrenByParent = new Map<string, string[]>()
  for (const c of allCandidates) {
    if (c.parentKey) {
      const list = childrenByParent.get(c.parentKey) ?? []
      list.push(c.key)
      childrenByParent.set(c.parentKey, list)
    }
  }
  const result = new Set<string>()
  const stack = [...(childrenByParent.get(rootKey) ?? [])]
  while (stack.length > 0) {
    const key = stack.pop()!
    if (!result.has(key)) {
      result.add(key)
      const kids = childrenByParent.get(key)
      if (kids) stack.push(...kids)
    }
  }
  return result
}

/** Collects all ancestor candidates of `candidate` recursively up to depth 1. */
const collectAncestors = (
  candidate: ChildCollectivityCandidate,
  byKey: Map<string, ChildCollectivityCandidate>
): ChildCollectivityCandidate[] => {
  const ancestors: ChildCollectivityCandidate[] = []
  const visited = new Set<string>([candidate.key])
  let current = candidate
  while (current.parentKey && !visited.has(current.parentKey)) {
    visited.add(current.parentKey)
    const parent = byKey.get(current.parentKey)
    if (!parent) break
    ancestors.push(parent)
    current = parent
  }
  return ancestors
}

/**
 * Toggles a single candidate while keeping arbitrary-depth hierarchy consistent:
 * - Selecting a node auto-selects all its ancestors up to depth 1.
 * - Deselecting a node cascades deselection to all its descendants.
 */
export const toggleChildWithHierarchy = (
  selected: ChildCollectivityCandidate[],
  candidate: ChildCollectivityCandidate,
  allCandidates: ChildCollectivityCandidate[]
): ChildCollectivityCandidate[] => {
  const byKey = new Map(allCandidates.map((c) => [c.key, c]))
  const selectedKeys = new Set(selected.map((c) => c.key))

  if (selectedKeys.has(candidate.key)) {
    const descendants = collectDescendantKeys(candidate.key, allCandidates)
    return selected.filter(
      (c) => c.key !== candidate.key && !descendants.has(c.key)
    )
  }

  const next = [...selected, candidate]
  const nextKeys = new Set(next.map((c) => c.key))
  for (const ancestor of collectAncestors(candidate, byKey)) {
    if (!nextKeys.has(ancestor.key)) {
      next.push(ancestor)
      nextKeys.add(ancestor.key)
    }
  }
  return next
}

/**
 * Toggles a branch (a parent node + all its direct children or full subtree):
 * - If all descendants of `parentKey` are selected: deselects all descendants (keeping parent).
 * - Otherwise: selects the parent, its ancestors, and all its descendants.
 */
export const toggleBranchWithHierarchy = (
  selected: ChildCollectivityCandidate[],
  parentKey: string,
  allCandidates: ChildCollectivityCandidate[]
): ChildCollectivityCandidate[] => {
  const byKey = new Map(allCandidates.map((c) => [c.key, c]))
  const parent = byKey.get(parentKey)
  if (!parent) return selected

  const descendantKeys = collectDescendantKeys(parentKey, allCandidates)
  if (descendantKeys.size === 0) {
    return toggleChildWithHierarchy(selected, parent, allCandidates)
  }

  const selectedKeys = new Set(selected.map((c) => c.key))
  const allDescendantsSelected = [...descendantKeys].every((k) =>
    selectedKeys.has(k)
  )

  if (allDescendantsSelected) {
    return selected.filter((c) => !descendantKeys.has(c.key))
  }

  const next = [...selected]
  const ensureAdded = (item: ChildCollectivityCandidate) => {
    if (!selectedKeys.has(item.key)) {
      next.push(item)
      selectedKeys.add(item.key)
    }
  }

  ensureAdded(parent)
  for (const ancestor of collectAncestors(parent, byKey)) {
    ensureAdded(ancestor)
  }
  for (const key of descendantKeys) {
    const item = byKey.get(key)
    if (item) ensureAdded(item)
  }
  return next
}
