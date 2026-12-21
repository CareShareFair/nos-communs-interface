'use client'

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import { Box, HStack, Spinner, Text, VStack } from '@chakra-ui/react'
import { parseAsString, useQueryStates } from 'nuqs'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { NetworkCardPresentation } from '@/components/molecules/Cards/NetworkCard/NetworkCardPresentation'
import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  GetUserNetworksDocument,
  GetUserNetworksForContextMenuDocument,
  HandleCommunityInvitationDocument,
  InvitationDocument,
  NetworkCircleJoinInvitationDialog_ItemDocument,
  NetworkCircleJoinInvitationDialog_RespondDocument,
} from '@/graphql/api/generated'
import { GET_USER_NETWORKS_USER_MENU_VARIABLES } from '@/graphql/getUserNetworksUserMenuVariables'
import { APIRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'
import { networkJoinAcceptedConfettiPreset } from '@/utils/confetti/networkJoinAcceptedConfettiPreset'
import { fireViewportConfettiNearToastStack } from '@/utils/confetti/viewportConfetti'

/**
 * Opens when the community networks URL includes `?invitationId=` (e.g. from email / in-app redirect).
 */
export function NetworkCircleJoinInvitationDialog() {
  const { t } = useTranslation()
  const apolloClient = useApolloClient()
  const [
    { invitationId: joinRequestId, invitation: invitationId },
    setInvitationParams,
  ] = useQueryStates({
    invitationId: parseAsString,
    invitation: parseAsString,
  })

  const joinRequestIri =
    joinRequestId == null
      ? null
      : joinRequestId.startsWith('/')
        ? joinRequestId
        : generatePath(APIRoutes.IRI, {
            ns: 'network_circle_join_requests',
            id: joinRequestId,
          })

  const invitationIri =
    invitationId == null
      ? null
      : invitationId.startsWith('/')
        ? invitationId
        : generatePath(UserRoutes.InvitationsIRI, {
            id: invitationId,
          })

  const mode: 'join_request' | 'invitation' | null = joinRequestIri
    ? 'join_request'
    : invitationIri
      ? 'invitation'
      : null

  const [open, setOpen] = useState(Boolean(mode))

  useEffect(() => {
    setOpen(Boolean(mode))
  }, [mode])

  const clearInvitationParam = useCallback(() => {
    void setInvitationParams({ invitationId: null, invitation: null })
  }, [setInvitationParams])

  const handleClose = useCallback(() => {
    setOpen(false)
    clearInvitationParam()
  }, [clearInvitationParam])

  const { data, loading, error } = useQuery(
    NetworkCircleJoinInvitationDialog_ItemDocument,
    {
      variables: { id: joinRequestIri! },
      skip: !open || !joinRequestIri,
      fetchPolicy: 'network-only',
    }
  )
  const {
    data: invitationData,
    loading: invitationLoading,
    error: invitationError,
  } = useQuery(InvitationDocument, {
    variables: { id: invitationIri! },
    skip: !open || !invitationIri,
    fetchPolicy: 'network-only',
  })

  const item = data?.networkCircleJoinRequest
  const invitation = invitationData?.invitation
  const inviterFullname = invitation?.invitedBy?.fullname?.trim() ?? ''

  useEffect(() => {
    if (error) {
      toast.error(t('networks.joinInvitation.loadError'))
      clearInvitationParam()
      setOpen(false)
    }
  }, [error, t, clearInvitationParam])
  useEffect(() => {
    if (invitationError) {
      toast.error(t('networks.joinInvitation.loadError'))
      clearInvitationParam()
      setOpen(false)
    }
  }, [invitationError, t, clearInvitationParam])

  useEffect(() => {
    if (!loading && open && joinRequestIri && data && item == null && !error) {
      toast.error(t('networks.joinInvitation.loadError'))
      clearInvitationParam()
      setOpen(false)
    }
  }, [
    loading,
    open,
    joinRequestIri,
    data,
    item,
    error,
    t,
    clearInvitationParam,
  ])
  useEffect(() => {
    if (
      !invitationLoading &&
      open &&
      invitationIri &&
      invitationData &&
      invitation == null &&
      !invitationError
    ) {
      toast.error(t('networks.joinInvitation.loadError'))
      clearInvitationParam()
      setOpen(false)
    }
  }, [
    invitationLoading,
    open,
    invitationIri,
    invitationData,
    invitation,
    invitationError,
    t,
    clearInvitationParam,
  ])

  useEffect(() => {
    if (
      !loading &&
      mode === 'join_request' &&
      item &&
      item.status !== 'pending'
    ) {
      clearInvitationParam()
      setOpen(false)
    }
  }, [loading, mode, item, clearInvitationParam])
  useEffect(() => {
    if (
      !invitationLoading &&
      mode === 'invitation' &&
      invitation &&
      invitation.invited
    ) {
      clearInvitationParam()
      setOpen(false)
    }
  }, [invitationLoading, mode, invitation, clearInvitationParam])

  const [respond, { loading: submitting }] = useMutation(
    NetworkCircleJoinInvitationDialog_RespondDocument,
    {
      refetchQueries: [
        { query: GetUserNetworksDocument },
        {
          query: GetUserNetworksForContextMenuDocument,
          variables: GET_USER_NETWORKS_USER_MENU_VARIABLES,
        },
      ],
      awaitRefetchQueries: true,
    }
  )
  const [handleInvitation, { loading: handlingInvitation }] = useMutation(
    HandleCommunityInvitationDocument,
    {
      refetchQueries: [
        { query: GetUserNetworksDocument },
        {
          query: GetUserNetworksForContextMenuDocument,
          variables: GET_USER_NETWORKS_USER_MENU_VARIABLES,
        },
      ],
      awaitRefetchQueries: true,
    }
  )

  const onRespond = async (accept: boolean) => {
    if (mode === 'join_request' && joinRequestIri) {
      const networkName = item?.network?.name ?? item?.networkName ?? ''
      try {
        await respond({
          variables: {
            input: { id: joinRequestIri, accept },
          },
        })
        // Ensure /my/networks updates immediately with current active variables.
        await apolloClient.refetchQueries({ include: 'active' })
        if (accept) {
          fireViewportConfettiNearToastStack(networkJoinAcceptedConfettiPreset)
          toast.success(
            networkName.trim()
              ? t('networks.joinInvitation.welcomeAccepted', { networkName })
              : t('networks.joinInvitation.welcomeAcceptedGeneric'),
            { autoClose: 6500 }
          )
        } else {
          toast.success(t('networks.joinInvitation.successDeclined'))
        }
        handleClose()
      } catch {
        toast.error(t('networks.joinInvitation.respondError'))
      }
      return
    }

    if (mode === 'invitation' && invitationIri) {
      const invitationNetworkName = invitation?.network?.name?.trim() ?? ''
      try {
        await handleInvitation({
          variables: {
            id: invitationIri,
            decision: accept ? 'accept' : 'decline',
          },
        })
        // Ensure /my/networks updates immediately with current active variables.
        await apolloClient.refetchQueries({ include: 'active' })
        if (accept) {
          fireViewportConfettiNearToastStack(networkJoinAcceptedConfettiPreset)
          toast.success(
            invitationNetworkName
              ? t('networks.joinInvitation.welcomeAcceptedAdmin', {
                  networkName: invitationNetworkName,
                })
              : t('networks.joinInvitation.welcomeAcceptedGeneric'),
            {
              autoClose: 6500,
            }
          )
        } else {
          toast.success(t('networks.joinInvitation.successDeclined'))
        }
        handleClose()
      } catch {
        toast.error(t('networks.joinInvitation.respondError'))
      }
    }
  }

  if (!mode) {
    return null
  }

  const isLoading = loading || invitationLoading
  const isSubmitting = submitting || handlingInvitation
  const canAccept =
    mode === 'join_request'
      ? Boolean(item && item.status === 'pending')
      : Boolean(invitation && !invitation.invited)

  return (
    <DialogRoot
      open={open}
      onOpenChange={(e: { open: boolean }) => {
        if (!e.open) {
          handleClose()
        }
      }}
      placement="center"
      lazyMount
    >
      <DialogContent maxW="lg">
        <DialogCloseTrigger />
        <DialogHeader>
          <DialogTitle>{t('networks.joinInvitation.title')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          {isLoading ? (
            <VStack py={6}>
              <Spinner />
            </VStack>
          ) : mode === 'join_request' && item?.network ? (
            <VStack gap={4} align="stretch">
              <Box pointerEvents="none">
                <NetworkCardPresentation
                  borderRadius={16}
                  title={item.network.name}
                  description={item.network.description}
                  logoNetwork={item.network}
                />
              </Box>
              <Text fontSize="sm" color="fg.muted">
                {t('networks.joinInvitation.description', {
                  networkName: item.networkName,
                  circleName: item.circleName,
                })}
              </Text>
            </VStack>
          ) : mode === 'join_request' && item ? (
            <Text fontSize="sm" color="fg.muted">
              {t('networks.joinInvitation.description', {
                networkName: item.networkName,
                circleName: item.circleName,
              })}
            </Text>
          ) : mode === 'invitation' ? (
            <VStack gap={4} align="stretch">
              {invitation?.network && (
                <Box pointerEvents="none">
                  <NetworkCardPresentation
                    borderRadius={16}
                    title={invitation.network.name}
                    description={invitation.network.description}
                    logoNetwork={invitation.network}
                  />
                </Box>
              )}
              <Text fontSize="sm" color="fg.muted">
                {invitation?.network?.name
                  ? t(
                      'networks.joinInvitation.networkAdminDescriptionWithNetwork',
                      {
                        networkName: invitation.network.name,
                      }
                    )
                  : t('networks.joinInvitation.networkAdminDescription')}
              </Text>
              {inviterFullname ? (
                <Text fontSize="sm" color="fg.muted">
                  {t('networks.joinInvitation.invitedBy', {
                    inviterName: inviterFullname,
                  })}
                </Text>
              ) : null}
            </VStack>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <HStack gap={3} flexWrap="wrap" justify="flex-end" w="full">
            <Button
              variant="outline"
              onClick={() => onRespond(false)}
              disabled={isSubmitting || isLoading}
            >
              {t('networks.joinInvitation.decline')}
            </Button>
            <Button
              colorPalette="brand"
              onClick={() => onRespond(true)}
              loading={isSubmitting}
              disabled={isLoading || !canAccept}
            >
              {t('networks.joinInvitation.accept')}
            </Button>
          </HStack>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
