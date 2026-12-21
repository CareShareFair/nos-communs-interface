import { MockedProvider } from '@apollo/client/testing/react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { toast } from 'react-toastify'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { UploadBookingContractDocumentDocument } from '@/graphql/api/generated'

import { DocumentUploadStep } from '../DocumentUploadStep'
import type { Signatory } from '../uploadDialogUtils'
import {
  BOOKING_IRI,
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

const KEY = 'pooling.booking.externalDocument.dialog.upload'

const CYRIL: Signatory = {
  id: '/signatories/1',
  position: 0,
  displayName: 'Cyril Martin · Responsable',
}
const LENY: Signatory = {
  id: '/signatories/2',
  position: 1,
  displayName: 'Leny Bernard',
}

type Variables = Record<string, unknown>

const setup = ({
  signatories = [CYRIL],
  reportMode = false,
  sent = [] as Variables[],
}: {
  signatories?: Signatory[]
  reportMode?: boolean
  sent?: Variables[]
} = {}) => {
  const onUploaded = vi.fn()
  const onLater = vi.fn()
  const mocks = [
    {
      request: {
        query: UploadBookingContractDocumentDocument,
        variables: (variables: Variables) => {
          sent.push(variables)
          return true
        },
      },
      result: uploadResult(contractFixture()),
    },
  ]
  renderWithChakra(
    <MockedProvider mocks={mocks}>
      <DocumentUploadStep
        bookingIri={BOOKING_IRI}
        term="Convention"
        reportMode={reportMode}
        signatories={signatories}
        onUploaded={onUploaded}
        onLater={onLater}
      />
    </MockedProvider>
  )
  return { onUploaded, onLater, sent }
}

const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!

describe('DocumentUploadStep', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Zag's checkbox dispatches pointer events, which jsdom lacks.
    installPointerEvent()
  })

  it('rejects a file over 10 MB', async () => {
    const user = userEvent.setup()
    setup()
    const big = pdfFile('big.pdf')
    Object.defineProperty(big, 'size', { value: 10_000_001 })

    await user.upload(fileInput(), big)

    expect(toast.error).toHaveBeenCalledWith(
      'toasts:pooling.booking.externalDocument.fileRejected'
    )
    expect(screen.getByRole('button', { name: `${KEY}.submit` })).toBeDisabled()
  })

  it('rejects a file that is neither PDF nor Word', async () => {
    const user = userEvent.setup({ applyAccept: false })
    setup()

    await user.upload(
      fileInput(),
      new File(['png'], 'photo.png', { type: 'image/png' })
    )

    expect(toast.error).toHaveBeenCalledWith(
      'toasts:pooling.booking.externalDocument.fileRejected'
    )
    expect(screen.getByRole('button', { name: `${KEY}.submit` })).toBeDisabled()
  })

  it('hides the signatory choice when the community has one signatory', () => {
    setup({ signatories: [CYRIL] })

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: `${KEY}.alreadySigned.owner` })
    ).toBeInTheDocument()
  })

  it('offers every signatory, the first configured one by default', () => {
    // Listed out of order on purpose: the default follows the position.
    setup({ signatories: [CYRIL, LENY].reverse() })

    const select = screen.getByRole('combobox', { name: `${KEY}.signatory` })
    expect(select).toHaveValue(CYRIL.id)
    expect(
      screen.getByRole('option', { name: LENY.displayName })
    ).toBeInTheDocument()
  })

  it('asks nothing about signatures for a report', () => {
    setup({ signatories: [CYRIL, LENY], reportMode: true })

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.getByText(`${KEY}.reportHint`)).toBeInTheDocument()
  })

  it('uploads the file with the chosen signatory and the paper signatures', async () => {
    const user = userEvent.setup()
    const { onUploaded, sent } = setup({ signatories: [CYRIL, LENY] })
    const file = pdfFile()

    await user.upload(fileInput(), file)
    await user.selectOptions(
      screen.getByRole('combobox', { name: `${KEY}.signatory` }),
      LENY.id
    )
    await user.click(
      screen.getByRole('checkbox', { name: `${KEY}.alreadySigned.owner` })
    )
    await user.click(
      screen.getByRole('checkbox', { name: `${KEY}.alreadySigned.borrower` })
    )
    await user.click(screen.getByRole('button', { name: `${KEY}.submit` }))

    await waitFor(() => expect(onUploaded).toHaveBeenCalled())
    expect(sent).toEqual([
      {
        id: BOOKING_IRI,
        file,
        ownerAlreadySigned: true,
        borrowerAlreadySigned: true,
        ownerSignatory: LENY.id,
      },
    ])
    expect(onUploaded).toHaveBeenCalledWith(
      expect.objectContaining({ id: '/material_booking_contracts/c1' }),
      file
    )
  })

  it('lets the API pick the signatory unless the owner chose one', async () => {
    const user = userEvent.setup()
    // The default shown may be one the API no longer accepts: it applies its own.
    const { sent } = setup({ signatories: [CYRIL, LENY] })

    await user.upload(fileInput(), pdfFile())
    await user.click(screen.getByRole('button', { name: `${KEY}.submit` }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({ ownerSignatory: null })
  })

  it('sends no signatory when the community has a single one', async () => {
    const user = userEvent.setup()
    const { sent } = setup({ signatories: [CYRIL] })

    await user.upload(fileInput(), pdfFile())
    await user.click(screen.getByRole('button', { name: `${KEY}.submit` }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({ ownerSignatory: null })
  })

  it('sends neither signatory nor paper signature for a report', async () => {
    const user = userEvent.setup()
    const { sent } = setup({ signatories: [CYRIL, LENY], reportMode: true })

    await user.upload(fileInput(), pdfFile())
    await user.click(screen.getByRole('button', { name: `${KEY}.submit` }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({
      ownerAlreadySigned: false,
      borrowerAlreadySigned: false,
      ownerSignatory: null,
    })
  })

  it('lets the owner come back later', async () => {
    const user = userEvent.setup()
    const { onLater, sent } = setup()

    await user.click(screen.getByRole('button', { name: `${KEY}.later` }))

    expect(onLater).toHaveBeenCalled()
    expect(sent).toEqual([])
  })
})
