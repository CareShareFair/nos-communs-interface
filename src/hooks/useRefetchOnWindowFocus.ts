import { useEffect } from 'react'

type RefetchFn = () => Promise<unknown>

export const useRefetchOnWindowFocus = (refetch: RefetchFn) => {
  useEffect(() => {
    const onFocus = () => {
      void refetch()
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refetch()
      }
    }

    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [refetch])
}
