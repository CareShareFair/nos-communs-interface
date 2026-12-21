import { useMutation } from '@apollo/client/react'
import { Button, Flex } from '@chakra-ui/react'
import React, { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { DangerOverlay } from '@/components/atoms/Modal/Overlay/DangerOverlay'
import type { AdminUserTableRow } from '@/components/molecules/Table/User/useAdminUserTableColumns'
import { Avatar } from '@/components/ui/avatar'
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import { AdminRemoveUserTotpDocument } from '@/graphql/api/generated'

type Props = {
  user: AdminUserTableRow | null
  onOpenChange: (open: boolean) => void
  onCompleted?: () => void
}

export const AdminRemoveUserTotpDialog = React.memo(
  ({ user, onOpenChange, onCompleted }: Props) => {
    const { t } = useTranslation()
    const cancelRef = useRef<HTMLButtonElement>(null)
    const open = Boolean(user)

    const handleClose = useCallback(() => {
      onOpenChange(false)
    }, [onOpenChange])

    useEffect(() => {
      if (!user) {
        return
      }
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          handleClose()
        }
      }
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as Element
        if (target && !target.closest('[data-scope="dialog"]')) {
          handleClose()
        }
      }
      document.addEventListener('keydown', handleEscape)
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('keydown', handleEscape)
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }, [user, handleClose])

    const onMutationCompleted = useCallback(() => {
      if (!user) {
        return
      }
      toast.success(
        t('admin:accountManagement.users.actions.removeTotpSuccess', {
          name: user.fullname,
          context: user.gender,
        })
      )
      onCompleted?.()
      handleClose()
    }, [t, user, onCompleted, handleClose])

    const onMutationError = useCallback(
      (error: { message?: string }) => {
        toast.error(
          t('admin:accountManagement.users.actions.removeTotpError', {
            error: error.message ?? '',
            context: user?.gender,
          })
        )
      },
      [t, user?.gender]
    )

    const [removeTotp, { loading }] = useMutation(AdminRemoveUserTotpDocument, {
      onCompleted: onMutationCompleted,
      onError: onMutationError,
    })

    const handleConfirm = useCallback(async () => {
      if (!user) {
        return
      }
      try {
        await removeTotp({ variables: { id: user.id } })
      } catch {
        // onError
      }
    }, [removeTotp, user])

    if (!user) {
      return null
    }

    return (
      <DialogRoot open={open} role="alertdialog" placement="center">
        <DangerOverlay />
        <DialogContent>
          <DialogHeader fontSize="lg" fontWeight="bold">
            {t(
              'admin:accountManagement.users.actions.confirmRemoveTotp.title',
              { context: user.gender }
            )}
          </DialogHeader>
          <DialogBody>
            <Flex gap="4" align="center" direction="column">
              {user.avatar?.contentUrl ? (
                <Avatar size="full" maxW="200px" src={user.avatar.contentUrl} />
              ) : null}
              {t(
                'admin:accountManagement.users.actions.confirmRemoveTotp.body',
                { context: user.gender, name: user.fullname }
              )}
            </Flex>
          </DialogBody>
          <DialogFooter>
            <Button ref={cancelRef} onClick={handleClose}>
              {t('global:cancel')}
            </Button>
            <Button
              colorPalette="red"
              onClick={handleConfirm}
              loading={loading}
              ml={3}
            >
              {t(
                'admin:accountManagement.users.actions.confirmRemoveTotp.button',
                { context: user.gender }
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    )
  }
)
