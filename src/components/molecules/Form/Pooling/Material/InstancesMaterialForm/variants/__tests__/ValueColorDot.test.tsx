import { fireEvent, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { renderWithForm } from '../../__tests__/formTestUtils'
import { ValueColorDot } from '../ValueColorDot'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

// The square itself is the shared popover's business: drive its callbacks.
vi.mock('@/components/molecules/ColorPicker/ColorPickerPopover', () => ({
  ColorPickerPopover: ({
    trigger,
    onChange,
    onCommit,
    onOpenChange,
  }: {
    trigger: ReactElement
    onChange: (hex: string) => void
    onCommit: (hex: string) => void
    onOpenChange?: (open: boolean) => void
  }) => (
    <>
      {trigger}
      <button type="button" onClick={() => onChange('#00FF00')}>
        drag-green
      </button>
      <button type="button" onClick={() => onChange('#FF0000')}>
        drag-red
      </button>
      <button type="button" onClick={() => onCommit('#00FF00')}>
        release-green
      </button>
      <button type="button" onClick={() => onOpenChange?.(false)}>
        close
      </button>
    </>
  ),
}))

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

const dotColor = (container: HTMLElement) =>
  (container.querySelector('button') as HTMLButtonElement).style.backgroundColor

describe('ValueColorDot', () => {
  it('previews while dragging and commits on release', () => {
    const onCommit = vi.fn()
    const { container } = renderWithForm(
      <ValueColorDot label="Rouge" color="#FF0000" onCommit={onCommit} />
    )
    fireEvent.click(screen.getByText('drag-green'))
    expect(dotColor(container)).toBe('rgb(0, 255, 0)')

    fireEvent.click(screen.getByText('release-green'))
    expect(onCommit).toHaveBeenCalledWith('#00FF00')
  })

  it('drops the preview on close when dragged back to the stored colour', () => {
    const { container, rerender } = renderWithForm(
      <ValueColorDot label="Rouge" color="#FF0000" onCommit={vi.fn()} />
    )
    fireEvent.click(screen.getByText('drag-green'))
    // Back to the stored colour: the popover commits nothing.
    fireEvent.click(screen.getByText('drag-red'))
    fireEvent.click(screen.getByText('close'))

    // A later change (e.g. an undo, a reset) shows instead of the old preview.
    rerender(<ValueColorDot label="Rouge" color="#0000FF" onCommit={vi.fn()} />)
    expect(dotColor(container)).toBe('rgb(0, 0, 255)')
  })
})
