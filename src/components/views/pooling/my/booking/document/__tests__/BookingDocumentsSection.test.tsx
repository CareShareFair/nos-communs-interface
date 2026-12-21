import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BookingContractTemplateSource } from '@/graphql/api/generated'

import { renderWithChakra } from '../external/__tests__/zonesTestUtils'
import type { BookingForDocuments } from '../types'

vi.mock('react-i18next', async () => {
  const { fakeT } = await import('../external/__tests__/zonesTestUtils')
  return { useTranslation: () => ({ t: fakeT, i18n: { language: 'fr' } }) }
})

let flagOn = true
vi.mock('@/hooks/featureFlags/useContractTemplatesFeature', () => ({
  useContractTemplatesFeature: () => flagOn,
}))

vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ token: 'jwt' }) }))
vi.mock('@/domain/labels/BookingLabelDocumentRow', () => ({
  BookingLabelDocumentRow: () => null,
}))
vi.mock('@/components/molecules/Dialog/ConfirmDialog', () => ({
  ConfirmDialog: ({
    open,
    title,
    onConfirm,
  }: {
    open: boolean
    title: string
    onConfirm: () => void
  }) =>
    open ? (
      <div role="alertdialog" aria-label={title}>
        <button type="button" onClick={onConfirm}>
          confirm
        </button>
      </div>
    ) : null,
}))
vi.mock('../useBookingDocumentsMutations', () => ({
  useBookingDocumentsMutations: () => ({
    onRegenerateContract: vi.fn(),
    onSendForSignature: vi.fn(),
    regenerating: false,
    sendingForSignature: false,
  }),
}))
const refetchBooking = vi.fn()
vi.mock('../useBookingDocumentsLiveUpdates', () => ({
  useBookingDocumentsLiveUpdates: () => ({ refetchBooking }),
}))
// The real dialog loads pdf.js and runs queries: a stub shows which step it opened on.
vi.mock('../external/LazyUploadBookingDocumentDialog', () => ({
  LazyUploadBookingDocumentDialog: ({
    step,
    onClose,
    finalFocusEl,
  }: {
    step: string | null
    onClose: () => void
    finalFocusEl?: () => HTMLElement | null
  }) =>
    step ? (
      <button
        type="button"
        onClick={() => {
          onClose()
          // What the real dialog does once unmounted.
          finalFocusEl?.()?.focus()
        }}
      >
        {`upload dialog on ${step}`}
      </button>
    ) : null,
}))
// Nos Communs : le panneau des documents (contrat, récapitulatif) a ses propres tests.
vi.mock('@/nosCommuns/documents/DocumentsPret', () => ({
  DocumentsPret: () => <div>documents-nos-communs</div>,
}))
vi.mock('../useDocumensoLanguage', () => ({
  useDocumensoLanguage: () => ({ ready: true, primer: null }),
}))

import { BookingDocumentsSection } from '../BookingDocumentsSection'

type Contract = NonNullable<BookingForDocuments['contract']>

const DOCS = 'pooling.booking.show.documents'
const EXTERNAL = `${DOCS}.external`

const awaitingUpload: Partial<Contract> = {
  generationStatus: 'awaiting_upload',
  documentSource: BookingContractTemplateSource.External,
  documentTerm: 'Convention',
}

const uploaded: Partial<Contract> = {
  generationStatus: 'ready',
  documentSource: BookingContractTemplateSource.External,
  documentTerm: 'Convention',
  pdfDocument: { id: '/documents/d1', contentUrl: 'https://s3/original.pdf' },
  isReport: false,
  sentForSignature: false,
  ownerAlreadySigned: false,
  borrowerAlreadySigned: false,
  ownerSignatoryNames: [],
}

const booking = (
  contract: Partial<Contract> | undefined,
  status = 'confirmed',
  contractSignatureStatus = 'Pending'
) =>
  ({
    id: 'b1',
    status,
    contractSignatureStatus,
    effectiveDocumentTerm: 'Convention',
    circle: null,
    user: { id: '/users/u1' },
    contract: contract
      ? ({ id: '/material_booking_contracts/c1', ...contract } as Contract)
      : undefined,
  }) as unknown as BookingForDocuments

const renderSection = (target: BookingForDocuments, isOwner = true) =>
  renderWithChakra(
    <BookingDocumentsSection
      booking={target}
      isOwner={isOwner}
      bookingIri="/material_bookings/b1"
      bgCard="white"
      iframeBg="white"
      labelBooking={{} as never}
      counterpartName="Marion"
      locale="fr"
    />
  )

const SEND = 'pooling.booking.show.signature.send'

describe('BookingDocumentsSection — external document', () => {
  beforeEach(() => {
    flagOn = true
    refetchBooking.mockClear()
  })

  describe('awaiting the upload', () => {
    it('asks the owner to upload the document', () => {
      renderSection(booking(awaitingUpload))

      expect(
        screen.getByRole('button', { name: `${EXTERNAL}.awaitingUpload.cta` })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: SEND })
      ).not.toBeInTheDocument()
    })

    it('opens the upload dialog on the file step', async () => {
      const user = userEvent.setup()
      renderSection(booking(awaitingUpload))

      await user.click(
        screen.getByRole('button', { name: `${EXTERNAL}.awaitingUpload.cta` })
      )

      expect(
        screen.getByRole('button', { name: 'upload dialog on upload' })
      ).toBeInTheDocument()
    })

    it('still offers the upload once the material is returned', () => {
      renderSection(booking(awaitingUpload, 'returned'))

      expect(
        screen.getByRole('button', { name: `${EXTERNAL}.awaitingUpload.cta` })
      ).toBeInTheDocument()
    })

    it('tells the borrower the community has to upload it', () => {
      renderSection(booking(awaitingUpload), false)

      expect(
        screen.getByText(
          `${EXTERNAL}.awaitingUpload.borrowerHint {"term":"Convention"}`
        )
      ).toBeInTheDocument()
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    describe('for a report community', () => {
      const report = () =>
        ({
          ...booking({ ...awaitingUpload, documentTerm: null as never }),
          contractSignatureStatus: 'NotRequired',
          effectiveDocumentTerm: null,
        }) as unknown as BookingForDocuments

      it('names the report and asks the owner to share it', () => {
        renderSection(report())

        expect(screen.getByText(`${DOCS}.report`)).toBeInTheDocument()
        expect(screen.queryByText(`${DOCS}.contract`)).not.toBeInTheDocument()
        expect(
          screen.getByText(`${EXTERNAL}.awaitingUpload.ownerReportHint`)
        ).toBeInTheDocument()
      })

      it('tells the borrower the report is still to come', () => {
        renderSection(report(), false)

        expect(
          screen.getByText(
            `${EXTERNAL}.awaitingUpload.borrowerHint {"term":"${DOCS}.report"}`
          )
        ).toBeInTheDocument()
      })
    })

    it('shows a read-only row on a closed booking', () => {
      renderSection(booking(awaitingUpload, 'closed'))

      expect(screen.getByText(`${EXTERNAL}.notUploaded`)).toBeInTheDocument()
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('never reaches the contract panel with the flag off', () => {
      flagOn = false
      renderSection(booking(awaitingUpload))

      expect(
        screen.queryByRole('button', { name: SEND })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: `${EXTERNAL}.awaitingUpload.cta` })
      ).not.toBeInTheDocument()
      expect(
        screen.getByText('documents-nos-communs')
      ).toBeInTheDocument()
    })
  })

  describe('awaiting the signature zones', () => {
    it('asks the owner to place the zones', () => {
      renderSection(booking(uploaded))

      expect(
        screen.getByRole('button', { name: `${EXTERNAL}.zonesPending.cta` })
      ).toBeInTheDocument()
    })

    it('opens the dialog on the zones, and refreshes the tab once closed', async () => {
      const user = userEvent.setup()
      renderSection(booking(uploaded))

      await user.click(
        screen.getByRole('button', { name: `${EXTERNAL}.zonesPending.cta` })
      )
      await user.click(
        screen.getByRole('button', { name: 'upload dialog on zones' })
      )

      expect(refetchBooking).toHaveBeenCalled()
      expect(
        screen.queryByRole('button', { name: /upload dialog/ })
      ).not.toBeInTheDocument()
    })

    it('returns focus to the documents title once the dialog is closed', async () => {
      const user = userEvent.setup()
      renderSection(booking(uploaded))

      await user.click(
        screen.getByRole('button', { name: `${EXTERNAL}.zonesPending.cta` })
      )
      await user.click(
        screen.getByRole('button', { name: 'upload dialog on zones' })
      )

      expect(screen.getByText(`${DOCS}.title`)).toHaveFocus()
    })

    it('tells the borrower the community is preparing it', () => {
      renderSection(booking(uploaded), false)

      expect(
        screen.getByText(`${EXTERNAL}.zonesPending.borrowerHint`)
      ).toBeInTheDocument()
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })
  })

  describe('once the external document needs nothing more', () => {
    it('downloads the copy both sides signed on paper, without a send button', () => {
      renderSection(
        booking(
          {
            ...uploaded,
            ownerAlreadySigned: true,
            borrowerAlreadySigned: true,
            ownerSignedAt: '2026-11-01T10:00:00+00:00',
            borrowerSignedAt: '2026-11-01T10:00:00+00:00',
            signedPdfDocument: {
              id: '/documents/d2',
              contentUrl: 'https://s3/signed.pdf',
            },
          },
          'confirmed',
          'FullySigned'
        )
      )

      expect(
        screen.getByRole('button', {
          name: 'pooling.booking.show.signature.downloadSigned',
        })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: SEND })
      ).not.toBeInTheDocument()
    })

    it('treats a document uploaded as a report as such, whatever the live status', () => {
      renderSection(
        booking({ ...uploaded, isReport: true }, 'confirmed', 'Pending')
      )

      expect(
        screen.getByRole('button', { name: `${DOCS}.download` })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: `${EXTERNAL}.zonesPending.cta` })
      ).not.toBeInTheDocument()
    })
  })

  describe('terms changed since the upload', () => {
    const changed = { ...uploaded, termsChangedAt: '2026-11-01T10:00:00+00:00' }

    it('warns the owner and offers to replace the document', () => {
      renderSection(booking(changed))

      expect(
        screen.getByText(`${EXTERNAL}.termsChanged.title`)
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: `${EXTERNAL}.replaceDocument` })
      ).toBeInTheDocument()
    })

    it('replaces a document never sent without asking', async () => {
      const user = userEvent.setup()
      renderSection(booking(changed))

      await user.click(
        screen.getByRole('button', { name: `${EXTERNAL}.replaceDocument` })
      )

      expect(
        screen.getByRole('button', { name: 'upload dialog on upload' })
      ).toBeInTheDocument()
    })

    it('asks before replacing a document already sent for signature', async () => {
      const user = userEvent.setup()
      renderSection(
        booking({
          ...changed,
          sentForSignature: true,
          signatureProvider: 'documenso',
          borrowerSignedAt: '2026-11-01T12:00:00+00:00',
        })
      )

      await user.click(
        screen.getAllByRole('button', {
          name: `${EXTERNAL}.replaceDocument`,
        })[0]
      )
      expect(
        screen.queryByRole('button', { name: /upload dialog/ })
      ).not.toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'confirm' }))
      expect(
        screen.getByRole('button', { name: 'upload dialog on upload' })
      ).toBeInTheDocument()
    })

    it('warns the borrower without the replace action', () => {
      renderSection(booking(changed), false)

      expect(
        screen.getByText(`${EXTERNAL}.termsChanged.title`)
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: `${EXTERNAL}.replaceDocument` })
      ).not.toBeInTheDocument()
    })
  })

  it('shows nothing external for an accessory child booking', () => {
    renderSection(booking(undefined))

    expect(screen.queryByText(new RegExp(EXTERNAL))).not.toBeInTheDocument()
  })
})
