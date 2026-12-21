import { useMutation } from '@apollo/client/react'
import { Button, HStack, IconButton, Menu, Portal } from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaUserSlash } from 'react-icons/fa'
import { FaEllipsis } from 'react-icons/fa6'
import { LuPencil, LuUserRoundCog } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { AdminConvertUserToFakeDocument } from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import { ChangeUserStatusButton } from './ChangeUserStatusButton'
import { ImpersonateUserButton } from './ImpersonateUserButton'
import { AdminUserTableRow } from './useAdminUserTableColumns'

interface ActionsCellProps {
  user: AdminUserTableRow
  onUserUpdated?: () => void
  /**
   * Replaces the status dialog of this cell (`changeStatusUser`): the admin list sends the
   * change through its own operations and their journal.
   */
  onChangeStatus?: (user: AdminUserTableRow) => void
}

export const ActionsCell = React.memo<ActionsCellProps>(
  ({ user, onUserUpdated, onChangeStatus }) => {
    const { t } = useTranslation()
    const { user: currentUser } = useAuth()
    const [isDialogOpen, setIsDialogOpen] = useState(false)

    const handleOpenDialog = React.useCallback(() => {
      setIsDialogOpen(true)
    }, [])

    // Check if current user has ROLE_ADMIN
    const isAdmin = currentUser?.roles?.some(
      (role: string) => role === 'ROLE_ADMIN'
    )

    // Don't allow impersonating yourself
    const canImpersonate = isAdmin && currentUser?.id !== user.id

    const [convertToFakeUser, { loading: convertingToFake }] = useMutation(
      AdminConvertUserToFakeDocument,
      {
        onCompleted: () => {
          toast.success(
            t('admin:accountManagement.users.actions.convertToFake.success', {
              name: user.fullname,
              context: user.gender,
            })
          )
          onUserUpdated?.()
        },
        onError: (error) => {
          toast.error(
            t('admin:accountManagement.users.actions.convertToFake.error', {
              error: error.message,
              context: user.gender,
            })
          )
        },
      }
    )

    return (
      <>
        <HStack gap="2">
          <Button size="xs" variant="ghost" asChild>
            <Link
              to={generatePath(AdminRoutes.UserEdit, {
                slug: user.slug!,
              })}
            >
              <LuPencil />
              {t('admin:actions.edit')}
            </Link>
          </Button>
          {canImpersonate && (
            <ImpersonateUserButton user={user} variant="icon" />
          )}
          <Menu.Root positioning={{ placement: 'bottom-end' }}>
            <Menu.Trigger asChild>
              <IconButton
                aria-label="Actions"
                rounded="full"
                variant="solid"
                w="fit-content"
                _hover={{ colorPalette: 'brand' }}
              >
                <FaEllipsis />
              </IconButton>
            </Menu.Trigger>
            <Portal>
              <Menu.Positioner>
                <Menu.Content>
                  <Menu.Item
                    value={`change-status-${user.id}`}
                    onSelect={
                      onChangeStatus
                        ? () => onChangeStatus(user)
                        : handleOpenDialog
                    }
                  >
                    <FaUserSlash />
                    {t(
                      `admin:accountManagement.users.actions.${user.enabled ? 'disable' : 'enable'}`
                    )}
                  </Menu.Item>
                  {!user.fakeUser ? (
                    <Menu.Item
                      value={`convert-to-fake-${user.id}`}
                      onSelect={() => {
                        void convertToFakeUser({ variables: { id: user.id } })
                      }}
                      disabled={convertingToFake}
                    >
                      <LuUserRoundCog />
                      {t(
                        'admin:accountManagement.users.actions.convertToFake.button'
                      )}
                    </Menu.Item>
                  ) : null}
                </Menu.Content>
              </Menu.Positioner>
            </Portal>
          </Menu.Root>
        </HStack>

        {isDialogOpen && (
          <ChangeUserStatusButton
            user={user}
            onStatusChange={() => {
              setIsDialogOpen(false)
            }}
            isHidden={true}
            isOpen={isDialogOpen}
            onOpenChange={setIsDialogOpen}
          />
        )}
      </>
    )
  }
)

ActionsCell.displayName = 'ActionsCell'
