import React, { ComponentType } from 'react'

import { useAuth } from '@/auth/useAuth'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { AuthUser__UserFragment } from '@/graphql/api/generated'

export type WithAuthProps = {
  user: AuthUser__UserFragment
}

/** @ts-expect-error-next-line */
export const withUser = (WrappedComponent: ComponentType<WithUserProps>) => {
  return ({ ...props }) => {
    const auth = useAuth()
    if (auth.user) {
      return <WrappedComponent {...props} user={auth.user} />
    }

    return <FullScreenLoader />
  }
}
