import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { Editor } from '@tiptap/core'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { EditorToolbar } from '../EditorToolbar'
import { formattingExtensions } from '../extensions/formattingExtensions'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

// The menus' popper watches its anchor.
global.ResizeObserver ??= class {
  observe() {}
  disconnect() {}
  unobserve() {}
} as unknown as typeof ResizeObserver

const toolbar = (content: string) => {
  const editor = new Editor({ extensions: formattingExtensions(), content })
  editor.commands.selectAll()
  render(
    <ChakraProvider value={defaultSystem}>
      <EditorToolbar editor={editor} variables={[]} />
    </ChakraProvider>
  )
  return editor
}

// TipTap keeps an empty paragraph after a closing heading or quote, to write on below it.
const withoutTrailing = (editor: Editor) =>
  editor.getHTML().replace(/<p><\/p>$/, '')

const label = (key: string) => `contracts.templates.editor.toolbar.${key}`

describe('EditorToolbar', () => {
  it('inserts a divider', async () => {
    const editor = toolbar('<p>Texte</p>')
    await userEvent.click(
      screen.getByRole('button', { name: label('divider') })
    )
    expect(editor.getHTML()).toContain('<hr>')
  })

  it('colours the selection from the palette, and takes the colour off', async () => {
    const editor = toolbar('<p>Texte</p>')
    await userEvent.click(
      screen.getByRole('button', { name: label('textColor') })
    )
    await userEvent.click(
      await screen.findByRole('menuitem', { name: label('colors.red') })
    )
    expect(editor.getHTML()).toBe('<p><span data-color="red">Texte</span></p>')

    editor.commands.selectAll()
    await userEvent.click(
      screen.getByRole('button', { name: label('textColor') })
    )
    await userEvent.click(
      await screen.findByRole('menuitem', { name: label('colors.default') })
    )
    expect(editor.getHTML()).toBe('<p>Texte</p>')
  })

  it('turns a paragraph into a heading, then a subheading', async () => {
    const editor = toolbar('<p>Texte</p>')
    await userEvent.click(
      screen.getByRole('button', { name: label('heading') })
    )
    expect(withoutTrailing(editor)).toBe('<h3>Texte</h3>')
    editor.commands.setTextSelection(2)
    await userEvent.click(
      screen.getByRole('button', { name: label('subheading') })
    )
    expect(withoutTrailing(editor)).toBe('<h4>Texte</h4>')
  })

  it('strikes text through and quotes it', async () => {
    const editor = toolbar('<p>Texte</p>')
    await userEvent.click(screen.getByRole('button', { name: label('strike') }))
    expect(withoutTrailing(editor)).toBe('<p><s>Texte</s></p>')
    await userEvent.click(screen.getByRole('button', { name: label('quote') }))
    expect(withoutTrailing(editor)).toBe(
      '<blockquote><p><s>Texte</s></p></blockquote>'
    )
  })

  it('reads back only the colours the back knows', () => {
    const editor = new Editor({
      extensions: formattingExtensions(),
      content:
        '<p><span data-color="blue">a</span><span data-color="#ff00ff">b</span><span data-color="yellow">c</span></p>',
    })
    expect(editor.getHTML()).toBe('<p><span data-color="blue">a</span>bc</p>')
  })
})
