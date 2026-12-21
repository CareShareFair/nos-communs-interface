import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import {
  type ContractTemplate__SummaryFragment,
  ContractTemplateStatus,
} from '@/graphql/api/generated'

import { TemplateSummaryCard } from '../TemplateSummaryCard'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'fr' },
  }),
}))

const template = (published: boolean) =>
  ({
    __typename: 'ContractTemplate',
    id: '/contract_templates/1',
    name: 'Convention de mise à disposition',
    locale: 'fr',
    term: 'Convention',
    title: 'Convention',
    status: published
      ? ContractTemplateStatus.Published
      : ContractTemplateStatus.Draft,
    isDefault: false,
    isPublished: published,
    hasUnpublishedChanges: !published,
    articleCount: 8,
    usedByCirclesCount: 0,
    revision: published ? 1 : 0,
    publishedAt: published ? '2026-10-28T20:38:54+00:00' : null,
    updatedAt: '2026-10-28T20:38:54+00:00',
    showNetworkLogo: true,
    showCommunityLogo: false,
    network: null,
    circle: { __typename: 'Circle', id: '/circles/amicale' },
  }) as unknown as ContractTemplate__SummaryFragment

const renderCard = (published: boolean) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <TemplateSummaryCard template={template(published)} onPreview={vi.fn()} />
    </ChakraProvider>
  )

describe('TemplateSummaryCard', () => {
  it('gives the version and date of a published template', () => {
    renderCard(true)
    expect(
      screen.getByText('communities.settings.bookingDocuments.template.summary')
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'communities.settings.bookingDocuments.template.notPublished'
      )
    ).not.toBeInTheDocument()
  })

  it('says a draft was never published and that documents do not use it yet', () => {
    renderCard(false)
    expect(
      screen.getByText(
        'communities.settings.bookingDocuments.template.summaryDraft'
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'communities.settings.bookingDocuments.template.notPublished'
      )
    ).toBeInTheDocument()
  })
})
