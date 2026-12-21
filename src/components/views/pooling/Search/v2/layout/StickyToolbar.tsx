import { Box, type BoxProps } from '@chakra-ui/react'
import { type FocusEvent, type ReactNode, useRef } from 'react'

import { HEADER_HEIGHT, headerHeightPx, toolbarProps } from './toolbar'
import { useStuck } from './useStuck'

type Props = {
  children: ReactNode
  /**
   * Distance from the top of the viewport where the bar sticks; by default right under the
   * fixed header. Less lets a top part of the bar slide under the header.
   */
  top?: string
} & Omit<BoxProps, 'top' | 'position'>

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The toolbar of the results, sticky under the fixed header with an opaque surface: in the
 * grid view the page scrolls under it; once it sticks, a light shadow tells it from the rows.
 *
 * When the bar sticks with a top part under the header, a control of that part receiving the
 * focus (Shift+Tab from the rows) would stay hidden behind the header: the page then scrolls
 * back until the whole bar shows under the header (WCAG 2.4.11).
 */
export const StickyToolbar = ({
  children,
  top = HEADER_HEIGHT,
  ...rest
}: Props) => {
  const sentinel = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const stuck = useStuck(sentinel, bar)

  const revealFocused = (event: FocusEvent<HTMLDivElement>) => {
    const header = headerHeightPx()
    // React focus events bubble out of portals (menus, popovers): only the bar's own controls.
    if (
      !sentinel.current ||
      !bar.current?.contains(event.target) ||
      event.target.getBoundingClientRect().top >= header
    ) {
      return
    }
    window.scrollTo({
      top: Math.max(
        0,
        sentinel.current.getBoundingClientRect().top + window.scrollY - header
      ),
      behavior: prefersReducedMotion() ? 'instant' : 'smooth',
    })
  }

  return (
    <>
      <Box ref={sentinel} aria-hidden h="1px" mb="-1px" />
      <Box
        ref={bar}
        position="sticky"
        top={top}
        zIndex="docked"
        data-stuck={stuck ? '' : undefined}
        shadow={stuck ? 'sm' : 'none'}
        transition="box-shadow 0.2s"
        _motionReduce={{ transition: 'none' }}
        onFocus={revealFocused}
        {...toolbarProps}
        {...rest}
      >
        {children}
      </Box>
    </>
  )
}
