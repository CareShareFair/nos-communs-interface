import React, { FunctionComponent } from 'react'

import { CommunityProvider } from '@/contexts/Circles/CommunityContext'

export const withCommunityProvider = (
  WrappedComponent: FunctionComponent<unknown>
) => {
  return ({ ...props }) => {
    return (
      <CommunityProvider>
        <WrappedComponent {...props} />
      </CommunityProvider>
    )
  }
}
