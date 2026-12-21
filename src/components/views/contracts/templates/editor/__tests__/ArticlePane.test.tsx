import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { ArticlePane } from '../ArticlePane'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && 'label' in options ? `${key} ${String(options.label)}` : key,
  }),
}))

const variables = [
  {
    key: 'owner_name',
    group: 'parties',
    label: 'Prêteur · nom',
    description: 'Nom du prêteur',
    isBlock: false,
    isRequired: true,
  },
]

const renderPane = (missing: typeof variables) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ArticlePane
        article={{
          key: 'a1',
          id: null,
          title: 'Objet',
          body: '<p>Texte</p>',
          condition: 'always',
          lock: null,
        }}
        position={1}
        variables={variables}
        missingVariables={missing}
        onPatch={vi.fn()}
        onDuplicate={vi.fn()}
        onRemove={vi.fn()}
      />
    </ChakraProvider>
  )

describe('ArticlePane', () => {
  it('no longer lists every variable under the article', () => {
    renderPane([])
    expect(
      screen.queryByText('contracts.templates.editor.variables.title')
    ).not.toBeInTheDocument()
  })

  it('reminds the required variables still missing and inserts one at the cursor', async () => {
    renderPane([variables[0]])

    expect(
      screen.getByText('contracts.templates.editor.required.title')
    ).toBeInTheDocument()
    const insert = await screen.findByRole('button', {
      name: 'contracts.templates.editor.required.insert Prêteur · nom',
    })
    await waitFor(() => expect(insert).toBeEnabled())
  })

  it('shows no reminder once every required variable is in', () => {
    renderPane([])
    expect(
      screen.queryByText('contracts.templates.editor.required.title')
    ).not.toBeInTheDocument()
  })

  it('freezes the visibility of the locked parties article, which always shows', () => {
    render(
      <ChakraProvider value={defaultSystem}>
        <ArticlePane
          article={{
            key: 'p',
            id: '/contract_template_articles/p',
            title: 'Parties',
            body: '',
            condition: 'Always',
            lock: 'Parties',
          }}
          position={0}
          variables={variables}
          missingVariables={[]}
          onPatch={vi.fn()}
          onDuplicate={vi.fn()}
          onRemove={vi.fn()}
        />
      </ChakraProvider>
    )

    expect(screen.getByRole('combobox')).toBeDisabled()
  })
})
