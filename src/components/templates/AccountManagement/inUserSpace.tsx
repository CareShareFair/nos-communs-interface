import { Box, Stack } from '@chakra-ui/react'
import React, { ComponentType } from 'react'

import { useAuth } from '@/auth/useAuth'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { ProfileSidebar } from '@/components/molecules/User/Profile/ProfileSidebar'
import { AuthUser__UserFragment } from '@/graphql/api/generated'
import { Outlet } from '@/routing'

export type WithUserProps = {
  user: AuthUser__UserFragment
}

const UserSpaceStack = ({ children }: { children: React.ReactNode }) => (
  <Stack
    gap={0}
    // `column-reverse` existed only to push the old mobile search strip *below* the content.
    // That strip is gone and the rail is `display: none` under `md`, so the order is plain now.
    direction={{ base: 'column', md: 'row' }}
    flex="1"
    justify="start"
    position="relative"
  >
    <ProfileSidebar />
    <Box
      minH="100vh"
      w="100%"
      // A flex item defaults to min-width:auto, so one wide table would push the whole page
      // beyond the viewport instead of scrolling inside its card.
      minW={0}
      p={{ base: 4, md: 6 }}
      transition="all 0.2s ease-in-out"
    >
      {children}
    </Box>
  </Stack>
)

/**
 * Layout for /c/:slug/* and /n/:slug/* so ProfileSidebar stays mounted when switching child routes.
 */
export const ContextualUserSpaceLayout = () => {
  const auth = useAuth()

  // No token: render child routes so RequireAuth (or public pages) can run — do not block on an infinite loader.
  if (!auth.token) {
    return <Outlet />
  }

  if (auth.user) {
    return (
      <UserSpaceStack>
        <Outlet />
      </UserSpaceStack>
    )
  }

  return (
    <UserSpaceStack>
      <FullScreenLoader />
    </UserSpaceStack>
  )
}

/**
 * Wraps page content with `user` when already inside {@link ContextualUserSpaceLayout}
 * (no second UserSpaceStack / ProfileSidebar). Aligns loading with AuthProvider.
 */
export const inContextualUserSpace = (
  WrappedComponent: ComponentType<WithUserProps>
) => {
  return (props: Omit<WithUserProps, 'user'>) => {
    const auth = useAuth()

    if (auth.loading) {
      return <FullScreenLoader />
    }

    if (auth.user) {
      return <WrappedComponent {...props} user={auth.user} />
    }

    if (auth.token) {
      return <FullScreenLoader />
    }

    return <FullScreenLoader />
  }
}

export const inUserSpace = (WrappedComponent: ComponentType<WithUserProps>) => {
  return ({ ...props }) => {
    const auth = useAuth()

    if (auth.user) {
      return (
        <UserSpaceStack>
          <WrappedComponent {...props} user={auth.user} />
        </UserSpaceStack>
      )
    }

    if (auth.token) {
      return (
        <UserSpaceStack>
          <FullScreenLoader />
        </UserSpaceStack>
      )
    }

    return <FullScreenLoader />
  }
}
