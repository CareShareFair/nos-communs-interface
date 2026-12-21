import { useMutation, useQuery } from '@apollo/client/react'
import { AspectRatio, Box, Flex, Heading } from '@chakra-ui/react'
import { useQueryState } from 'nuqs'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaCheck } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import {
  GetUserCirclesDocument,
  GetUserCirclesQueryVariables,
  JoinCommunityByInvitationLinkDocument,
  JoinCommunityInvitation__CircleFragment,
  JoinCommunityInvitationDocument,
} from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

export const JoinCommunityInvitationDialog = ({
  invitationId,
  variables,
}: {
  invitationId: string
  variables: GetUserCirclesQueryVariables
}) => {
  const { t } = useTranslation()
  const [, setInvitation] = useQueryState('invitation')
  const [invitationDialogOpen, setInvitationDialogOpen] = useState(true)
  const invitationIRI = generatePath(CommunitiesRoutes.InvitationLinksIRI, {
    token: invitationId!,
  })
  const [communityFromInvitation, setCommunityFromInvitation] =
    useState<JoinCommunityInvitation__CircleFragment>()

  const { data: joinInvitationData } = useQuery(
    JoinCommunityInvitationDocument,
    {
      variables: {
        id: invitationIRI,
      },
      skip: !invitationDialogOpen,
    }
  )

  useEffect(() => {
    const circle = joinInvitationData?.circleInvitationLink?.circle
    if (circle) {
      setCommunityFromInvitation(circle)
    }
  }, [joinInvitationData?.circleInvitationLink?.circle])
  const [joinCommunity] = useMutation(JoinCommunityByInvitationLinkDocument)

  const handleClose = () => {
    setInvitationDialogOpen(false)
    void setInvitation(null, { history: 'push' })
  }

  return (
    communityFromInvitation && (
      <DialogRoot
        open={invitationDialogOpen}
        onOpenChange={(e: { open: boolean }) => {
          if (!e.open) {
            handleClose()
          }
        }}
        placement="center"
        lazyMount
      >
        <DialogContent>
          <DialogCloseTrigger onClick={() => handleClose} />
          <DialogHeader p={0}>
            <AspectRatio ratio={16 / 9} w="full">
              <Box
                bgImage={`url(${communityFromInvitation.cover?.contentUrl ?? '/photos/community-blured.webp'})`}
                bgSize="cover"
                bgPos="center"
                roundedTop={'2xl'}
                opacity={0.2}
                h={'full'}
                w={'full'}
              >
                <DialogCloseTrigger onClick={() => handleClose} />
              </Box>
            </AspectRatio>
            <Flex
              position="absolute"
              marginTop={-220}
              alignItems="center"
              w="full"
              direction="column"
              gap={5}
            >
              <CircleLogo circle={communityFromInvitation} size={'2xl'} />
              <Heading size="4xl" textAlign="center">
                {communityFromInvitation.name}
              </Heading>
            </Flex>
          </DialogHeader>
          <DialogBody>
            <Flex direction="column" alignItems="center" mb="4">
              <Box ml="4">
                <Heading size="2xl" textAlign="center">
                  {t('communities.joinCommunity.modal.title')}
                </Heading>
                {t('communities.joinCommunity.modal.description', {
                  community: {
                    name: communityFromInvitation.name,
                  },
                })}
              </Box>
            </Flex>
            <Flex gap={5} justifyContent="center">
              <Button
                onClick={() =>
                  joinCommunity({
                    variables: {
                      invitationLinkId: invitationIRI,
                    },
                    refetchQueries: [
                      {
                        query: GetUserCirclesDocument,
                        variables,
                      },
                    ],
                    onCompleted: (res) => {
                      if (res.joinCircleMembership?.circleMembership) {
                        handleClose()
                        toast.success(
                          t('toasts:communities.joinCommunity.modal.success')
                        )
                      }
                    },
                    onError: () => {
                      toast.error(
                        t('toasts:communities.joinCommunity.modal.error')
                      )
                    },
                  })
                }
                colorPalette="green"
              >
                <FaCheck />
                {t(
                  'communities.my_communities.index.table.actions.acceptInvitation'
                )}
              </Button>
            </Flex>
          </DialogBody>
        </DialogContent>
      </DialogRoot>
    )
  )
}
