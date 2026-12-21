import { MockedProvider } from '@apollo/client/testing/react'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { DOCUMENTS_GARDES, DocumentsGardes } from '../DocumentsGardes'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'fr' },
  }),
}))

const afficher = (lignes: unknown[]) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <MockedProvider
        mocks={[
          {
            request: { query: DOCUMENTS_GARDES, variables: {} },
            result: { data: { keptBookingDocuments: lignes } },
          },
        ]}
      >
        <DocumentsGardes />
      </MockedProvider>
    </ChakraProvider>
  )

describe('DocumentsGardes', () => {
  it('montre les documents d’un prêt supprimé, avec leurs liens', async () => {
    afficher([
      {
        __typename: 'KeptBookingDocument',
        id: '/kept_booking_documents/1',
        kind: 'pret',
        materialName: '[EXEMPLE] Perceuse',
        bookingStart: '2026-12-01T00:00:00+00:00',
        bookingEnd: '2026-12-03T00:00:00+00:00',
        keptUntil: '2027-12-03T00:00:00+00:00',
        contractDocument: null,
        recapDocument: {
          __typename: 'Document',
          id: '/documents/2',
          contentUrl: 'https://exemple.test/recap.pdf',
        },
        proofDocument: null,
        signedDocument: null,
      },
    ])

    expect(await screen.findByText('nosCommuns.documents.gardes.titre')).toBeInTheDocument()
    expect(screen.getByText(/\[EXEMPLE\] Perceuse/)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'nosCommuns.documents.gardes.lien.recap' })
    ).toHaveAttribute('href', 'https://exemple.test/recap.pdf')
    expect(
      screen.queryByRole('link', { name: 'nosCommuns.documents.gardes.lien.contrat' })
    ).not.toBeInTheDocument()
  })

  it('ne montre rien quand il n’y a aucun document gardé', async () => {
    const { container } = afficher([])
    await new Promise((r) => setTimeout(r, 0))
    expect(container.textContent).toBe('')
  })
})
