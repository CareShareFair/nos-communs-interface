import type { ImageImportData } from '../types'

export const PriceParser = {
  parse(value: unknown): number | null {
    if (value === null || value === undefined || value === '') {
      return null
    }

    const cleanValue = String(value)
      .replaceAll(/[€$£¥₹]/g, '')
      .replaceAll(/[,\s]/g, '.')
      .replaceAll(/\.+/g, '.')
      .trim()

    const parsed = Number.parseFloat(cleanValue)
    return Number.isNaN(parsed) || parsed < 0 ? null : parsed
  },
}

export class ImageParser {
  constructor(private maxImages: number = 10) {}

  private validateUrl(url: string): string | null {
    if (!url) return null

    try {
      const cleanUrl = url
        .trim()
        .replaceAll(/^["']|["']$/g, '')
        .replaceAll(/[<>]/g, '')

      const lower = cleanUrl.toLowerCase()
      if (lower.startsWith('data:image/') && lower.includes(';base64,')) {
        return cleanUrl
      }

      if (cleanUrl.startsWith('/material_images/')) {
        const pathPattern = /^\/material_images\/[a-f0-9-]+$/
        if (pathPattern.test(cleanUrl)) {
          return cleanUrl
        }
        return null
      }

      const urlObj = new URL(cleanUrl)

      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        return null
      }

      return cleanUrl
    } catch {
      return null
    }
  }

  /**
   * Extrait des jetons d'image sans couper les data URL sur `;` (ex. data:image/jpeg;base64,...).
   * Supporte le format "URL (légende)".
   */
  private splitImageString(text: string): string[] {
    const trimmed = text.trim()
    if (!trimmed) return []

    const tokens: string[] = []
    let s = trimmed

    while (s.length > 0) {
      s = s.replace(/^[\s,;|\n\t]+/, '')
      if (!s) break

      const dataIdx = s.search(/data:image\//i)
      const httpIdx = s.search(/https?:\/\//i)
      const pathIdx = s.search(/\/material_images\//i)

      const candidates: { type: 'data' | 'http' | 'path'; idx: number }[] = []
      if (dataIdx >= 0) candidates.push({ type: 'data', idx: dataIdx })
      if (httpIdx >= 0) candidates.push({ type: 'http', idx: httpIdx })
      if (pathIdx >= 0) candidates.push({ type: 'path', idx: pathIdx })

      if (candidates.length === 0) break

      candidates.sort((a, b) => a.idx - b.idx)
      const first = candidates[0]!

      if (first.idx > 0) {
        s = s.slice(first.idx)
        continue
      }

      if (first.type === 'data') {
        const lower = s.toLowerCase()
        const b64Idx = lower.indexOf(';base64,')
        if (b64Idx === -1) {
          s = s.slice(11)
          continue
        }
        const payloadStart = b64Idx + ';base64,'.length
        let end = s.length
        for (let i = payloadStart; i < s.length; i++) {
          if (s[i] === ',') {
            const after = s.slice(i + 1).replace(/^[\s,]+/, '')
            if (
              /^(https?:\/\/|data:image\/|\/material_images\/)/i.test(after)
            ) {
              end = i
              break
            }
          }
          if (/\s/.test(s[i]!)) {
            const after = s.slice(i).replace(/^\s+/, '')
            if (
              /^(data:image\/|https?:\/\/|\/material_images\/)/i.test(after)
            ) {
              end = i
              break
            }
          }
        }
        tokens.push(s.slice(0, end).trim())
        s = s.slice(end).replace(/^[\s,]+/, '')
        continue
      }

      if (first.type === 'http') {
        const m = s.match(/^(https?:\/\/[^\s,;|\n\t]+)(\s*\([^)]+\))?/i)
        if (m?.[0]) {
          tokens.push(m[0])
          s = s.slice(m[0].length)
          continue
        }
      }

      if (first.type === 'path') {
        const m = s.match(/^(\/material_images\/[a-f0-9-]+)(\s*\([^)]+\))?/i)
        if (m?.[0]) {
          tokens.push(m[0])
          s = s.slice(m[0].length)
          continue
        }
      }

      s = s.slice(1)
    }

    return tokens.map((t) => t.trim()).filter((t) => t.length > 0)
  }

  private parseToken(token: string): string | ImageImportData | null {
    const legendMatch = token.match(/^(.*?)\s*\(([^)]+)\)$/)
    let urlPart = token
    let legend: string | undefined

    if (legendMatch) {
      urlPart = legendMatch[1]!.trim()
      legend = legendMatch[2]!.trim()
    }

    const cleanUrl = this.validateUrl(urlPart)
    if (!cleanUrl) return null

    if (legend) {
      return {
        url: cleanUrl,
        legend,
      }
    }

    return cleanUrl
  }

  private parseImageString(value: unknown): (string | ImageImportData)[] {
    if (!value) return []

    const text = String(value).trim()
    if (!text) return []

    const potentialTokens = this.splitImageString(text)

    const parsedImages = potentialTokens
      .map((token) => this.parseToken(token))
      .filter((img) => img !== null) as (string | ImageImportData)[]

    return parsedImages
  }

  parseImages(
    rowData: unknown[],
    columnMapping: { [key: string]: string }
  ): (string | ImageImportData)[] {
    const images: (string | ImageImportData)[] = []

    const imageColumnIndex = Object.entries(columnMapping).find(
      ([, field]) => field === 'images'
    )?.[0]
    if (imageColumnIndex !== undefined) {
      const imageColumnValue = rowData[Number.parseInt(imageColumnIndex, 10)]
      if (imageColumnValue) {
        const commaSeparatedImages = this.parseImageString(imageColumnValue)
        images.push(...commaSeparatedImages)
      }
    }

    // Déduplication par URL
    const seenUrls = new Set<string>()
    const uniqueImages: (string | ImageImportData)[] = []

    for (const img of images) {
      const url = typeof img === 'string' ? img : img.url
      if (!seenUrls.has(url)) {
        seenUrls.add(url)
        uniqueImages.push(img)
      }
    }

    return uniqueImages.slice(0, this.maxImages)
  }
}

export const RowIdGenerator = {
  generate(index: number, name: string): string {
    const timestamp = Date.now()
    const nameHash = name
      .slice(0, 10)
      .replaceAll(/[^a-zA-Z0-9]/g, '')
      .toLowerCase()
    return `row_${timestamp}_${index}_${nameHash}`
  },
}
