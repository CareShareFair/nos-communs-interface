import { MockedProvider } from '@apollo/client/testing/react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PDFPageProxy } from 'pdfjs-dist'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  type BookingContract__DocumentFragment,
  BookingExternalDocumentContextDocument,
  ContractSignatureStatus,
  PlaceBookingContractSignatureFieldsDocument,
  UploadBookingContractDocumentDocument,
} from '@/graphql/api/generated'

import { UploadBookingDocumentDialog } from '../UploadBookingDocumentDialog'
import {
  BOOKING_IRI,
  contextFixture,
  contractFixture,
  pdfFile,
  uploadResult,
} from './uploadDialogFixtures'
import { installPointerEvent, renderWithChakra } from './zonesTestUtils'

vi.mock('react-i18next', async () => {
  const { fakeT } = await import('./zonesTestUtils')
  return { useTranslation: () => ({ t: fakeT }) }
})

vi.mock('react-toastify', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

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

const usePdfDocument = vi.fn()
vi.mock('../usePdfDocument', () => ({
  usePdfDocument: (source: unknown) => usePdfDocument(source),
}))

const DIALOG = 'pooling.booking.externalDocument.dialog'
const UPLOAD = `${DIALOG}.upload`

const rect = (y: number, h: number) => ({ page: 1, x: 10, y, w: 35, h })
const LAYOUT = {
  version: 2,
  boxes: {
    'owner:0': { text: rect(60, 4), signature: rect(66, 9) },
    borrower: { text: rect(80, 4), signature: rect(86, 9) },
  },
}

type Variables = Record<string, unknown>

const setup = ({
  context = contextFixture(),
  uploaded = contractFixture(),
  initialStep = 'upload' as const as 'upload' | 'zones',
  placed = [] as Variables[],
}: {
  context?: ReturnType<typeof contextFixture>
  uploaded?: BookingContract__DocumentFragment
  initialStep?: 'upload' | 'zones'
  placed?: Variables[]
} = {}) => {
  const onClose = vi.fn()
  const mocks = [
    {
      request: {
        query: BookingExternalDocumentContextDocument,
        variables: { id: BOOKING_IRI },
      },
      result: { data: context },
      // The upload and place mutations refetch it.
      maxUsageCount: Number.POSITIVE_INFINITY,
    },
    {
      request: {
        query: UploadBookingContractDocumentDocument,
        variables: () => true,
      },
      result: uploadResult(uploaded),
    },
    {
      request: {
        query: PlaceBookingContractSignatureFieldsDocument,
        variables: (variables: Variables) => {
          placed.push(variables)
          return true
        },
      },
      result: {
        data: {
          placeBookingContractSignatureFieldsMaterialBooking: {
            __typename:
              'placeBookingContractSignatureFieldsMaterialBookingPayload',
            materialBooking: {
              __typename: 'MaterialBooking',
              id: BOOKING_IRI,
              contract: contractFixture({ sentForSignature: true }),
            },
          },
        },
      },
    },
  ]
  renderWithChakra(
    <MockedProvider mocks={mocks}>
      <UploadBookingDocumentDialog
        bookingIri={BOOKING_IRI}
        open
        onClose={onClose}
        initialStep={initialStep}
      />
    </MockedProvider>
  )
  return { onClose, placed }
}

const uploadFile = async (file = pdfFile()) => {
  const user = userEvent.setup()
  await screen.findByRole('button', { name: `${UPLOAD}.submit` })
  await user.upload(
    document.querySelector<HTMLInputElement>('input[type="file"]')!,
    file
  )
  await user.click(screen.getByRole('button', { name: `${UPLOAD}.submit` }))
  return file
}

describe('UploadBookingDocumentDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    installPointerEvent()
    usePdfDocument.mockReturnValue({
      numPages: 1,
      loading: false,
      error: null,
      getPage: () => Promise.resolve(page),
      reload: vi.fn(),
    })
  })

  it('returns focus to the element the page names once closed', async () => {
    const user = userEvent.setup()
    // The page unmounts the dialog on close, and the element that opened it is gone by then.
    const Page = () => {
      const [open, setOpen] = React.useState(true)
      const headingRef = React.useRef<HTMLHeadingElement>(null)
      return (
        <>
          <h2 ref={headingRef} tabIndex={-1}>
            Documents
          </h2>
          {open ? (
            <UploadBookingDocumentDialog
              bookingIri={BOOKING_IRI}
              open
              onClose={() => setOpen(false)}
              initialStep="upload"
              finalFocusEl={() => headingRef.current}
            />
          ) : null}
        </>
      )
    }
    const mocks = [
      {
        request: {
          query: BookingExternalDocumentContextDocument,
          variables: { id: BOOKING_IRI },
        },
        result: { data: contextFixture() },
      },
    ]
    renderWithChakra(
      <MockedProvider mocks={mocks}>
        <Page />
      </MockedProvider>
    )

    await user.click(
      await screen.findByRole('button', { name: `${UPLOAD}.later` })
    )

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Documents' })).toHaveFocus()
    )
  })

  it('ends on the success state for a report', async () => {
    setup({
      context: contextFixture({
        contractSignatureStatus: ContractSignatureStatus.NotRequired,
      }),
      uploaded: contractFixture({ isReport: true }),
    })

    await uploadFile()

    expect(
      await screen.findByText(`${DIALOG}.success.title`)
    ).toBeInTheDocument()
    expect(screen.getByText(`${DIALOG}.success.report`)).toBeInTheDocument()
    expect(usePdfDocument).not.toHaveBeenCalled()
  })

  it('asks for the signatures right after confirming, before the contract row exists', async () => {
    // The contract row is written by an async message: until then the API says NotRequired
    // whatever the kind, but it already names the contract it expects.
    setup({
      context: contextFixture({
        contract: null,
        contractSignatureStatus: ContractSignatureStatus.NotRequired,
      }),
    })

    expect(
      await screen.findByRole('checkbox', {
        name: `${UPLOAD}.alreadySigned.owner`,
      })
    ).toBeInTheDocument()
    expect(screen.queryByText(`${UPLOAD}.reportHint`)).not.toBeInTheDocument()
  })

  it('asks nothing about signatures for a report community without contract row yet', async () => {
    setup({
      context: contextFixture({
        contract: null,
        contractSignatureStatus: ContractSignatureStatus.NotRequired,
        effectiveDocumentTerm: null,
      }),
    })

    expect(await screen.findByText(`${UPLOAD}.reportHint`)).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('ends on the success state when both sides signed on paper', async () => {
    setup({
      uploaded: contractFixture({
        ownerAlreadySigned: true,
        borrowerAlreadySigned: true,
        signedPdfDocument: {
          __typename: 'Document',
          id: '/documents/d2',
          contentUrl: 'https://s3/signed.pdf',
          mime: 'application/pdf',
          originalName: 'contract.pdf',
        },
      }),
    })

    await uploadFile()

    expect(
      await screen.findByText(`${DIALOG}.success.signed`)
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: `${DIALOG}.success.download` })
    ).toHaveAttribute('href', 'https://s3/signed.pdf')
  })

  it('goes on to the zones, rendering the dropped PDF from memory', async () => {
    setup()

    const file = await uploadFile()

    expect(
      await screen.findByText('pooling.booking.externalDocument.zones.title')
    ).toBeInTheDocument()
    expect(usePdfDocument).toHaveBeenCalledWith(file)
    // Four zones to place, nothing placed yet: nothing to send.
    expect(screen.getAllByRole('radio')).toHaveLength(4)
    expect(
      screen.getByRole('button', { name: `${DIALOG}.zones.submit` })
    ).toBeDisabled()
  })

  it('only asks for the zones of the side still to sign', async () => {
    setup({ uploaded: contractFixture({ ownerAlreadySigned: true }) })

    await uploadFile()

    await screen.findByText('pooling.booking.externalDocument.zones.title')
    expect(screen.getAllByRole('radio')).toHaveLength(2)
  })

  it('sends the remembered zones as the layout variable', async () => {
    const user = userEvent.setup()
    const { onClose, placed } = setup({
      initialStep: 'zones',
      context: contextFixture({
        contract: contractFixture({ suggestedSignatureFieldLayout: LAYOUT }),
      }),
    })

    const submit = await screen.findByRole('button', {
      name: `${DIALOG}.zones.submit`,
    })
    // Reopened: the stored PDF, through its presigned URL.
    expect(usePdfDocument).toHaveBeenCalledWith('https://s3/contract.pdf')
    await waitFor(() => expect(submit).toBeEnabled())
    await user.click(submit)

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(placed).toEqual([{ id: BOOKING_IRI, layout: LAYOUT }])
  })

  it('keeps the dialog open when Escape leaves a zone, and focuses the panel', async () => {
    const user = userEvent.setup()
    const { onClose } = setup({
      initialStep: 'zones',
      context: contextFixture({
        contract: contractFixture({ suggestedSignatureFieldLayout: LAYOUT }),
      }),
    })

    const zones = await screen.findAllByRole('button', {
      name: /zones\.describe\.placed/,
    })
    zones[0].focus()
    await user.keyboard('{Escape}')

    await waitFor(() => expect(screen.getAllByRole('radio')[0]).toHaveFocus())
    expect(onClose).not.toHaveBeenCalled()
    expect(
      screen.getByText('pooling.booking.externalDocument.zones.title')
    ).toBeInTheDocument()
  })
})
