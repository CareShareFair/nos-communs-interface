import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { ArticlesList } from '../ArticlesList'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.title ? `${key} ${String(options.title)}` : key,
  }),
}))

// The menu's popper watches its anchor.
global.ResizeObserver ??= class {
  observe() {}
  disconnect() {}
  unobserve() {}
} as unknown as typeof ResizeObserver

const renderList = (props: Partial<Parameters<typeof ArticlesList>[0]>) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ArticlesList
        articles={[
          {
            key: 'a1',
            id: null,
            title: 'Parties',
            body: '',
            condition: 'Always',
            lock: 'Parties',
          },
        ]}
        selectedKey={null}
        onSelect={vi.fn()}
        onMove={vi.fn()}
        onAddEmpty={vi.fn()}
        onOpenLibrary={vi.fn()}
        {...props}
      />
    </ChakraProvider>
  )

describe('ArticlesList', () => {
  it('adds an article through a single menu', async () => {
    const onAddEmpty = vi.fn()
    const onOpenLibrary = vi.fn()
    renderList({ onAddEmpty, onOpenLibrary })

    await userEvent.click(
      screen.getByRole('button', {
        name: 'contracts.templates.editor.articles.add',
      })
    )
    await userEvent.click(
      await screen.findByRole('menuitem', {
        name: /contracts.templates.editor.articles.fromLibrary/,
      })
    )
    expect(onOpenLibrary).toHaveBeenCalled()

    await userEvent.click(
      screen.getByRole('button', {
        name: 'contracts.templates.editor.articles.add',
      })
    )
    await userEvent.click(
      await screen.findByRole('menuitem', {
        name: /contracts.templates.editor.articles.addEmpty/,
      })
    )
    expect(onAddEmpty).toHaveBeenCalled()
  })

  it('leaves the locked note to the article pane', () => {
    renderList({})
    expect(
      screen.queryByText('contracts.templates.editor.articles.lockedNote')
    ).not.toBeInTheDocument()
  })
})
