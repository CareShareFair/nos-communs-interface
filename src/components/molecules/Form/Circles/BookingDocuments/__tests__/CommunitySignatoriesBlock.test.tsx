import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { CirclePermissionType } from '@/graphql/api/generated'

import { CommunitySignatoriesBlock } from '../CommunitySignatoriesBlock'
import type { SignatoryCandidate } from '../useCircleSignatoryCandidates'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key} ${JSON.stringify(options)}` : key,
  }),
}))

const candidates: SignatoryCandidate[] = [
  {
    membershipId: '/circle_memberships/leny',
    name: 'Leny Bernard',
    email: 'leny@communo.app',
    avatarUrl: null,
    permission: CirclePermissionType.Owner,
    communityRole: 'Fondateur',
  },
  {
    membershipId: '/circle_memberships/marie',
    name: 'Marie Dupont',
    email: 'marie@example.org',
    avatarUrl: null,
    permission: CirclePermissionType.Administrator,
    communityRole: 'Présidente',
  },
]

const renderBlock = (
  value: Array<{ membership: string; functionLabel: string }>,
  onChange = vi.fn()
) => {
  render(
    <ChakraProvider value={defaultSystem}>
      <CommunitySignatoriesBlock
        circleName="Gétigné Collectif"
        candidates={candidates}
        loading={false}
        value={value}
        onChange={onChange}
      />
    </ChakraProvider>
  )
  return onChange
}

describe('CommunitySignatoriesBlock', () => {
  it('ticking a member adds them with their community role as the printed function', async () => {
    const onChange = renderBlock([])
    await userEvent.click(screen.getByText('Marie Dupont'))
    expect(onChange).toHaveBeenCalledWith([
      { membership: '/circle_memberships/marie', functionLabel: 'Présidente' },
    ])
  })

  it('shows the function input only for ticked members and echoes the printed line', () => {
    renderBlock([
      { membership: '/circle_memberships/marie', functionLabel: 'Trésorière' },
    ])
    expect(screen.getByDisplayValue('Trésorière')).toBeInTheDocument()
    expect(screen.queryByDisplayValue('Fondateur')).not.toBeInTheDocument()
    expect(
      screen.getByText(/"names":"Marie Dupont, trésorière"/)
    ).toBeInTheDocument()
  })

  it('names each candidate by an accessible checkbox without nesting blocks in a paragraph', () => {
    renderBlock([])
    expect(
      screen.getByRole('checkbox', { name: /Marie Dupont/ })
    ).toBeInTheDocument()
    // A <div> or <p> inside a <p> is invalid HTML and breaks hydration.
    expect(document.body.querySelector('p p, p div')).toBeNull()
  })

  it('offers no signature rule to choose from', () => {
    renderBlock([])
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
  })

  it('warns that everyone ticked must sign, once several people are ticked', () => {
    renderBlock([{ membership: '/circle_memberships/leny', functionLabel: '' }])
    expect(
      screen.queryByText(
        'communities.settings.bookingDocuments.signatories.allMustSign'
      )
    ).not.toBeInTheDocument()

    renderBlock([
      { membership: '/circle_memberships/leny', functionLabel: '' },
      { membership: '/circle_memberships/marie', functionLabel: '' },
    ])
    expect(
      screen.getByText(
        'communities.settings.bookingDocuments.signatories.allMustSign'
      )
    ).toBeInTheDocument()
  })

  it('says a report without signature is produced when nobody is ticked', () => {
    renderBlock([])
    expect(
      screen.getByText(
        'communities.settings.bookingDocuments.signatories.documentKind.report'
      )
    ).toBeInTheDocument()
  })
})
