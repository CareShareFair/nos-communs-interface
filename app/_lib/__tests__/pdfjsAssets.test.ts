import { describe, expect, it } from 'vitest'

import { resolvePdfjsAsset } from '../pdfjsAssets'

describe('resolvePdfjsAsset', () => {
  it.each([
    [['standard_fonts', 'FoxitSans.pfb'], 'application/x-font-type1'],
    [['standard_fonts', 'LiberationSans-Regular.ttf'], 'font/ttf'],
    [['cmaps', '78-EUC-H.bcmap'], 'application/octet-stream'],
    [['wasm', 'openjpeg.wasm'], 'application/wasm'],
    [['wasm', 'openjpeg_nowasm_fallback.js'], 'text/javascript; charset=utf-8'],
    [['iccs', 'CGATS001Compat-v2-micro.icc'], 'application/vnd.iccprofile'],
  ])('serves %j as %s', (segments, contentType) => {
    expect(resolvePdfjsAsset(segments)).toEqual({
      relativePath: segments.join('/'),
      contentType,
    })
  })

  it.each([
    [['build', 'pdf.mjs']],
    [['standard_fonts', '..', 'package.json']],
    [['..', 'maplibre-gl', 'package.json']],
    [['standard_fonts', 'LICENSE_FOXIT']],
    [['standard_fonts']],
    [['standard_fonts', 'a', 'b.pfb']],
    [['standard_fonts', 'Foxit/Sans.pfb']],
    [['standard_fonts', 'Foxit\\Sans.pfb']],
    [['standard_fonts', '']],
    [[]],
  ])('rejects %j', (segments) => {
    expect(resolvePdfjsAsset(segments)).toBeNull()
  })
})
