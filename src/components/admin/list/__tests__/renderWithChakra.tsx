import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'

// jsdom has neither: Ark's press handling builds PointerEvents, its popover positioning
// observes sizes.
if (typeof window.PointerEvent === 'undefined') {
  Object.defineProperty(window, 'PointerEvent', {
    value: MouseEvent,
    writable: true,
  })
}
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
}

/** Chakra alone: the app's `Provider` brings next-themes, which needs `matchMedia`. */
export const renderWithChakra = (ui: ReactElement) =>
  render(ui, {
    wrapper: ({ children }) => (
      <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>
    ),
  })
