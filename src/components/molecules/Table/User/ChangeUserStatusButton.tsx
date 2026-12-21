import { useMutation } from '@apollo/client/react'
import { Button, Flex, Stack, useDisclosure } from '@chakra-ui/react'
import React, { useCallback, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { FaUserSlash } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { DangerOverlay } from '@/components/atoms/Modal/Overlay/DangerOverlay'
import { Avatar } from '@/components/ui/avatar'
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import {
  ChangeUserStatus_UserFragment,
  ChangeUserStatusDocument,
} from '@/graphql/api/generated'

interface ChangeUserStatusButtonProps {
  user: ChangeUserStatus_UserFragment
  onStatusChange?: () => void
  isHidden?: boolean // Hide the trigger button
  isOpen?: boolean // Controlled state for opening
  onOpenChange?: (open: boolean) => void // Callback for state changes
}

export const ChangeUserStatusButton = React.memo(
  ({
    user,
    onStatusChange,
    isHidden = false,
    isOpen: controlledIsOpen,
    onOpenChange,
  }: ChangeUserStatusButtonProps) => {
    const { t } = useTranslation()
    const cancelRef = useRef<HTMLButtonElement>(null)
    const {
      open: internalIsOpen,
      onOpen: onInternalOpen,
      onClose: onInternalClose,
    } = useDisclosure()

    // Use controlled state if provided, otherwise use internal state
    const isModalOpen =
      controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen
    const onModalOpen = onOpenChange ? () => onOpenChange(true) : onInternalOpen
    const onModalClose = onOpenChange
      ? () => onOpenChange(false)
      : onInternalClose

    // Handle modal closing
    React.useEffect(() => {
      if (isModalOpen) {
        const handleEscape = (e: KeyboardEvent) => {
          if (e.key === 'Escape') {
            onModalClose()
          }
        }

        const handleClickOutside = (e: MouseEvent) => {
          const target = e.target as Element
          if (target && !target.closest('[data-scope="dialog"]')) {
            onModalClose()
          }
        }

        document.addEventListener('keydown', handleEscape)
        document.addEventListener('mousedown', handleClickOutside)

        return () => {
          document.removeEventListener('keydown', handleEscape)
          document.removeEventListener('mousedown', handleClickOutside)
        }
      }
    }, [isModalOpen, onModalClose])

    // Memoize the mutation callbacks to prevent re-creation
    const onCompleted = useCallback(() => {
      toast.success(
        t(
          `admin:accountManagement.users.actions.statusChanged_${user.enabled ? 'enabled' : 'disabled'}`,
          {
            name: user.fullname,
            context: user.gender,
          }
        )
      )
      onStatusChange?.()
      onModalClose()
    }, [
      t,
      user.fullname,
      user.enabled,
      user.gender,
      onStatusChange,
      user.enabled,
    ])

    const onError = useCallback(
      (error: any) => {
        toast.error(
          t('admin:accountManagement.users.actions.statusChangeError', {
            error: error.message,
            context: user.gender,
          })
        )
      },
      [t, user.fullname]
    )

    const [changeUserStatus, { loading }] = useMutation(
      ChangeUserStatusDocument,
      {
        onCompleted,
        onError,
      }
    )

    const handleStatusChange = useCallback(async () => {
      try {
        await changeUserStatus({
          variables: {
            id: user.id,
            enabled: !user.enabled,
          },
        })
      } catch (error) {
        // Error is handled by onError callback
      }
    }, [changeUserStatus, user.id, user.enabled])

    // Memoize computed values
    const actionText = useMemo(
      () => (user.enabled ? 'disable' : 'enable'),
      [user.enabled]
    )
    const statusText = useMemo(
      () => (user.enabled ? 'disabled' : 'enabled'),
      [user.enabled]
    )
    const capitalizedActionText = useMemo(
      () => actionText.charAt(0).toUpperCase() + actionText.slice(1),
      [actionText]
    )

    return (
      <>
        {!isHidden && (
          <Button
            variant="ghost"
            colorPalette="red"
            size="xs"
            onClick={onModalOpen}
          >
            <FaUserSlash />
            {t(`admin:accountManagement.users.actions.${actionText}`)}
          </Button>
        )}

        <DialogRoot open={isModalOpen} role="alertdialog" placement="center">
          <DangerOverlay />
          <DialogContent>
            <DialogHeader fontSize="lg" fontWeight="bold">
              {t(
                `admin:accountManagement.users.actions.confirm${capitalizedActionText}.title`,
                {
                  context: user.gender,
                }
              )}
            </DialogHeader>
            <DialogBody>
              <Flex gap="4" align="center" direction="column">
                {user.avatar && (
                  <Avatar
                    size={'full'}
                    maxW="200px"
                    src={user.avatar?.contentUrl}
                  />
                )}
                {t(
                  `admin:accountManagement.users.actions.confirm${capitalizedActionText}.body`,
                  {
                    context: user.gender,
                    name: user.fullname,
                  }
                )}
              </Flex>
            </DialogBody>
            <DialogFooter>
              <Button ref={cancelRef} onClick={onModalClose}>
                {t('global:cancel')}
              </Button>
              <Button
                colorPalette="red"
                onClick={handleStatusChange}
                loading={loading}
                ml={3}
              >
                {t(
                  `admin:accountManagement.users.actions.confirm${capitalizedActionText}.button`,
                  {
                    context: user.gender,
                  }
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </DialogRoot>
      </>
    )
  },
  (prevProps, nextProps) => {
    return (
      prevProps.user.id === nextProps.user.id &&
      prevProps.user.fullname === nextProps.user.fullname &&
      prevProps.user.enabled === nextProps.user.enabled &&
      prevProps.onStatusChange === nextProps.onStatusChange
    )
  }
)
