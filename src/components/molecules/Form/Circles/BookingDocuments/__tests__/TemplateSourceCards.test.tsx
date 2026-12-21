import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { BookingContractTemplateSource } from '@/graphql/api/generated'

import { TemplateSourceCards } from '../TemplateSourceCards'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'fr' },
  }),
}))

const EXTERNAL =
  'communities.settings.bookingDocuments.template.source.external'

const renderCards = (hasFeature: boolean) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <TemplateSourceCards
        value={BookingContractTemplateSource.PlatformStandard}
        onChange={vi.fn()}
        hasEligibleNetwork
        hasFeature={hasFeature}
      />
    </ChakraProvider>
  )

const externalCard = () => {
  const card = screen
    .getByText(`${EXTERNAL}.title`)
    .closest('[data-part="item"]')
  if (!(card instanceof HTMLElement)) throw new Error('no external card')
  return card
}

describe('TemplateSourceCards', () => {
  it('offers an external file as a fourth source', () => {
    renderCards(true)
    expect(screen.getAllByRole('radio')).toHaveLength(4)
    const input = externalCard().querySelector('input')
    expect(input).toHaveAttribute(
      'value',
      BookingContractTemplateSource.External
    )
  })

  it('locks the external source behind the Signature plan', () => {
    renderCards(false)
    const card = externalCard()
    expect(card.querySelector('input')).toBeDisabled()
    expect(card).toHaveTextContent(`${EXTERNAL}.locked`)
    expect(card.querySelector('.chakra-radio-card__itemAddon')).not.toBeNull()
  })

  it('opens the external source with the feature', () => {
    renderCards(true)
    const card = externalCard()
    expect(card.querySelector('input')).not.toBeDisabled()
    expect(card).toHaveTextContent(`${EXTERNAL}.description`)
    expect(card.querySelector('.chakra-radio-card__itemAddon')).toBeNull()
  })
})
