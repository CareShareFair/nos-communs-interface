import React, { createContext, useContext } from 'react'

import type { TemplateVariable } from '../useContractTemplateVariables'

/** Hands the variables catalogue to TipTap node views, which render outside the React tree. */
const VariablesContext = createContext<Map<string, TemplateVariable>>(new Map())

export const VariablesProvider = ({
  variables,
  children,
}: {
  variables: TemplateVariable[]
  children: React.ReactNode
}) => (
  <VariablesContext.Provider value={new Map(variables.map((v) => [v.key, v]))}>
    {children}
  </VariablesContext.Provider>
)

export const useVariableLabel = (key: string): string =>
  useContext(VariablesContext).get(key)?.label ?? key
