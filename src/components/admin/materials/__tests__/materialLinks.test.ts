import { describe, expect, it } from 'vitest'

import {
  materialEditHref,
  materialLogBookHref,
  materialPeekHref,
  materialPublicHref,
} from '../materialLinks'

describe('the links of a material row', () => {
  it('leads to its public page, its admin edit page and its maintenance log', () => {
    expect(materialPublicHref('perceuse')).toBe('/pooling/perceuse')
    expect(materialEditHref('perceuse')).toBe('/admin/materials/perceuse/edit')
    expect(materialLogBookHref('perceuse')).toBe(
      '/my/materials/perceuse/log-book'
    )
  })

  it('opens a record in the preview of the list', () => {
    expect(materialPeekHref('/materials/perceuse')).toBe(
      '/admin/materials?peek=%2Fmaterials%2Fperceuse'
    )
  })
})
