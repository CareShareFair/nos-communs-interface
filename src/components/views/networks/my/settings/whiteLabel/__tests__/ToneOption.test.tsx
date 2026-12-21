import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

import { ToneOption } from '../NetworkVisualIdentitySettings'

const option = {
  hex: '#544500',
  ratio: 7.1,
  grade: 'aaa' as const,
  tone: 'dark' as const,
}

const renderOption = (onSelect: () => void, active = false) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ToneOption
        option={option}
        background="#FFDE59"
        active={active}
        onSelect={onSelect}
      />
    </ChakraProvider>
  )

/**
 * That clicking a tone does something.
 *
 * It shipped not doing it: `onSelect` was received and never attached, so the four swatches were
 * a picture of a choice. Nothing caught it — not the type checker, which sees a prop that is
 * declared and passed, and not eslint, which does not flag a destructured prop left unused.
 * Verified by removing the handler again and watching both stay silent.
 */
describe('ToneOption', () => {
  it('reports the tone when clicked', async () => {
    const onSelect = vi.fn()
    renderOption(onSelect)

    await userEvent.click(screen.getByRole('button'))

    expect(onSelect).toHaveBeenCalledOnce()
  })

  it('tells assistive technology whether it is the tone in use', () => {
    const { rerender } = renderOption(vi.fn(), true)
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true')

    rerender(
      <ChakraProvider value={defaultSystem}>
        <ToneOption
          option={option}
          background="#FFDE59"
          active={false}
          onSelect={vi.fn()}
        />
      </ChakraProvider>
    )
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false')
  })

  it('shows the tone on the colour it was derived for', () => {
    // The swatch is the pairing, not the colour: "do I like this grey" is not the question a
    // person is answering, "can I read this on mine" is.
    renderOption(vi.fn())

    const button = screen.getByRole('button')
    expect(button).toHaveStyle({ color: option.hex })
  })
})
