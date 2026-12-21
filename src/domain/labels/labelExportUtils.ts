import { downloadBlob } from '@/utils/downloadBlob'

import {
  LABEL_HEIGHT_MM,
  LABEL_WIDTH_MM,
  buildLabelSvg,
  svgToDataUrl,
} from './labelSvgUtils'
import type { LabelFormat, LabelSpec } from './labelTypes'

/** 85 mm at 300 dpi. */
const PNG_EXPORT_WIDTH_PX = Math.round((LABEL_WIDTH_MM / 25.4) * 300)
const PNG_EXPORT_HEIGHT_PX = Math.round((LABEL_HEIGHT_MM / 25.4) * 300)

const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = url
  })

const canvasToBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob)
      } else {
        reject(new Error('Could not rasterize label canvas'))
      }
    }, 'image/png')
  })

const rasterizeLabel = async (spec: LabelSpec): Promise<HTMLCanvasElement> => {
  const svg = buildLabelSvg(spec, { pixelWidth: PNG_EXPORT_WIDTH_PX })
  const image = await loadImage(svgToDataUrl(svg))
  const canvas = document.createElement('canvas')
  canvas.width = PNG_EXPORT_WIDTH_PX
  canvas.height = PNG_EXPORT_HEIGHT_PX
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Could not get canvas context')
  }
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

const svgLabelBlob = (spec: LabelSpec): Blob =>
  new Blob([buildLabelSvg(spec)], { type: 'image/svg+xml' })

const pngLabelBlob = async (spec: LabelSpec): Promise<Blob> =>
  canvasToBlob(await rasterizeLabel(spec))

const newLabelPdf = async () => {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [LABEL_WIDTH_MM, LABEL_HEIGHT_MM],
  })
  return doc
}

const pdfLabelBlob = async (spec: LabelSpec): Promise<Blob> => {
  const doc = await newLabelPdf()
  const canvas = await rasterizeLabel(spec)
  doc.addImage(
    canvas.toDataURL('image/png'),
    'PNG',
    0,
    0,
    LABEL_WIDTH_MM,
    LABEL_HEIGHT_MM
  )
  return doc.output('blob')
}

/** Downloads one label in the requested format. */
export const exportLabel = async (
  spec: LabelSpec,
  format: LabelFormat
): Promise<void> => {
  switch (format) {
    case 'svg': {
      downloadBlob(svgLabelBlob(spec), `${spec.fileName}.svg`)
      break
    }
    case 'png': {
      downloadBlob(await pngLabelBlob(spec), `${spec.fileName}.png`)
      break
    }
    case 'pdf': {
      downloadBlob(await pdfLabelBlob(spec), `${spec.fileName}.pdf`)
      break
    }
  }
}

// A4 portrait sheet: 2 columns × 4 rows of 85×54 mm labels
const SHEET_COLS = 2
const SHEET_ROWS = 4
const SHEET_PER_PAGE = SHEET_COLS * SHEET_ROWS
const A4_WIDTH_MM = 210
const A4_HEIGHT_MM = 297
const SHEET_GUTTER_X_MM = 10
const SHEET_GUTTER_Y_MM = 8
const SHEET_MARGIN_X_MM =
  (A4_WIDTH_MM - (SHEET_COLS * LABEL_WIDTH_MM + SHEET_GUTTER_X_MM)) / 2
const SHEET_MARGIN_Y_MM =
  (A4_HEIGHT_MM -
    (SHEET_ROWS * LABEL_HEIGHT_MM + (SHEET_ROWS - 1) * SHEET_GUTTER_Y_MM)) /
  2

/** Downloads all labels as a single multi-page A4 PDF sheet. */
export const exportLabelsSheetPdf = async (
  specs: LabelSpec[],
  fileName: string
): Promise<void> => {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  for (const [index, spec] of specs.entries()) {
    if (index > 0 && index % SHEET_PER_PAGE === 0) {
      doc.addPage()
    }
    const cell = index % SHEET_PER_PAGE
    const col = cell % SHEET_COLS
    const row = Math.floor(cell / SHEET_COLS)
    const canvas = await rasterizeLabel(spec)
    doc.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      SHEET_MARGIN_X_MM + col * (LABEL_WIDTH_MM + SHEET_GUTTER_X_MM),
      SHEET_MARGIN_Y_MM + row * (LABEL_HEIGHT_MM + SHEET_GUTTER_Y_MM),
      LABEL_WIDTH_MM,
      LABEL_HEIGHT_MM
    )
  }

  downloadBlob(doc.output('blob'), `${fileName}.pdf`)
}

/** Downloads all labels as a single .zip of SVG or PNG files. */
export const exportLabelsZip = async (
  specs: LabelSpec[],
  format: 'svg' | 'png',
  zipName: string
): Promise<void> => {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()

  for (const spec of specs) {
    if (format === 'svg') {
      zip.file(`${spec.fileName}.svg`, svgLabelBlob(spec))
    } else {
      zip.file(`${spec.fileName}.png`, await pngLabelBlob(spec))
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' })
  downloadBlob(blob, `${zipName}.zip`)
}
