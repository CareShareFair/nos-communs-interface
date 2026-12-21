export interface CollectivitySearchHit {
  siret: string
  siren: string
  name: string
  city: string | null
  postalCode: string | null
  address: string | null
  latitude: string | null
  longitude: string | null
  levelLabel: string | null
}

export interface CollectivityLocation {
  address: string
  latitude: string
  longitude: string
}

const API_BASE = 'https://recherche-entreprises.api.gouv.fr/search'

const SIRET_REGEX = /^\d{14}$/

/** True when the input only contains digits and whitespace (user is typing/pasting a SIRET). */
export const isSiretInput = (raw: string): boolean => {
  const trimmed = raw.trim()
  return trimmed.length > 0 && /^[\d\s]+$/.test(trimmed)
}

const formatDisplayName = (raw: string): string => {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  // The registry often returns ALL CAPS ("COMMUNE DE CLISSON"). Keep acronyms intact when mixed-case.
  if (trimmed === trimmed.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .replace(/(^|[\s'-])(\p{L})/gu, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`)
  }
  return trimmed
}

const extractLevelLabel = (
  complements: Record<string, unknown> | undefined
): string | null => {
  const ct = complements?.collectivite_territoriale as
    | Record<string, unknown>
    | undefined
  const niveau = typeof ct?.niveau === 'string' ? ct.niveau.trim() : ''
  if (!niveau) return null
  return niveau.charAt(0).toUpperCase() + niveau.slice(1)
}

const toNonEmptyString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null

const toCoordString = (value: unknown): string | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))) {
    return value.trim()
  }
  return null
}

export const parseCollectivityResults = (
  payload: unknown
): CollectivitySearchHit[] => {
  if (!payload || typeof payload !== 'object') return []
  const results = (payload as { results?: unknown }).results
  if (!Array.isArray(results)) return []

  const hits: CollectivitySearchHit[] = []
  for (const item of results) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const siege = (record.siege ?? {}) as Record<string, unknown>
    const siret = typeof siege.siret === 'string' ? siege.siret.trim() : ''
    const siren = typeof record.siren === 'string' ? record.siren.trim() : ''
    if (!SIRET_REGEX.test(siret) || !siren) continue

    const rawName =
      toNonEmptyString(record.nom_complet) ??
      toNonEmptyString(record.nom_raison_sociale)
    if (!rawName) continue

    const city = toNonEmptyString(siege.libelle_commune)
    const postalCode = toNonEmptyString(siege.code_postal)
    const address =
      toNonEmptyString(siege.adresse) ??
      ([postalCode, city].filter(Boolean).join(' ') || null)

    hits.push({
      siret,
      siren,
      name: formatDisplayName(rawName),
      city: city ? formatDisplayName(city) : null,
      postalCode,
      address,
      latitude: toCoordString(siege.latitude),
      longitude: toCoordString(siege.longitude),
      levelLabel: extractLevelLabel(
        record.complements as Record<string, unknown> | undefined
      ),
    })
  }
  return hits
}

export const searchCollectivitiesByQuery = async (
  query: string,
  signal?: AbortSignal
): Promise<CollectivitySearchHit[]> => {
  const trimmed = query.trim()
  if (trimmed.length < 2) return []

  const params = new URLSearchParams({
    q: trimmed,
    est_collectivite_territoriale: 'true',
    etat_administratif: 'A',
    per_page: '8',
  })

  const response = await fetch(`${API_BASE}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) {
    return []
  }
  const payload = await response.json()
  return parseCollectivityResults(payload)
}

export const fetchCollectivityLocationBySiret = async (
  siret: string,
  signal?: AbortSignal
): Promise<CollectivityLocation | null> => {
  const clean = siret.replace(/\D/g, '')
  if (!SIRET_REGEX.test(clean)) return null

  const params = new URLSearchParams({
    q: clean,
    per_page: '1',
  })
  const response = await fetch(`${API_BASE}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) return null
  const payload = await response.json()
  const hit = parseCollectivityResults(payload)[0]
  if (!hit?.address || !hit.latitude || !hit.longitude) return null

  return {
    address: hit.address,
    latitude: hit.latitude,
    longitude: hit.longitude,
  }
}

