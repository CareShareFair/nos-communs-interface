import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { renderWithChakra } from '@/components/admin/list/__tests__/renderWithChakra'

import { MemberSubflow } from '../MemberSubflow'

// Nos Communs : un nouvel inscrit restait bloqué sur « Ajoutez votre premier matériel »
// (catalogue vide, boutons invisibles sur téléphone, 14 déc. 2026). « Je participe » se
// réduit désormais à « Rejoignez une communauté ».
const mocks = vi.hoisted(() => ({
  translation: { t: (key: string) => key },
}))

vi.mock('@apollo/client/react', () => ({
  useQuery: () => ({ loading: false, data: { circles: { edges: [] } } }),
}))
vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => mocks.translation,
}))
vi.mock('@/components/molecules/Circles/useRequestToJoinCommunities', () => ({
  useRequestToJoinCommunities: () => ({
    isPending: () => false,
    isRequesting: () => false,
    requestToJoin: vi.fn(),
    hasRequested: false,
  }),
}))

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
})

describe('MemberSubflow', () => {
  it('ouvre directement « Rejoignez une communauté », sans étape des objets ni bouton Retour', async () => {
    const onComplete = vi.fn()
    renderWithChakra(<MemberSubflow onComplete={onComplete} />)

    expect(
      screen.getByText('register.wizard.profiles.member.join.title')
    ).toBeInTheDocument()
    expect(
      screen.queryByText('register.wizard.profiles.member.materials.title')
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /register.wizard.profiles.back/ })
    ).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'register.wizard.profiles.skip' })
    )
    expect(onComplete).toHaveBeenCalledTimes(1)
  })
})
