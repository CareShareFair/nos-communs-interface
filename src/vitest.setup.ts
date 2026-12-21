import '@testing-library/jest-dom/vitest'

import { vi } from 'vitest'

// The app's `@/routing` abstraction is the Next adapter (`src/routing/index.tsx`),
// built on `next/navigation` + `next/link`. Under Vitest there is no Next
// runtime, so mock those primitives globally — routing hooks/components then work
// in any test without a router provider. Tests needing specific params/pathname
// override `@/routing` (or these modules) locally.
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/',
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock('next/link', async () => {
  const React = await import('react')
  return {
    default: ({
      children,
      href,
      // next/link-only props that are invalid on a plain <a>
      replace: _replace,
      scroll: _scroll,
      prefetch: _prefetch,
      ...rest
    }: {
      children?: React.ReactNode
      href?: unknown
      replace?: boolean
      scroll?: boolean
      prefetch?: boolean
    }) =>
      React.createElement(
        'a',
        { href: typeof href === 'string' ? href : '#', ...rest },
        children
      ),
  }
})
