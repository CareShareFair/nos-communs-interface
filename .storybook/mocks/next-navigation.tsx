/**
 * Storybook mock for `next/navigation`.
 *
 * Storybook runs under Vite with no Next runtime, so the real navigation hooks
 * (used by `@/routing`) would throw. This provides inert stand-ins; `main.ts`
 * aliases `next/navigation` to this file. Mirrors the Vitest mock in
 * `src/vitest.setup.ts`.
 */
const noop = () => {}

export const useRouter = () => ({
  push: noop,
  replace: noop,
  back: noop,
  forward: noop,
  refresh: noop,
  prefetch: noop,
})

export const usePathname = () => '/'
export const useParams = () => ({})
export const useSearchParams = () => new URLSearchParams()
export const redirect = noop
export const notFound = noop
