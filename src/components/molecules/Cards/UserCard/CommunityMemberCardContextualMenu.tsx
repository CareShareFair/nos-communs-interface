import './CommunityMemberCardContextualMenu.css'

import { useApolloClient, useMutation } from '@apollo/client/react'
import { Group } from '@chakra-ui/react'
import React, { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuArrowDown,
  LuCircleX,
  LuCrown,
  LuLogOut,
  LuShieldCheck,
} from 'react-icons/lu'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { useAuth } from '@/auth/useAuth'
import { Heading } from '@/components/atoms/Heading'
import { ThreeDotsMenu } from '@/components/atoms/Menu/ThreeDotsMenu'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogActionTrigger,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import type { CirclePermissionType } from '@/graphql/api/generated'
import {
  CommunityMemberCardContextualMenu_ChangePermissionDocument,
  CommunityMemberCardFragment,
  KickCircleMembershipDocument,
  LeaveCircleMembershipDocument,
  LeaveCircleMembershipMutation,
  LeaveCircleMembershipMutationVariables,
} from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { useNavigate } from '@/routing'
import { canKick } from '@/utils/circlePermissionHierarchy'

const PERMISSION_ICONS: Record<string, React.ReactNode> = {
  demoteToMember: <LuArrowDown />,
  promoteToAdmin: <LuShieldCheck />,
  promoteToOwner: <LuCrown />,
}

export const CommunityMemberCardContextualMenu = ({
  membership,
  currentUserPermission,
  currentUserId,
  communityName,
}: {
  membership: CommunityMemberCardFragment
  currentUserPermission?: CirclePermissionType
  currentUserId?: string
  communityName?: string
}) => {
  const { t } = useTranslation()
  const auth = useAuth()
  const navigate = useNavigate()
  const client = useApolloClient()
  const [changePermission] = useMutation(
    CommunityMemberCardContextualMenu_ChangePermissionDocument,
    {
      update() {
        refetchActiveApolloQueries(client)
      },
    }
  )
  const [kickMembership] = useMutation(KickCircleMembershipDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })
  const [leaveMembership] = useMutation<
    LeaveCircleMembershipMutation,
    LeaveCircleMembershipMutationVariables
  >(LeaveCircleMembershipDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })
  const [action, setAction] = useState<string>()
  const [isOpen, setOpen] = useState(false)
  const [isLeaveOpen, setLeaveOpen] = useState(false)

  const resolvedCurrentUserId = currentUserId ?? auth.user?.id
  const isTargetSelf = membership.user.id === resolvedCurrentUserId
  const isActiveMember = membership.status === 'ok'
  const allowKick =
    isActiveMember &&
    canKick(currentUserPermission, membership.permission, isTargetSelf)

  const onPermissionAction = (id: string, transition: string) => {
    changePermission({ variables: { id, transition } }).then((r) => {
      const data = r.data?.changePermissionCircleMembership?.circleMembership
      if (data === null) {
        toast.success(
          t(`communities.show.users.updatePermission.toast_${transition}`, {
            context: 'error',
          })
        )
        return
      }
      toast.success(
        t(`communities.show.users.updatePermission.toast_${transition}`, {
          context: membership?.user.gender,
          name: membership?.user.firstname,
        })
      )
      setOpen(false)
    })
  }

  const onKick = async () => {
    try {
      await kickMembership({ variables: { id: membership.id } })
      toast.success(
        t('communities.show.users.kick.toast_success', {
          name: membership.user.firstname,
        })
      )
      setOpen(false)
    } catch {
      toast.error(t('communities.show.users.kick.toast_error'))
    }
  }

  const onConfirm = () => {
    if (action === 'kick') {
      onKick()
      return
    }
    if (action) {
      onPermissionAction(membership.id, action)
    }
  }

  const handleMenuSelect = useCallback((key: string) => {
    if (key === 'kick') {
      setAction('kick')
      setOpen(true)
      return
    }
    if (key === 'leave') {
      setLeaveOpen(true)
      return
    }
    if (key.startsWith('permission:')) {
      setAction(key.slice('permission:'.length))
      setOpen(true)
    }
  }, [])

  const permissionItems = useMemo(
    () =>
      !isTargetSelf && !['pending', 'invited'].includes(membership.status)
        ? (membership.permissionTransitionAvailables ?? []).map(
            (transition: string) => ({
              key: `permission:${transition}`,
              label: t('communities.show.users.actions', {
                context: transition,
              }),
              icon: PERMISSION_ICONS[transition] ?? undefined,
            })
          )
        : [],
    [
      membership.status,
      membership.permissionTransitionAvailables,
      t,
      isTargetSelf,
    ]
  )

  const kickItems = useMemo(() => {
    if (!allowKick) return []
    return [
      {
        key: 'kick',
        label: t('communities.show.users.actions_kick'),
        icon: <LuCircleX />,
        destructive: true,
      },
    ]
  }, [allowKick, t])

  const leaveItems = useMemo(() => {
    if (!isTargetSelf) return []
    return [
      {
        key: 'leave',
        label: t('communities.show.actions.quit.button'),
        icon: <LuLogOut />,
        destructive: true,
      },
    ]
  }, [isTargetSelf, t])

  const buttons = useMemo(
    () => [...permissionItems, ...kickItems, ...leaveItems],
    [permissionItems, kickItems, leaveItems]
  )
  const dialogContentProps = {
    bg: useColorModeValue('blue.50', 'blue.900'),
  }
  const quitDialogBg = useColorModeValue('red.50', 'red.900')

  const dialogTitleKey = `communities.show.users.actionName_${action}`
  const dialogDescKey = `communities.show.users.actionDescription_${action}`

  return (
    buttons.length > 0 && (
      <>
        <ThreeDotsMenu
          ariaLabel="Actions"
          buttons={buttons}
          onSelect={handleMenuSelect}
        />
        {action && (
          <DialogRoot
            lazyMount
            open={isOpen}
            onOpenChange={(e: { open: boolean }) => setOpen(e.open)}
            placement="center"
            closeOnEscape={true}
          >
            <DialogContent {...dialogContentProps} zIndex={1600}>
              <DialogHeader>
                <Heading size="lg" fontWeight="bold">
                  {t(dialogTitleKey, {
                    defaultValue: action,
                  })}
                </Heading>
              </DialogHeader>
              <DialogCloseTrigger />
              <DialogBody>
                {t(dialogDescKey, {
                  context: membership.user.gender,
                  name: membership.user.firstname,
                  defaultValue: '',
                })}
              </DialogBody>
              <DialogFooter>
                <Group>
                  <DialogActionTrigger asChild>
                    <Button variant="outline">{t('global:cancel')}</Button>
                  </DialogActionTrigger>
                  <Button onClick={onConfirm}>{t('global:continue')}</Button>
                </Group>
              </DialogFooter>
            </DialogContent>
          </DialogRoot>
        )}
        {isLeaveOpen && (
          <DialogRoot
            lazyMount
            open={isLeaveOpen}
            onOpenChange={(e: { open: boolean }) => setLeaveOpen(e.open)}
            placement="center"
            closeOnEscape={true}
          >
            <DialogContent bg={quitDialogBg} zIndex={1600}>
              <DialogHeader>
                <Heading size="lg" fontWeight="bold">
                  {t('communities.show.actions.quit.confirmTitle')}
                </Heading>
              </DialogHeader>
              <DialogCloseTrigger />
              <DialogBody>
                {t('communities.show.actions.quit.confirm', {
                  name: communityName ?? '',
                })}
              </DialogBody>
              <DialogFooter>
                <Group>
                  <DialogActionTrigger asChild>
                    <Button variant="outline">{t('global:cancel')}</Button>
                  </DialogActionTrigger>
                  <Button
                    colorPalette="red"
                    onClick={async () => {
                      try {
                        await leaveMembership({
                          variables: { id: membership.id },
                        })
                        toast.success(
                          t('communities.show.actions.quit.success', {
                            name: communityName ?? '',
                          })
                        )
                        setLeaveOpen(false)
                        // Defer navigation until the modal close transition/cleanup
                        // has run, otherwise the router.push is silently cancelled
                        // (see ForkButton).
                        setTimeout(() => {
                          navigate(CommunitiesRoutes.MyCommunities)
                        }, 150)
                      } catch {
                        toast.error(t('communities.show.actions.quit.error'))
                      }
                    }}
                  >
                    {t('communities.show.actions.quit.button')}
                  </Button>
                </Group>
              </DialogFooter>
            </DialogContent>
          </DialogRoot>
        )}
      </>
    )
  )
}
