import type { ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'

export type UseDocumensoLanguageResult = {
  /** When true, the signing iframe can be mounted (locale POST has run or timeout). */
  ready: boolean
  /** Hidden iframe + form to set Documenso session language before loading the iframe. */
  primer: ReactNode
}

/**
 * Documenso signing UI is locale-sensitive. POST locale to their origin via a hidden
 * iframe before showing the main signing iframe to avoid a flash in the wrong language.
 */
export function useDocumensoLanguage(
  signingUrl: string | null,
  locale: string
): UseDocumensoLanguageResult {
  const [ready, setReady] = useState(false)
  const formRef = useRef<HTMLFormElement | null>(null)

  const documensoOrigin = useMemo(() => {
    if (!signingUrl) return null
    try {
      return new URL(signingUrl).origin
    } catch {
      return null
    }
  }, [signingUrl])

  useEffect(() => {
    if (!documensoOrigin) return
    setReady(false)
    const id = requestAnimationFrame(() => {
      formRef.current?.submit()
    })
    const fallback = window.setTimeout(() => {
      setReady(true)
    }, 2000)
    return () => {
      cancelAnimationFrame(id)
      window.clearTimeout(fallback)
    }
  }, [documensoOrigin, locale])

  const primer = documensoOrigin ? (
    <>
      <iframe
        name="communo-documenso-lang-setter"
        title="documenso-lang-setter"
        style={{ display: 'none' }}
        onLoad={() => {
          setReady(true)
        }}
      />
      <form
        ref={formRef}
        action={`${documensoOrigin}/api/locale`}
        method="POST"
        target="communo-documenso-lang-setter"
        encType="multipart/form-data"
        style={{ display: 'none' }}
      >
        <input type="hidden" name="lang" value={locale} />
      </form>
    </>
  ) : null

  return { ready, primer }
}
