import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type { PreviewMaterial } from '@/components/views/pooling/Search/v2/preview/previewUtils'
import { render } from '@/test-utils'

import { MaterialBookCta, type MaterialBookRights } from '../MaterialBookCta'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.name ? `${key}(${options.name})` : key,
  }),
}))

let user: { id: string } | null
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user }) }))

let context: {
  contextIri: string | null
  contextName?: string
  isCircle: boolean
  isUser: boolean
}
vi.mock('@/hooks/useContext', () => ({ useContext: () => context }))

// Heavy siblings (queries, dialogs): stubs that show what the page would render.
vi.mock('../CoOwnerBookSplitButton', () => ({
  CoOwnerBookSplitButton: ({
    buttonLabel,
    colorPalette,
    onClick,
  }: {
    buttonLabel: string
    colorPalette: string
    onClick: () => void
  }) => (
    <button type="button" data-palette={colorPalette} onClick={onClick}>
      {buttonLabel}
    </button>
  ),
}))
vi.mock('@/components/molecules/Material/ForkButton', () => ({
  ForkButton: () => <span>fork</span>,
}))
vi.mock('@/components/molecules/Material/BorrowContextSwitcher', () => ({
  BorrowContextSwitcher: () => <span>switch context</span>,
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

const LVC = '/circles/lvc'
const ME = '/users/camille'

const material = (mainOwner: string, coOwners: string[] = []) =>
  ({
    id: '/materials/chaise',
    slug: 'chaise',
    userActionAvailables: ['borrow', 'edit'],
    mainOwnership: { ownerIRI: mainOwner, ownerLabel: 'Marion' },
    ownerships: [mainOwner, ...coOwners].map((ownerIRI) => ({ ownerIRI })),
  }) as unknown as PreviewMaterial

const NO_RIGHTS: MaterialBookRights = {
  canEdit: false,
  canBorrow: false,
  asCoOwner: false,
  canSwitchContext: false,
}

const renderCta = (
  rights: Partial<MaterialBookRights>,
  target = material('/users/marion')
) => {
  const onBook = vi.fn()
  const onLoginRequired = vi.fn()
  render(
    <MaterialBookCta
      material={target}
      rights={{ ...NO_RIGHTS, ...rights }}
      borrowableCircleContexts={[]}
      onBook={onBook}
      onLoginRequired={onLoginRequired}
    />
  )
  return { onBook, onLoginRequired }
}

beforeEach(() => {
  user = { id: ME }
  context = { contextIri: ME, isCircle: false, isUser: true }
})

describe('Main action of the material page (COM-285)', () => {
  it('reads "Réserver" for myself and opens the period step', async () => {
    const { onBook } = renderCta({ canBorrow: true })

    await userEvent.click(
      screen.getByRole('button', { name: 'pooling.search.v2.preview.cta.book' })
    )

    expect(onBook).toHaveBeenCalledTimes(1)
  })

  it('books for the community of the context', () => {
    context = {
      contextIri: LVC,
      contextName: 'Lyon Vélo Club',
      isCircle: true,
      isUser: false,
    }
    renderCta({ canBorrow: true })

    expect(
      screen.getByRole('button', {
        name: 'pooling.search.v2.preview.cta.bookFor(Lyon Vélo Club)',
      })
    ).toBeInTheDocument()
  })

  it('books as a co-owning community from the split button, in the brand colour', () => {
    context = {
      contextIri: LVC,
      contextName: 'Lyon Vélo Club',
      isCircle: true,
      isUser: false,
    }
    renderCta(
      { canBorrow: true, asCoOwner: true },
      material('/circles/gle', [LVC])
    )

    expect(
      screen.getByRole('button', {
        name: 'pooling.search.v2.preview.cta.bookCoManaged',
      })
    ).toHaveAttribute('data-palette', 'brand')
  })

  it('lets the owner book their own material, "Réserver" too', () => {
    renderCta({ canEdit: true }, material(ME))

    expect(
      screen.getByRole('button', { name: 'pooling.search.v2.preview.cta.book' })
    ).toHaveAttribute('data-palette', 'brand')
  })

  it('sends a visitor to the login', async () => {
    user = null
    const { onBook, onLoginRequired } = renderCta({})

    await userEvent.click(
      screen.getByRole('button', { name: 'pooling.search.v2.preview.cta.book' })
    )

    expect(onLoginRequired).toHaveBeenCalledTimes(1)
    expect(onBook).not.toHaveBeenCalled()
  })

  it('offers another context when this one may not borrow', () => {
    renderCta({ canSwitchContext: true })

    expect(screen.getByText('switch context')).toBeInTheDocument()
  })
})
