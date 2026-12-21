import { describe, expect, it } from 'vitest'

import {
  buildLabelSvg,
  ellipsize,
  escapeXml,
  qrToSvgPath,
  svgToDataUrl,
  wrapLabelText,
} from './labelSvgUtils'
import type { LabelSpec } from './labelTypes'

const spec: LabelSpec = {
  title: 'Rail de guidage Festool FS 1400/2',
  monoRef: 'rail-de-guidage-festool-fs-1400-2',
  url: 'https://communo.app/pooling/rail-de-guidage-festool-fs-1400-2',
  caption: "Scannez pour ouvrir l'annonce",
  fileName: 'etiquette-rail-de-guidage-festool-fs-1400-2',
}

describe('wrapLabelText', () => {
  it('keeps short text on one line', () => {
    expect(wrapLabelText('Perceuse', 18, 2)).toEqual(['Perceuse'])
  })

  it('wraps on word boundaries', () => {
    expect(wrapLabelText('Rail de guidage Festool', 18, 2)).toEqual([
      'Rail de guidage',
      'Festool',
    ])
  })

  it('ellipsizes overflowing text on the last line', () => {
    const lines = wrapLabelText(
      'Un nom de matériel vraiment beaucoup trop long pour tenir sur une étiquette de cette taille avec autant de mots dedans',
      18,
      2
    )
    expect(lines).toHaveLength(2)
    expect(lines[1].endsWith('…')).toBe(true)
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(18)
    }
  })

  it('hard-breaks single words longer than the line', () => {
    const lines = wrapLabelText('a'.repeat(60), 18, 2)
    expect(lines).toHaveLength(2)
    expect(lines[0]).toBe('a'.repeat(18))
    expect(lines[1].endsWith('…')).toBe(true)
  })

  it('returns an empty list for blank input', () => {
    expect(wrapLabelText('   ', 18, 2)).toEqual([])
  })
})

describe('ellipsize', () => {
  it('leaves short strings intact', () => {
    expect(ellipsize('abc', 5)).toBe('abc')
  })

  it('truncates long strings with an ellipsis', () => {
    expect(ellipsize('abcdefgh', 5)).toBe('abcd…')
    expect(ellipsize('abcdefgh', 5)).toHaveLength(5)
  })
})

describe('escapeXml', () => {
  it('escapes all XML special characters', () => {
    expect(escapeXml(`<a & "b" 'c'>`)).toBe(
      '&lt;a &amp; &quot;b&quot; &apos;c&apos;&gt;'
    )
  })
})

describe('qrToSvgPath', () => {
  it('renders a positioned, scaled path of square modules', () => {
    const path = qrToSvgPath('https://communo.app', 52, 7, 28)
    expect(path).toContain('<path transform="translate(52 7) scale(')
    expect(path).toContain('h1v1h-1z')
    expect(path).toContain('fill="#000"')
  })

  it('is deterministic', () => {
    expect(qrToSvgPath('https://communo.app', 0, 0, 28)).toBe(
      qrToSvgPath('https://communo.app', 0, 0, 28)
    )
  })
})

describe('buildLabelSvg', () => {
  it('produces a standalone SVG with physical print units by default', () => {
    const svg = buildLabelSvg(spec)
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
    expect(svg).toContain('viewBox="0 0 85 54"')
    expect(svg).toContain('width="85mm" height="54mm"')
    expect(svg).toContain('Rail de guidage')
    expect(svg).toContain('rail-de-guidage-festool-fs-1400-2')
    expect(svg).toContain('Scannez pour ouvrir')
  })

  it('uses explicit pixel attributes for rasterization', () => {
    const svg = buildLabelSvg(spec, { pixelWidth: 1004 })
    expect(svg).toContain('width="1004" height="638"')
  })

  it('escapes XML special characters from the spec', () => {
    const svg = buildLabelSvg({ ...spec, title: 'Scie & <rabot>' })
    expect(svg).toContain('Scie &amp; &lt;rabot&gt;')
    expect(svg).not.toContain('<rabot>')
  })

  it('renders the optional subtitle', () => {
    const withSubtitle = buildLabelSvg({ ...spec, subtitle: 'avec Louise B.' })
    expect(withSubtitle).toContain('avec Louise B.')
    expect(buildLabelSvg(spec)).not.toContain('avec Louise B.')
  })

  it('keeps the variant on the first subtitle line within 2 lines, even with a long material name', () => {
    const svg = buildLabelSvg({
      ...spec,
      title: 'Unité 1',
      subtitle: 'Rouge · M · Rail de guidage Festool FS 1400/2',
    })
    const subtitleBlock = svg.match(
      /<text font-family="Helvetica, Arial, sans-serif" font-size="3" fill="#333">(.*?)<\/text>/
    )
    const subtitleLines = subtitleBlock?.[1].match(
      /<tspan[^>]*>(.*?)<\/tspan>/g
    )
    expect(subtitleLines).toHaveLength(2)
    expect(subtitleLines?.[0]).toContain('Rouge · M')
  })

  it('is deterministic for the same spec', () => {
    expect(buildLabelSvg(spec)).toBe(buildLabelSvg(spec))
  })
})

describe('svgToDataUrl', () => {
  it('encodes as a unicode-safe data URL', () => {
    const url = svgToDataUrl('<svg>é</svg>')
    expect(url.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true)
    expect(decodeURIComponent(url.split(',')[1])).toBe('<svg>é</svg>')
  })
})
