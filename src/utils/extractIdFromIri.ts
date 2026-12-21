/**
 * Extracts the ID (UUID) from an IRI string.
 *
 * IRIs are of the form `/resource_name/uuid` (e.g., `/material_bookings/1f0f76d9-92a1-6f70-bc3c-7171d0ecd0c6`).
 * This function extracts just the UUID part.
 *
 * @param iri - The IRI string (e.g., `/material_bookings/1f0f76d9-92a1-6f70-bc3c-7171d0ecd0c6`)
 * @returns The UUID extracted from the IRI, or the original value if it's not a valid IRI format
 *
 * @example
 * extractIdFromIri('/material_bookings/1f0f76d9-92a1-6f70-bc3c-7171d0ecd0c6')
 * // Returns: '1f0f76d9-92a1-6f70-bc3c-7171d0ecd0c6'
 *
 * extractIdFromIri('1f0f76d9-92a1-6f70-bc3c-7171d0ecd0c6')
 * // Returns: '1f0f76d9-92a1-6f70-bc3c-7171d0ecd0c6' (already an ID)
 */
export function extractIdFromIri(iri: string | null | undefined): string {
  if (!iri || typeof iri !== 'string') {
    return iri || ''
  }

  const trimmed = iri.trim()

  // If it doesn't contain a slash, assume it's already just an ID
  if (!trimmed.includes('/')) {
    return trimmed
  }

  // Split by '/' and filter out empty strings, then take the last segment
  const segments = trimmed.split('/').filter(Boolean)
  const lastSegment = segments[segments.length - 1]

  // Return the last segment (UUID) or the original value if empty
  return lastSegment || trimmed
}
