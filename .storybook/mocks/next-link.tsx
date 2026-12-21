/**
 * Storybook mock for `next/link` — renders a plain anchor (no Next runtime).
 * `main.ts` aliases `next/link` to this file.
 */
import React, {
  type AnchorHTMLAttributes,
  forwardRef,
  type ReactNode,
} from 'react'

type NextLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href?: unknown
  replace?: boolean
  scroll?: boolean
  prefetch?: boolean
  children?: ReactNode
}

const NextLink = forwardRef<HTMLAnchorElement, NextLinkProps>(function NextLink(
  {
    children,
    href,
    replace: _replace,
    scroll: _scroll,
    prefetch: _prefetch,
    ...rest
  },
  ref
) {
  return (
    <a ref={ref} href={typeof href === 'string' ? href : '#'} {...rest}>
      {children}
    </a>
  )
})

export default NextLink
