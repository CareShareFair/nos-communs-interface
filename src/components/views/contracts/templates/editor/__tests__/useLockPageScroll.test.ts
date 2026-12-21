import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useLockPageScroll } from '../useLockPageScroll'

describe('useLockPageScroll', () => {
  it('holds the page still while active, back to the top, and lets it go after', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    document.documentElement.style.overflow = 'auto'

    const { rerender, unmount } = renderHook(
      ({ active }) => useLockPageScroll(active),
      { initialProps: { active: true } }
    )
    expect(document.documentElement.style.overflow).toBe('hidden')
    expect(scrollTo).toHaveBeenCalledWith(0, 0)

    rerender({ active: false })
    expect(document.documentElement.style.overflow).toBe('auto')

    rerender({ active: true })
    unmount()
    expect(document.documentElement.style.overflow).toBe('auto')
  })

  it('leaves the page alone when inactive', () => {
    document.documentElement.style.overflow = ''
    renderHook(() => useLockPageScroll(false))
    expect(document.documentElement.style.overflow).toBe('')
  })
})
