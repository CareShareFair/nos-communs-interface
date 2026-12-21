import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'
import i18n from '@/translations'

import { HtmlLangSync } from '../../../../../app/_lib/HtmlLangSync'

import { LanguageMenu } from '../LanguageMenu'

beforeAll(() => {
  // The menu is positioned by floating-ui, which jsdom does not provide for.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
})

describe('LanguageMenu', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('fr')
  })

  it('names the current language in its accessible name', () => {
    render(<LanguageMenu />)

    const trigger = screen.getByRole('button', { name: 'Langue : Français' })
    expect(trigger).toHaveTextContent('FR')
  })

  it('switches the interface language at once and remembers it', async () => {
    const user = userEvent.setup()
    // HtmlLangSync is mounted once in the app providers; render it here to cover the lang sync.
    render(
      <>
        <HtmlLangSync />
        <LanguageMenu />
      </>
    )

    await user.click(screen.getByRole('button', { name: 'Langue : Français' }))
    await user.click(
      await screen.findByRole('menuitemradio', { name: 'English' })
    )

    await waitFor(() => expect(i18n.language).toBe('en'))
    expect(
      await screen.findByRole('button', { name: 'Language: English' })
    ).toHaveTextContent('EN')
    expect(localStorage.getItem('i18nextLng')).toBe('en')
    expect(document.documentElement.lang).toBe('en')
  })

  it('can be operated from the keyboard', async () => {
    const user = userEvent.setup()
    render(<LanguageMenu />)

    screen.getByRole('button', { name: 'Langue : Français' }).focus()
    await user.keyboard('{Enter}')

    const current = await screen.findByRole('menuitemradio', {
      name: 'Français',
    })
    expect(current).toHaveAttribute('aria-checked', 'true')
    expect(
      screen.getByRole('menuitemradio', { name: 'English' })
    ).toHaveAttribute('lang', 'en')

    await user.keyboard('{ArrowDown}{Enter}')

    await waitFor(() => expect(i18n.language).toBe('en'))
  })
})
