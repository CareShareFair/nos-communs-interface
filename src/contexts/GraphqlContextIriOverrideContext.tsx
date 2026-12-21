import React, { createContext, useContext, useMemo } from 'react'

import { COMMUNO_CONTEXT_IRI_HEADER } from '@/auth/contextRequestHeader'

type GraphqlContextIriOverrideContextValue = {
  contextIri: string | null
}

const GraphqlContextIriOverrideContext =
  createContext<GraphqlContextIriOverrideContextValue>({
    contextIri: null,
  })

export const GraphqlContextIriOverrideProvider = ({
  contextIri,
  children,
}: {
  contextIri: string | null
  children: React.ReactNode
}) => (
  <GraphqlContextIriOverrideContext.Provider value={{ contextIri }}>
    {children}
  </GraphqlContextIriOverrideContext.Provider>
)

export const useApolloContextIriOverride = () =>
  useContext(GraphqlContextIriOverrideContext).contextIri

export const useApolloRequestContext = (explicitContextIri?: string | null) => {
  const providedContextIri = useApolloContextIriOverride()
  const resolvedContextIri =
    explicitContextIri !== undefined ? explicitContextIri : providedContextIri

  return useMemo(
    () =>
      resolvedContextIri
        ? {
            headers: {
              [COMMUNO_CONTEXT_IRI_HEADER]: resolvedContextIri,
            },
          }
        : undefined,
    [resolvedContextIri]
  )
}
