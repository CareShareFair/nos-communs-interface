import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PDFPageProxy } from 'pdfjs-dist'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { SignatureZonesStep } from '../SignatureZonesStep'
import { requiredZoneIds } from '../signatureZonesUtils'
import type { UsePdfDocumentResult } from '../usePdfDocument'
import { useSignatureZones } from '../useSignatureZones'
import { fakeT, mockOverlayRect, renderWithChakra } from './zonesTestUtils'

vi.mock('react-i18next', async () => {
  const { fakeT } = await import('./zonesTestUtils')
  return { useTranslation: () => ({ t: fakeT }) }
})

vi.mock('../pdfDocumentLoader', () => ({
  createOutputScale: () =>
    Promise.resolve({ sx: 1, sy: 1, scaled: false, limitCanvas: () => false }),
}))

const page = {
  getViewport: ({ scale }: { scale: number }) => ({
    width: 595 * scale,
    height: 842 * scale,
  }),
  render: () => ({ cancel: () => {}, promise: new Promise(() => {}) }),
} as unknown as PDFPageProxy

const pdf = (overrides: Partial<UsePdfDocumentResult> = {}) => ({
  numPages: 2,
  loading: false,
  error: null,
  getPage: () => Promise.resolve(page),
  reload: vi.fn(),
  ...overrides,
})

const REQUIRED = requiredZoneIds({ owner: true, borrower: true })

const Harness = ({ document }: { document: UsePdfDocumentResult }) => {
  const zones = useSignatureZones({
    required: REQUIRED,
    numPages: document.numPages,
  })
  return (
    <SignatureZonesStep
      pdf={document}
      zones={zones}
      partyNames={{ 'owner:0': 'Cyril Martin', borrower: 'Marion Leroy' }}
      footer={<button type="button">validate</button>}
      originalUrl="https://files.example/contract.pdf"
    />
  )
}

const pageGroup = (n: number) =>
  screen.getByRole('group', { name: new RegExp(`"page":${n},`) })

describe('SignatureZonesStep', () => {
  it('shows every page with its overlay, the zones panel and the footer', async () => {
    renderWithChakra(<Harness document={pdf()} />)

    expect(await screen.findByTestId('pdf-page-1')).toBeInTheDocument()
    expect(screen.getByTestId('pdf-page-2')).toBeInTheDocument()
    expect(pageGroup(1)).toBeInTheDocument()
    expect(pageGroup(2)).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(4)
    expect(screen.getAllByText('Cyril Martin')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'validate' })).toBeInTheDocument()
    // The zoom labels of the template preview are reused.
    expect(
      screen.getByRole('button', {
        name: 'contracts.templates.editor.preview.zoomIn',
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: /contracts\.templates\.editor\.preview\.fitWidth/,
      })
    ).toBeInTheDocument()
  })

  it('places the active zone on the page clicked and moves on to the next one', async () => {
    renderWithChakra(<Harness document={pdf()} />)
    await screen.findByTestId('pdf-page-2')
    const second = pageGroup(2)
    mockOverlayRect(second)

    fireEvent.click(second, { clientX: 100, clientY: 200 })

    const ownerText = screen.getByRole('radio', { name: /label\.ownerText/ })
    expect(ownerText).toHaveTextContent(
      fakeT('pooling.booking.externalDocument.zones.panel.onPage', { page: 2 })
    )
    expect(
      screen.getByRole('radio', { name: /label\.ownerSignature/ })
    ).toHaveAttribute('aria-checked', 'true')
    expect(screen.getAllByRole('status')[1]).toHaveTextContent(
      'zones.announce.placed'
    )
  })

  it('moves between pages from the toolbar', async () => {
    renderWithChakra(<Harness document={pdf()} />)
    await screen.findByTestId('pdf-page-2')

    const next = screen.getByRole('button', {
      name: 'pooling.booking.externalDocument.zones.toolbar.nextPage',
    })
    await userEvent.click(next)

    expect(
      screen.getByText(
        fakeT('pooling.booking.externalDocument.zones.toolbar.pageOf', {
          page: 2,
          count: 2,
        })
      )
    ).toBeInTheDocument()
    expect(next).toBeDisabled()
  })

  it('takes the focus along to the page PageDown and PageUp scroll to', async () => {
    renderWithChakra(<Harness document={pdf()} />)
    await screen.findByTestId('pdf-page-2')
    pageGroup(1).focus()

    await userEvent.keyboard('{PageDown}')
    expect(pageGroup(2)).toHaveFocus()
    // Enter places on the page shown and announced, not the one left behind.
    await userEvent.keyboard('{Enter}')
    expect(
      screen.getByRole('radio', { name: /label\.ownerText/ })
    ).toHaveTextContent(
      fakeT('pooling.booking.externalDocument.zones.panel.onPage', { page: 2 })
    )

    await userEvent.keyboard('{PageUp}')
    expect(pageGroup(1)).toHaveFocus()
  })

  it('sends the focus back to the panel when Escape leaves a zone', async () => {
    renderWithChakra(<Harness document={pdf()} />)
    await screen.findByTestId('pdf-page-1')
    pageGroup(1).focus()
    await userEvent.keyboard('{Enter}')

    const zone = screen.getByRole('button', { name: /describe\.placed/ })
    act(() => zone.focus())
    await userEvent.keyboard('{Escape}')

    await waitFor(() =>
      expect(screen.getByRole('radio', { checked: true })).toHaveFocus()
    )
  })

  it('focuses the radio of the zone Delete removed, now the one to place again', async () => {
    renderWithChakra(<Harness document={pdf()} />)
    await screen.findByTestId('pdf-page-1')
    pageGroup(1).focus()
    // Every zone placed: none is active any more.
    await userEvent.keyboard('{Enter}{Enter}{Enter}{Enter}')
    expect(screen.queryByRole('radio', { checked: true })).toBeNull()

    const borrowerSignature = screen.getByRole('button', {
      name: /describe\.placed.*label\.borrowerSignature/,
    })
    act(() => borrowerSignature.focus())
    await userEvent.keyboard('{Delete}')

    const radio = screen.getByRole('radio', {
      name: /label\.borrowerSignature/,
    })
    expect(radio).toHaveAttribute('aria-checked', 'true')
    await waitFor(() => expect(radio).toHaveFocus())
  })

  it('offers a retry and the original file when the document cannot be shown', async () => {
    const document = pdf({ numPages: 0, error: 'network' })
    renderWithChakra(<Harness document={document} />)

    expect(
      screen.getByText('pooling.booking.externalDocument.zones.error.network')
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', {
        name: 'pooling.booking.externalDocument.zones.error.retry',
      })
    )
    expect(document.reload).toHaveBeenCalled()
    expect(
      screen.getByRole('link', {
        name: 'pooling.booking.externalDocument.zones.error.downloadOriginal',
      })
    ).toHaveAttribute('href', 'https://files.example/contract.pdf')
  })
})
