import Cookies from 'js-cookie'
import { useCallback, useState } from 'react'

const ADMIN_PAGE_SIZE_COOKIE = 'admin_page_size'
const DEFAULT_PAGE_SIZE = 20

/**
 * Hook to manage admin page size with cookie persistence
 * Stores the selected page size in cookies for 30 days
 */
export const useAdminPageSize = () => {
  const [pageSize, setPageSizeState] = useState<number>(() => {
    try {
      const saved = Cookies.get(ADMIN_PAGE_SIZE_COOKIE)
      if (saved) {
        const parsed = Number.parseInt(saved, 10)
        if (!Number.isNaN(parsed) && parsed > 0) {
          return parsed
        }
      }
    } catch (error) {
      console.warn('Failed to parse saved page size:', error)
    }
    return DEFAULT_PAGE_SIZE
  })

  const setPageSize = useCallback((newSize: number) => {
    if (newSize > 0) {
      setPageSizeState(newSize)
      try {
        Cookies.set(ADMIN_PAGE_SIZE_COOKIE, newSize.toString(), {
          expires: 30, // 30 days
        })
      } catch (error) {
        console.warn('Failed to save page size:', error)
      }
    }
  }, [])

  return {
    pageSize,
    setPageSize,
  }
}
