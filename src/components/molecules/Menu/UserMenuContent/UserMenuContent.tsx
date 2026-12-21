import { Separator, VStack } from '@chakra-ui/react'

import { useUserMenuContextSwitchState } from '@/components/molecules/Menu/UserMenuContent/hooks/useUserMenuContextSwitchState'
import { ContextSwitchSection } from '@/components/molecules/Menu/UserMenuContent/sections/ContextSwitchSection'
import { UserMenuDrawerPrimaryNav } from '@/components/molecules/Menu/UserMenuContent/sections/UserMenuDrawerPrimaryNav'
import { UserMenuDropdownPrimaryNav } from '@/components/molecules/Menu/UserMenuContent/sections/UserMenuDropdownPrimaryNav'
import { useContextRail } from '@/components/navigation/useContextRail'
import { MenuSeparator } from '@/components/ui/menu'

import type { UserMenuContentProps } from './UserMenuContent.types'
export type { UserMenuContentProps } from './UserMenuContent.types'

export const UserMenuContent = ({
  asDrawer,
  onClose,
  user,
  circles,
  networks,
  contextIri,
  loading,
  circlesLoading,
  hoveredCircleId,
  setHoveredCircleId,
  endImpersonation,
  isImpersonating,
  captureEvent,
  t,
  handleSwitchContext,
}: UserMenuContentProps) => {
  const rowPy = asDrawer ? 3 : 2
  const rowPx = 4
  const rowGap = 2
  // The drawer shows the rail itself; the desktop dropdown reads the same model as menu items.
  const rail = useContextRail()

  const switchState = useUserMenuContextSwitchState({
    circles,
    networks,
    user,
  })

  const wrapWithClose = (fn?: () => void) => () => {
    fn?.()
    onClose?.()
  }

  const contextSwitchShared = {
    user,
    circles,
    networks,
    contextIri,
    loading,
    circlesLoading,
    hoveredCircleId,
    setHoveredCircleId,
    handleSwitchContext,
    t,
    onClose,
  }

  if (asDrawer) {
    return (
      <VStack align="stretch" gap={0}>
        <UserMenuDrawerPrimaryNav
          rowPx={rowPx}
          rowPy={rowPy}
          rowGap={rowGap}
          captureEvent={captureEvent}
          t={t}
          rail={rail}
          endImpersonation={endImpersonation}
          isImpersonating={isImpersonating}
          onClose={onClose}
          wrapWithClose={wrapWithClose}
        />
        <Separator my={2} />
        {!circlesLoading && (circles.length > 0 || networks.length > 0) && (
          <ContextSwitchSection
            mode="drawer"
            rowPx={rowPx}
            rowPy={rowPy}
            switchState={switchState}
            {...contextSwitchShared}
          />
        )}
      </VStack>
    )
  }

  return (
    <>
      <UserMenuDropdownPrimaryNav
        rowPx={rowPx}
        rowPy={rowPy}
        rowGap={rowGap}
        captureEvent={captureEvent}
        t={t}
        endImpersonation={endImpersonation}
        isImpersonating={isImpersonating}
      />

      <MenuSeparator />

      {!circlesLoading && (circles.length > 0 || networks.length > 0) && (
        <ContextSwitchSection
          mode="dropdown"
          rowPx={rowPx}
          rowPy={rowPy}
          switchState={switchState}
          {...contextSwitchShared}
        />
      )}
    </>
  )
}
