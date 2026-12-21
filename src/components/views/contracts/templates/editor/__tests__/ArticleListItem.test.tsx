import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { DndContext } from '@dnd-kit/core'
import { SortableContext } from '@dnd-kit/sortable'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { ArticleListItem } from '../ArticleListItem'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.title ? `${key} ${String(options.title)}` : key,
  }),
}))

describe('ArticleListItem', () => {
  it('opens the article from the keyboard', async () => {
    const onSelect = vi.fn()
    render(
      <ChakraProvider value={defaultSystem}>
        <DndContext>
          <SortableContext items={['a2']}>
            <ol>
              <ArticleListItem
                article={{
                  key: 'a2',
                  id: null,
                  title: 'Objet',
                  body: '',
                  condition: 'Always',
                  lock: null,
                }}
                index={1}
                selected={false}
                onSelect={onSelect}
              />
            </ol>
          </SortableContext>
        </DndContext>
      </ChakraProvider>
    )

    expect(screen.getByRole('listitem')).toBeInTheDocument()
    screen
      .getByRole('button', {
        name: 'contracts.templates.editor.articles.open Objet',
      })
      .focus()
    await userEvent.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalled()
  })

  it('leaves reordering to drag and drop and shows a condition as an icon', () => {
    render(
      <ChakraProvider value={defaultSystem}>
        <DndContext>
          <SortableContext items={['a4']}>
            <ol>
              <ArticleListItem
                article={{
                  key: 'a4',
                  id: null,
                  title: 'Dépôt de garantie (caution)',
                  body: '',
                  condition: 'HasSecurityDeposit',
                  lock: null,
                }}
                index={3}
                selected={false}
                onSelect={vi.fn()}
              />
            </ol>
          </SortableContext>
        </DndContext>
      </ChakraProvider>
    )

    expect(
      screen.queryByRole('button', {
        name: 'contracts.templates.editor.articles.moveUp',
      })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', {
        name: 'contracts.templates.editor.articles.moveDown',
      })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: 'contracts.templates.editor.articles.conditional',
      })
    ).toBeInTheDocument()
    expect(screen.getByText('Dépôt de garantie (caution)')).toBeInTheDocument()
  })

  it('tells the editor it is hovered or focused, and shows when the preview points at it', async () => {
    const onHoverChange = vi.fn()
    render(
      <ChakraProvider value={defaultSystem}>
        <DndContext>
          <SortableContext items={['a2']}>
            <ol>
              <ArticleListItem
                article={{
                  key: 'a2',
                  id: null,
                  title: 'Objet',
                  body: '',
                  condition: 'Always',
                  lock: null,
                }}
                index={1}
                selected={false}
                linked
                onSelect={vi.fn()}
                onHoverChange={onHoverChange}
              />
            </ol>
          </SortableContext>
        </DndContext>
      </ChakraProvider>
    )

    const row = screen.getByRole('listitem')
    expect(row).toHaveAttribute('data-linked')
    await userEvent.hover(row)
    expect(onHoverChange).toHaveBeenLastCalledWith(true)
    await userEvent.unhover(row)
    expect(onHoverChange).toHaveBeenLastCalledWith(false)
    screen
      .getByRole('button', {
        name: 'contracts.templates.editor.articles.open Objet',
      })
      .focus()
    expect(onHoverChange).toHaveBeenLastCalledWith(true)
  })
})
