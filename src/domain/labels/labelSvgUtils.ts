import { encode } from 'uqr'

import { LABEL_LOGO_VIEWBOX, labelLogoSvg } from './labelLogo'
import type { LabelSpec } from './labelTypes'

/** Physical label size — 85 × 54 mm (credit-card format). */
export const LABEL_WIDTH_MM = 85
export const LABEL_HEIGHT_MM = 54

const PADDING_MM = 5
const LOGO_WIDTH_MM = 24
const QR_SIZE_MM = 28
const QR_X_MM = 52
const QR_Y_MM = 7
const QR_CENTER_X_MM = QR_X_MM + QR_SIZE_MM / 2

/** Escapes a string for safe interpolation inside SVG/XML markup. */
export const escapeXml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')

/**
 * Word-wraps `text` into at most `maxLines` lines of `maxChars` characters.
 * Words longer than `maxChars` are hard-broken; the last line is ellipsized
 * when the text overflows.
 */
export const wrapLabelText = (
  text: string,
  maxChars: number,
  maxLines: number
): string[] => {
  // Hard-break words that alone exceed the line length
  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) => {
      const chunks: string[] = []
      for (let index = 0; index < word.length; index += maxChars) {
        chunks.push(word.slice(index, index + maxChars))
      }
      return chunks
    })

  // Greedy word wrap
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (candidate.length <= maxChars) {
      current = candidate
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)

  // Truncate and ellipsize the last visible line on overflow
  if (lines.length > maxLines) {
    const truncated = lines.slice(0, maxLines)
    const last = truncated[maxLines - 1]
    truncated[maxLines - 1] =
      last.length >= maxChars ? `${last.slice(0, maxChars - 1)}…` : `${last}…`
    return truncated
  }

  return lines
}

/** Ellipsizes a single-line string at `maxChars`. */
export const ellipsize = (text: string, maxChars: number): string =>
  text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text

/**
 * Renders `url` as a QR code `<path>` positioned at (x, y) and scaled to
 * `sizeMm`. The path draws one square subpath per dark module in module
 * units, scaled via a transform so coordinates stay exact integers.
 */
export const qrToSvgPath = (
  url: string,
  x: number,
  y: number,
  sizeMm: number
): string => {
  // ECC 'M' tolerates print scuffing; border 0 — the white card provides the quiet zone
  const qr = encode(url, { ecc: 'M', border: 0 })
  const moduleSize = sizeMm / qr.size
  let d = ''
  for (let row = 0; row < qr.size; row++) {
    for (let col = 0; col < qr.size; col++) {
      if (qr.data[row][col]) {
        d += `M${col} ${row}h1v1h-1z`
      }
    }
  }
  return `<path transform="translate(${x} ${y}) scale(${moduleSize.toFixed(6)})" fill="#000" shape-rendering="crispEdges" d="${d}"/>`
}

const textLines = (
  lines: string[],
  x: number,
  firstY: number,
  lineHeight: number,
  attrs: string
): string => {
  const tspans = lines
    .map(
      (line, index) =>
        `<tspan x="${x}" y="${(firstY + index * lineHeight).toFixed(2)}">${escapeXml(line)}</tspan>`
    )
    .join('')
  return `<text ${attrs}>${tspans}</text>`
}

/**
 * Builds the full printable label as a standalone SVG string — the single
 * source of truth for the on-screen preview and every export format.
 *
 * Without options the root carries physical units (`85mm` × `54mm`) so the
 * `.svg` artifact prints at true size; with `pixelWidth` it carries explicit
 * pixel attributes, which is the cross-browser-safe way to control raster
 * resolution when drawing the SVG onto a canvas.
 */
export const buildLabelSvg = (
  spec: LabelSpec,
  opts?: { pixelWidth?: number }
): string => {
  const sizeAttrs = opts?.pixelWidth
    ? `width="${opts.pixelWidth}" height="${Math.round((opts.pixelWidth * LABEL_HEIGHT_MM) / LABEL_WIDTH_MM)}"`
    : `width="${LABEL_WIDTH_MM}mm" height="${LABEL_HEIGHT_MM}mm"`

  const logoHeight =
    (LOGO_WIDTH_MM * LABEL_LOGO_VIEWBOX.height) / LABEL_LOGO_VIEWBOX.width

  const titleLines = wrapLabelText(spec.title, 18, 2)
  const titleBottom = 21.5 + (titleLines.length - 1) * 5.2

  const subtitleLines = spec.subtitle ? wrapLabelText(spec.subtitle, 28, 2) : []
  const captionLines = wrapLabelText(spec.caption, 24, 2)

  const parts = [
    `<rect width="${LABEL_WIDTH_MM}" height="${LABEL_HEIGHT_MM}" rx="2" fill="#fff" stroke="#E2E8F0" stroke-width="0.25"/>`,
    `<svg x="${PADDING_MM}" y="6" width="${LOGO_WIDTH_MM}" height="${logoHeight.toFixed(2)}" viewBox="0 0 ${LABEL_LOGO_VIEWBOX.width} ${LABEL_LOGO_VIEWBOX.height}">${labelLogoSvg('#000')}</svg>`,
    textLines(
      titleLines,
      PADDING_MM,
      21.5,
      5.2,
      `font-family="Helvetica, Arial, sans-serif" font-weight="bold" font-size="4.2" fill="#171f33"`
    ),
    subtitleLines.length > 0
      ? textLines(
          subtitleLines,
          PADDING_MM,
          titleBottom + 4.5,
          3.8,
          `font-family="Helvetica, Arial, sans-serif" font-size="3" fill="#333"`
        )
      : '',
    textLines(
      [ellipsize(spec.monoRef, 42)],
      PADDING_MM,
      47,
      0,
      `font-family="'Courier New', Courier, monospace" font-size="2.8" fill="#555"`
    ),
    qrToSvgPath(spec.url, QR_X_MM, QR_Y_MM, QR_SIZE_MM),
    textLines(
      captionLines,
      QR_CENTER_X_MM,
      QR_Y_MM + QR_SIZE_MM + 3.5,
      3.2,
      `font-family="Helvetica, Arial, sans-serif" font-size="2.4" fill="#333" text-anchor="middle"`
    ),
  ]

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LABEL_WIDTH_MM} ${LABEL_HEIGHT_MM}" ${sizeAttrs}>${parts.filter(Boolean).join('')}</svg>`
}

/** Encodes an SVG string as a unicode-safe data URL (usable as `<img src>`). */
export const svgToDataUrl = (svg: string): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
