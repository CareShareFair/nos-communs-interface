import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render } from '@testing-library/react'
import type { TFunction } from 'i18next'
import React from 'react'

/** The key, followed by its options when there are some: assertions read both. */
export const fakeT = ((key: string, options?: Record<string, unknown>) =>
  options ? `${key} ${JSON.stringify(options)}` : key) as unknown as TFunction

const Chakra = ({ children }: { children: React.ReactNode }) => (
  <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>
)

/** Through `wrapper`, so `rerender` keeps the provider. */
export const renderWithChakra = (ui: React.ReactElement) =>
  render(ui, { wrapper: Chakra })

export const mockOverlayRect = (
  element: Element,
  rect = { left: 0, top: 0, width: 200, height: 400 }
) => {
  element.getBoundingClientRect = () =>
    ({
      ...rect,
      x: rect.left,
      y: rect.top,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
      toJSON: () => rect,
    }) as DOMRect
}

/** jsdom has no PointerEvent: fireEvent would then build a bare Event, without coordinates. */
export const installPointerEvent = () => {
  if (typeof window.PointerEvent === 'function') return
  class PointerEventPolyfill extends MouseEvent {
    pointerId: number
    pointerType: string
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init)
      this.pointerId = init.pointerId ?? 0
      this.pointerType = init.pointerType ?? 'mouse'
    }
  }
  window.PointerEvent = PointerEventPolyfill as unknown as typeof PointerEvent
}
