import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { renderWithChakra } from '../external/__tests__/zonesTestUtils'
import type { BookingForDocuments } from '../types'

vi.mock('react-i18next', async () => {
  const { fakeT } = await import('../external/__tests__/zonesTestUtils')
  return { useTranslation: () => ({ t: fakeT }) }
})

// The zag menu needs real pointer events: a flat list of buttons is enough to read the actions.
vi.mock('@/components/atoms/Button/SplitButton', () => ({
  SplitButton: ({
    buttonLabel,
    onPrimaryClick,
    menuItems,
  }: {
    buttonLabel: React.ReactNode
    onPrimaryClick?: () => void
    menuItems: {
      value: string
      label: React.ReactNode
      disabled?: boolean
      onClick?: () => void
    }[]
  }) => (
    <div>
      <button type="button" onClick={onPrimaryClick}>
        {buttonLabel}
      </button>
      {menuItems.map((item) => (
        <button
          key={item.value}
          type="button"
          disabled={item.disabled}
          onClick={item.onClick}
        >
          {item.label}
        </button>
      ))}
    </div>
  ),
}))

vi.mock('@/components/molecules/Dialog/ConfirmDialog', () => ({
  ConfirmDialog: ({
    open,
    title,
    description,
    onConfirm,
  }: {
    open: boolean
    title: string
    description: string
    onConfirm: () => void
  }) =>
    open ? (
      <div role="alertdialog" aria-label={title}>
        <p>{description}</p>
        <button type="button" onClick={onConfirm}>
          confirm
        </button>
      </div>
    ) : null,
}))

import { ContractDocumentReadyPanel } from '../ContractDocumentReadyPanel'

type PanelProps = React.ComponentProps<typeof ContractDocumentReadyPanel>

const DOCS = 'pooling.booking.show.documents'
const EXTERNAL = `${DOCS}.external`
const REPLACE = `${EXTERNAL}.replaceDocument`
const REGENERATE = 'pooling.booking.show.contract.regenerate'
const SEND = 'pooling.booking.show.signature.send'

const booking = {
  id: '/material_bookings/b1',
  status: 'confirmed',
  contractSignatureStatus: 'Pending',
  contract: { id: '/material_booking_contracts/c1' },
} as unknown as BookingForDocuments

const derived: PanelProps['derived'] = {
  isReportOnly: false,
  isExternal: true,
  contractOriginalUrl: 'https://s3/original.pdf',
  contractSignedUrl: null,
  signingUrl: 'https://documenso/sign/abc',
  fullySigned: false,
  signatureProvider: 'documenso',
  wasSent: true,
  term: 'Convention',
  ownerNames: [],
}

const external: NonNullable<PanelProps['external']> = {
  canReplace: true,
  replaceLocked: false,
}

const renderPanel = (overrides: Partial<PanelProps> = {}) => {
  const onOpenExternal = vi.fn()
  const onRegenerateContract = vi.fn()
  renderWithChakra(
    <ContractDocumentReadyPanel
      booking={booking}
      isOwner
      derived={derived}
      external={external}
      onOpenExternal={onOpenExternal}
      onOpenSignatureDialog={vi.fn()}
      openContractOriginal={vi.fn()}
      openSignedContract={vi.fn()}
      onRegenerateContract={onRegenerateContract}
      onSendForSignature={vi.fn()}
      regenerating={false}
      sendingForSignature={false}
      {...overrides}
    />
  )
  return { onOpenExternal, onRegenerateContract }
}

describe('ContractDocumentReadyPanel, external document', () => {
  it('asks before replacing a document already sent for signature', async () => {
    const { onOpenExternal } = renderPanel()

    await userEvent.click(screen.getByRole('button', { name: REPLACE }))

    expect(onOpenExternal).not.toHaveBeenCalled()
    const confirm = screen.getByRole('alertdialog', {
      name: `${EXTERNAL}.replaceConfirm.title {"term":"Convention"}`,
    })
    expect(confirm).toHaveTextContent(`${EXTERNAL}.replaceConfirm.description`)

    await userEvent.click(screen.getByRole('button', { name: 'confirm' }))

    expect(onOpenExternal).toHaveBeenCalledWith('upload')
  })

  it('replaces a document never sent without asking', async () => {
    const { onOpenExternal } = renderPanel({
      derived: {
        ...derived,
        wasSent: false,
        signatureProvider: null,
        signingUrl: null,
        fullySigned: true,
        contractSignedUrl: 'https://s3/signed.pdf',
      },
    })

    await userEvent.click(screen.getByRole('button', { name: REPLACE }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(onOpenExternal).toHaveBeenCalledWith('upload')
  })

  it('shows the replacement as unavailable once the document is sealed', () => {
    renderPanel({
      derived: {
        ...derived,
        fullySigned: true,
        contractSignedUrl: 'https://s3/signed.pdf',
      },
      external: { ...external, canReplace: false, replaceLocked: true },
    })

    expect(screen.getByRole('button', { name: REPLACE })).toBeDisabled()
  })

  it('offers the replacement on a report', () => {
    renderPanel({
      derived: {
        ...derived,
        isReportOnly: true,
        wasSent: false,
        signatureProvider: null,
        signingUrl: null,
      },
    })

    expect(
      screen.getByRole('button', { name: `${DOCS}.download` })
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: REPLACE })).toBeEnabled()
  })

  it('offers the replacement to an owner with nothing left to sign', () => {
    renderPanel({ derived: { ...derived, signingUrl: null } })

    expect(screen.getByRole('button', { name: REPLACE })).toBeEnabled()
  })

  it('neither regenerates nor sends an uploaded file', () => {
    renderPanel({
      derived: { ...derived, wasSent: false, signatureProvider: null },
    })

    expect(
      screen.queryByRole('button', { name: REGENERATE })
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: SEND })).not.toBeInTheDocument()
  })

  it('shows nothing to replace to the borrower', () => {
    renderPanel({
      isOwner: false,
      external: { canReplace: false, replaceLocked: false },
    })

    expect(
      screen.queryByRole('button', { name: REPLACE })
    ).not.toBeInTheDocument()
  })
})

describe('ContractDocumentReadyPanel, generated document', () => {
  it('keeps regenerating and sending for the owner', async () => {
    const { onRegenerateContract } = renderPanel({
      derived: {
        ...derived,
        isExternal: false,
        wasSent: false,
        signatureProvider: null,
      },
      external: undefined,
      onOpenExternal: undefined,
    })

    expect(screen.getByRole('button', { name: SEND })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: REPLACE })
    ).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: REGENERATE }))

    expect(onRegenerateContract).toHaveBeenCalled()
  })
})
