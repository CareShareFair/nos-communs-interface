import { useMutation } from '@apollo/client/react'
import { Badge, Flex, Group, Table, VStack } from '@chakra-ui/react'
import * as React from 'react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuEye,
  LuLayoutDashboard,
  LuPowerOff,
  LuSettings,
  LuTrash2,
} from 'react-icons/lu'
import { toast } from 'react-toastify'

import { AcceptInvitationButton } from '@/components/atoms/Button/circle/membership/CircleMembershipStatusActionButton'
import { Heading } from '@/components/atoms/Heading'
import type { ThreeDotsMenuItem } from '@/components/atoms/Menu/ThreeDotsMenu'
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
import { Tooltip } from '@/components/ui/tooltip'
import {
  CircleMembershipsTable__CircleMembershipFragment,
  DeleteCircleDocument,
  GetUserCirclesDocument,
  GetUserCirclesQueryVariables,
  LeaveCircleMembershipDocument,
} from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useNavigate } from '@/routing'

import { CircleLogo } from '../../User/Circle/CircleLogo'

export const CircleMembershipsTable = ({
  circleMemberships,
  variables,
}: {
  circleMemberships: CircleMembershipsTable__CircleMembershipFragment[]
  variables: GetUserCirclesQueryVariables
}) => {
  const { t } = useTranslation()
  const tableBgColor = useColorModeValue('gray.50', 'gray.800')
  const dialogBg = useColorModeValue('blue.50', 'blue.900')
  const [deleteCircle] = useMutation(DeleteCircleDocument)
  const navigate = useNavigate()
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string
    name: string
    slug: string
  } | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [leaveTarget, setLeaveTarget] = useState<{
    membershipId: string
    name: string
  } | null>(null)
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false)
  const [leaveCircleMembership, { loading: leaveLoading }] = useMutation(
    LeaveCircleMembershipDocument,
    {
      refetchQueries: [{ query: GetUserCirclesDocument, variables }],
    }
  )

  const onDelete = useCallback(
    (circle: { id: string }) => {
      deleteCircle({
        variables: { input: { id: circle.id } },
        refetchQueries: [{ query: GetUserCirclesDocument, variables }],
      })
      toast.success(t('toasts:communities.form.delete.success'))
      setDeleteDialogOpen(false)
      setDeleteTarget(null)
      // Defer navigation until the modal close transition/cleanup has run,
      // otherwise the router.push is silently cancelled (see ForkButton).
      setTimeout(() => {
        navigate(generatePath(CommunitiesRoutes.MyCommunities))
      }, 150)
    },
    [deleteCircle, variables, t, navigate]
  )

  const onDeleteConfirm = useCallback(() => {
    if (deleteTarget) onDelete(deleteTarget)
  }, [deleteTarget, onDelete])

  return (
    circleMemberships.length > 0 && (
      <>
        <Table.Root w="100%" my={25} borderRadius="2xl" striped size="sm">
          <Table.Header>
            <Table.Row>
              {['name'].map((item) => (
                <Table.ColumnHeader key={item} p={4} bgColor={tableBgColor}>
                  {t(`communities.my_communities.index.table.${item}`)}
                </Table.ColumnHeader>
              ))}
              <Table.ColumnHeader
                p={4}
                bgColor={tableBgColor}
                textAlign="right"
              >
                {t('communities.my_communities.index.table.actions.label')}
              </Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {circleMemberships.map((node) => {
              const slug = node.circle.slug
              const handleMenuSelect = (key: string) => {
                if (key === 'see') {
                  navigate(generatePath(CommunitiesRoutes.Show, { slug }))
                  return
                }
                if (key === 'edit') {
                  navigate(generatePath(CommunitiesRoutes.Edit, { slug }))
                  return
                }
                if (key === 'accessDashboard') {
                  navigate(generatePath(CommunitiesRoutes.Dashboard, { slug }))
                  return
                }
                if (key === 'delete') {
                  setDeleteTarget({
                    id: node.circle.id,
                    name: node.circle.name,
                    slug: node.circle.slug,
                  })
                  setDeleteDialogOpen(true)
                }
                if (key === 'leave') {
                  setLeaveTarget({
                    membershipId: node.id,
                    name: node.circle.name,
                  })
                  setLeaveDialogOpen(true)
                }
              }

              const buttons: ThreeDotsMenuItem[] = [
                { key: 'see', label: t('global:see'), icon: <LuEye /> },
              ]
              const actions = node.circle.activeUserActions ?? []
              if (actions.includes('leave') && node.status === 'ok') {
                buttons.push({
                  key: 'leave',
                  label: t(
                    'communities.my_communities.index.table.actions.leave'
                  ),
                  icon: <LuPowerOff />,
                  destructive: true,
                })
              }
              if (actions.includes('edit')) {
                buttons.push({
                  key: 'edit',
                  label: t('communities.my_communities.index.table.manage'),
                  icon: <LuSettings />,
                })
              }
              if (actions.includes('accessDashboard')) {
                buttons.push({
                  key: 'accessDashboard',
                  label: t(
                    'communities.my_communities.index.table.actions.dashboard'
                  ),
                  icon: <LuLayoutDashboard />,
                })
              }
              if (actions.includes('delete')) {
                buttons.push({
                  key: 'delete',
                  label: t(
                    'communities.my_communities.index.table.actions.delete'
                  ),
                  icon: <LuTrash2 />,
                  destructive: true,
                })
              }

              return (
                <Table.Row key={`circleMembership-${node.id}`}>
                  <Table.Cell>
                    <Flex alignItems="center" gap={3}>
                      <CircleLogo
                        circle={node.circle}
                        alt={`${t(
                          'communities.my_communities.index.table.logo'
                        )} ${node.circle.name}`}
                      />
                      <VStack>
                        <Link
                          to={generatePath(CommunitiesRoutes.Show, {
                            slug: node.circle.slug,
                          })}
                        >
                          {node.circle.name}
                        </Link>
                      </VStack>
                      {['invited', 'pending'].includes(node.status) && (
                        <Tooltip
                          content={t(
                            `communities.my_communities.index.table.status.${node.status}_tooltip`
                          )}
                        >
                          <Badge
                            px="2"
                            variant="solid"
                            bgColor="brand.400"
                            rounded="full"
                            textTransform="capitalize"
                          >
                            {t(
                              `communities.my_communities.index.table.status.${node.status}`,
                              {
                                context: node.user.gender || 'other',
                              }
                            )}
                          </Badge>
                        </Tooltip>
                      )}
                    </Flex>
                  </Table.Cell>
                  <Table.Cell textAlign="right">
                    <Group>
                      {node.statusTransitionAvailables
                        ?.filter((a: string) => a === 'acceptInvitation')
                        ?.map(() => (
                          <AcceptInvitationButton
                            key={`acceptInvitationButton${node.circle.slug}`}
                            circleMembership={node}
                          />
                        ))}
                      <ThreeDotsMenu
                        ariaLabel={t(
                          'communities.my_communities.index.table.actions.label'
                        )}
                        buttons={buttons}
                        onSelect={handleMenuSelect}
                      />
                    </Group>
                  </Table.Cell>
                </Table.Row>
              )
            })}
          </Table.Body>
        </Table.Root>

        <DialogRoot
          lazyMount
          open={deleteDialogOpen}
          onOpenChange={(e: { open: boolean }) => {
            setDeleteDialogOpen(e.open)
            if (!e.open) setDeleteTarget(null)
          }}
          placement="center"
          closeOnEscape
        >
          <DialogContent bg={dialogBg} zIndex={1600}>
            <DialogHeader>
              <Heading size="lg" fontWeight="bold">
                {t(
                  'communities.my_communities.index.table.actions.delete_confirm_title'
                )}
              </Heading>
            </DialogHeader>
            <DialogCloseTrigger />
            <DialogBody>
              {t(
                'communities.my_communities.index.table.actions.delete_confirm_description',
                { name: deleteTarget?.name ?? '' }
              )}
            </DialogBody>
            <DialogFooter>
              <Group>
                <DialogActionTrigger asChild>
                  <Button variant="outline">{t('global:cancel')}</Button>
                </DialogActionTrigger>
                <Button
                  colorPalette="red"
                  onClick={onDeleteConfirm}
                  disabled={!deleteTarget}
                >
                  {t('communities.my_communities.index.table.actions.delete')}
                </Button>
              </Group>
            </DialogFooter>
          </DialogContent>
        </DialogRoot>

        <DialogRoot
          lazyMount
          open={leaveDialogOpen}
          onOpenChange={(e: { open: boolean }) => {
            setLeaveDialogOpen(e.open)
            if (!e.open) setLeaveTarget(null)
          }}
          placement="center"
          closeOnEscape
        >
          <DialogContent bg={dialogBg} zIndex={1600}>
            <DialogHeader>
              <Heading size="lg" fontWeight="bold">
                {t(
                  'communities.my_communities.index.table.actions.leave_confirm_title'
                )}
              </Heading>
            </DialogHeader>
            <DialogCloseTrigger />
            <DialogBody>
              {t(
                'communities.my_communities.index.table.actions.leave_confirm_description',
                { name: leaveTarget?.name ?? '' }
              )}
            </DialogBody>
            <DialogFooter>
              <Group>
                <DialogActionTrigger asChild>
                  <Button variant="outline">{t('global:cancel')}</Button>
                </DialogActionTrigger>
                <Button
                  colorPalette="red"
                  loading={leaveLoading}
                  disabled={!leaveTarget}
                  onClick={async () => {
                    if (!leaveTarget) return
                    try {
                      await leaveCircleMembership({
                        variables: { id: leaveTarget.membershipId },
                      })
                      toast.success(
                        t('communities.show.actions.quit.success', {
                          name: leaveTarget.name,
                        })
                      )
                      setLeaveDialogOpen(false)
                      setLeaveTarget(null)
                    } catch {
                      toast.error(t('communities.show.actions.quit.error'))
                    }
                  }}
                >
                  {t('communities.my_communities.index.table.actions.leave')}
                </Button>
              </Group>
            </DialogFooter>
          </DialogContent>
        </DialogRoot>
      </>
    )
  )
}
