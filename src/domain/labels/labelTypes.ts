/** Downloadable formats offered for every label. */
export type LabelFormat = 'pdf' | 'svg' | 'png'

/**
 * Everything needed to render one printable label.
 * Preview and all export formats derive from the same spec.
 */
export type LabelSpec = {
  /** Bold main line, wrapped to max 2 lines */
  title: string
  /** Optional secondary line (booking: "avec X · dates"; unit: material name) */
  subtitle?: string
  /** Monospace reference line (material slug, unit short ref, #bookingSlug) */
  monoRef: string
  /** Absolute URL encoded in the QR code */
  url: string
  /** Caption under the QR ("Scannez pour ouvrir …") */
  caption: string
  /** Base filename without extension */
  fileName: string
}
