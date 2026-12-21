import { env } from '@/config/env'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

/**
 * Public origin the QR codes point to. Mirrors `app/_lib/site.ts` SITE_URL
 * (same env var, same production fallback).
 */
const baseUrl = (): string =>
  (env.SITE_URL ?? 'https://communo.app').replace(/\/$/, '')

/** Public listing page of a material. */
export const materialLabelUrl = (slug: string): string =>
  `${baseUrl()}${generatePath(PoolingRoutes.Show, { slug })}`

/**
 * Owner log book of one unit. The `instance` query param carries the full
 * instance IRI, matching the log-book view's instance selector round-trip.
 */
export const instanceLabelUrl = (slug: string, instanceIri: string): string =>
  `${baseUrl()}${generatePath(PoolingRoutes.MaterialMaintenanceLogBook, {
    slug,
  })}?instance=${encodeURIComponent(instanceIri)}`

export const managementLabelFileName = (materialSlug: string): string =>
  `etiquette-gestion-${fileNameSafe(materialSlug)}`

/** Booking detail page (personal route — works for both parties). */
export const bookingLabelUrl = (bookingId: string): string =>
  `${baseUrl()}${generatePath(PoolingRoutes.MyBookingShow, {
    id: extractIdFromIri(bookingId),
  })}`

/** Sanitizes a fragment for use inside a downloaded filename. */
const fileNameSafe = (value: string): string =>
  value
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/g, '')
    .replaceAll(/[^a-zA-Z0-9-_]+/g, '-')
    .replaceAll(/-{2,}/g, '-')
    .replaceAll(/^-+|-+$/g, '')
    .toLowerCase()

export const materialLabelFileName = (materialSlug: string): string =>
  `etiquette-${fileNameSafe(materialSlug)}`

export const unitLabelFileName = (
  materialSlug: string,
  unit: { serialNumber?: string | null; index: number; variant?: string }
): string => {
  const base = `etiquette-${fileNameSafe(materialSlug)}-${
    unit.serialNumber
      ? fileNameSafe(unit.serialNumber)
      : `unite-${unit.index + 1}`
  }`
  return unit.variant ? `${base}-${fileNameSafe(unit.variant)}` : base
}

export const unitsLabelsFileName = (materialSlug: string): string =>
  `etiquettes-${fileNameSafe(materialSlug)}-unites`

export const bookingLabelFileName = (bookingSlug: string): string =>
  `etiquette-reservation-${fileNameSafe(bookingSlug)}`
