import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { ExternalDocumentPendingRow } from '../ExternalDocumentPendingRow'
import { ExternalTermsChangedBanner } from '../ExternalTermsChangedBanner'
import { renderWithChakra } from './zonesTestUtils'

vi.mock('react-i18next', async () => {
  const { fakeT } = await import('./zonesTestUtils')
  return { useTranslation: () => ({ t: fakeT }) }
})

const KEY = 'pooling.booking.show.documents.external'
const ALL = { canUpload: true, canReplace: true, canReplaceZones: true }

const renderRow = (
  overrides: Partial<React.ComponentProps<typeof ExternalDocumentPendingRow>>
) => {
  const onOpen = vi.fn()
  renderWithChakra(
    <ExternalDocumentPendingRow
      phase="awaitingUpload"
      state={ALL}
      isOwner
      open
      term="Convention"
      originalUrl="https://s3/original.pdf"
      onOpen={onOpen}
      {...overrides}
    />
  )
  return onOpen
}

describe('ExternalDocumentPendingRow', () => {
  it('opens the dialog on the upload step', async () => {
    const onOpen = renderRow({})

    await userEvent.click(
      screen.getByRole('button', { name: `${KEY}.awaitingUpload.cta` })
    )

    expect(onOpen).toHaveBeenCalledWith('upload')
  })

  it('opens the dialog on the zones step', async () => {
    const onOpen = renderRow({ phase: 'zonesPending' })

    await userEvent.click(
      screen.getByRole('button', { name: `${KEY}.zonesPending.cta` })
    )

    expect(onOpen).toHaveBeenCalledWith('zones')
  })

  it('explains to the owner of a closed booking that nothing was sent, and keeps the file', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    renderRow({
      phase: 'zonesPending',
      open: false,
      state: { canUpload: false, canReplace: false, canReplaceZones: false },
    })

    expect(screen.getByText(`${KEY}.zonesPending.notSent`)).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', {
        name: 'pooling.booking.show.documents.downloadOriginal',
      })
    )

    expect(open).toHaveBeenCalledWith(
      'https://s3/original.pdf',
      '_blank',
      'noopener,noreferrer'
    )
    open.mockRestore()
  })

  it('offers the borrower nothing on a document never sent', () => {
    renderRow({
      phase: 'zonesPending',
      isOwner: false,
      state: { canUpload: false, canReplace: false, canReplaceZones: false },
    })

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('asks the owner to share a report rather than to have it signed', () => {
    renderRow({ isReport: true, term: 'Rapport' })

    expect(
      screen.getByText(`${KEY}.awaitingUpload.ownerReportHint`)
    ).toBeInTheDocument()
  })
})

const renderBanner = (
  overrides: Partial<React.ComponentProps<typeof ExternalTermsChangedBanner>>
) => {
  const onOpen = vi.fn()
  renderWithChakra(
    <ExternalTermsChangedBanner
      isOwner
      state={{ canReplace: true, replaceLocked: false }}
      sent={false}
      term="Convention"
      onOpen={onOpen}
      {...overrides}
    />
  )
  return onOpen
}

const LOCKED = { canReplace: false, replaceLocked: true }

describe('ExternalTermsChangedBanner', () => {
  it('replaces the document from the owner banner', async () => {
    const onOpen = renderBanner({})

    await userEvent.click(
      screen.getByRole('button', { name: `${KEY}.replaceDocument` })
    )

    expect(onOpen).toHaveBeenCalledWith('upload')
    expect(
      screen.getByText(`${KEY}.termsChanged.ownerHint`)
    ).toBeInTheDocument()
  })

  it('tells the owner a sealed or closed document can no longer be replaced', () => {
    renderBanner({ state: LOCKED })

    expect(
      screen.getByText(`${KEY}.termsChanged.ownerLockedHint`)
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('tells the borrower the community may upload a new version', () => {
    renderBanner({
      isOwner: false,
      state: { canReplace: false, replaceLocked: false },
    })

    expect(
      screen.getByText(`${KEY}.termsChanged.borrowerHint`)
    ).toBeInTheDocument()
  })
})
