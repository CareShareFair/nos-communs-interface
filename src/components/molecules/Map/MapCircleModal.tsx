import { AspectRatio, Box, Center, Flex, HStack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { Heading } from '@/components/atoms/Heading'
import { InsuranceCertificateBadge } from '@/components/atoms/InsuranceCertificateBadge/InsuranceCertificateBadge'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import { LinkButton } from '@/components/ui/link-button'
import { CommunitiesMap_CommunityFragment } from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import { CircleLogo } from '../User/Circle/CircleLogo'

interface Props {
  selectedCircle: CommunitiesMap_CommunityFragment | null
  onCloseModal: () => void
}

export const MapCircleModal = ({ selectedCircle, onCloseModal }: Props) => {
  const { t } = useTranslation()
  const coverBgColor = useColorModeValue('gray.50', 'gray.800')

  // Drive the dialog via `open` instead of mounting/unmounting it. Unmounting
  // while still open prevents Chakra (react-remove-scroll) from cleaning up its
  // scroll-lock / `inert` on the rest of the page, which left the map behind it
  // unable to receive wheel events (zoom appeared "broken" after a marker click).
  return (
    <DialogRoot
      lazyMount
      open={Boolean(selectedCircle)}
      onOpenChange={(details) => {
        if (!details.open) onCloseModal()
      }}
      placement={'center'}
    >
      <DialogBackdrop />
      <DialogContent rounded={'2xl'}>
        {selectedCircle && (
          <>
            <DialogHeader p={0} position="relative">
              <AspectRatio ratio={16 / 9} w="full">
                <Box
                  bgColor={coverBgColor}
                  bgImage={`url(${selectedCircle.cover?.contentUrl ?? '/photos/community-blured.webp'})`}
                  bgSize="cover"
                  bgPos="center"
                  borderTopLeftRadius="2xl"
                  borderTopRightRadius="2xl"
                  opacity={0.5}
                  h={'full'}
                  w={'full'}
                />
              </AspectRatio>
              <Flex
                position="absolute"
                top="0"
                left="0"
                right="0"
                bottom="0"
                alignItems="center"
                justifyContent="center"
                w="full"
                h="full"
                direction="column"
                gap={5}
              >
                <CircleLogo circle={selectedCircle} size={'2xl'} />
                <HStack gap={3} alignItems="center" justifyContent="center">
                  <Heading size="4xl" textAlign="center">
                    {selectedCircle.name}
                  </Heading>
                  <InsuranceCertificateBadge
                    insuranceCertificate={
                      (selectedCircle as any).insuranceCertificateDocument
                    }
                    size="1.5em"
                  />
                </HStack>
              </Flex>
            </DialogHeader>
            <DialogCloseTrigger />
            <DialogBody>
              <Flex direction="column" alignItems="center" mb="4">
                <Box ml="4">
                  <Text fontSize="lg">{selectedCircle.city}</Text>
                  <Text>{selectedCircle.description}</Text>
                </Box>
              </Flex>
              <Center>
                <LinkButton asChild colorPalette="brand">
                  <Link
                    to={generatePath(CommunitiesRoutes.Show, {
                      slug: selectedCircle.slug,
                    })}
                  >
                    {t('communities.map.modal.button')}
                  </Link>
                </LinkButton>
              </Center>
            </DialogBody>
          </>
        )}
      </DialogContent>
    </DialogRoot>
  )
}
