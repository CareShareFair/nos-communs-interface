import { afterEach, describe, expect, it, vi } from 'vitest'

import { reservePdfTab, showPdfInTab } from '../contractTemplatePdfPreview'

// jsdom has no object URLs.
URL.createObjectURL ??= () => ''
URL.revokeObjectURL ??= () => undefined

describe('PDF preview tab', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('opens the tab during the click, then loads the PDF into it without leaving the app', () => {
    const tab = {
      opener: {},
      location: { href: '' },
      close: vi.fn(),
    } as unknown as Window
    const open = vi.spyOn(window, 'open').mockReturnValue(tab)
    const before = window.location.href
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:pdf')

    const reserved = reservePdfTab()
    showPdfInTab(reserved, new Blob(['%PDF'], { type: 'application/pdf' }))

    expect(open).toHaveBeenCalledWith('', '_blank')
    expect(tab.opener).toBeNull()
    expect(tab.location.href).toBe('blob:pdf')
    expect(window.location.href).toBe(before)
  })

  it('downloads the PDF when the browser blocked the tab', () => {
    vi.spyOn(window, 'open').mockReturnValue(null)
    const before = window.location.href
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:pdf')
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)

    showPdfInTab(
      reservePdfTab(),
      new Blob(['%PDF'], { type: 'application/pdf' })
    )

    expect(click).toHaveBeenCalledOnce()
    expect(window.location.href).toBe(before)
  })
})
