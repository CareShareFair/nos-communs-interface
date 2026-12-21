import React, { createContext, useContext, useMemo, useState } from 'react'

/**
 * What the person is typing, before it is saved.
 *
 * The screen has one preview for three sections, so the values it paints cannot live inside
 * the sections any more. They are held here instead — seeded once from the server, then owned
 * by the keyboard: an hex being typed, a welcome message halfway through a sentence.
 *
 * Seeded *once* on purpose. Each field saves on blur and the query refetches, so re-seeding
 * from props would be a race — a refetch landing while someone types in another field would
 * reset it under their hands.
 */
export interface BrandDraft {
  color: string
  /** The label tone chosen for `color`, or '' to let the best-scoring one be used. */
  textColor: string
  /** The page behind everything, per colour mode. '' means the platform's own. */
  backgroundLight: string
  backgroundDark: string
  senderName: string
  replyTo: string
  welcome: string
  signature: string
  hidePoweredBy: boolean
}

type BrandDraftValue = BrandDraft & {
  patch: (values: Partial<BrandDraft>) => void
}

const BrandDraftContext = createContext<BrandDraftValue | null>(null)

export const BrandDraftProvider = ({
  initial,
  children,
}: {
  initial: BrandDraft
  children: React.ReactNode
}) => {
  const [draft, setDraft] = useState(initial)

  const value = useMemo(
    () => ({
      ...draft,
      patch: (values: Partial<BrandDraft>) =>
        setDraft((previous) => ({ ...previous, ...values })),
    }),
    [draft]
  )

  return (
    <BrandDraftContext.Provider value={value}>
      {children}
    </BrandDraftContext.Provider>
  )
}

export const useBrandDraft = (): BrandDraftValue => {
  const value = useContext(BrandDraftContext)

  if (!value) {
    throw new Error('useBrandDraft must be used within a BrandDraftProvider')
  }

  return value
}

/** The colour to paint with: what is being typed, else what is stored, else Communo's yellow. */
export const COMMUNO_YELLOW = '#FFDE59'
