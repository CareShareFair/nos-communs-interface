import {
  Box,
  Button,
  Center,
  Dialog,
  HStack,
  Image,
  Kbd,
  Link,
  Portal,
  Text,
  VStack,
} from '@chakra-ui/react'
import { motion } from 'framer-motion'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuExternalLink } from 'react-icons/lu'
import useEvent from 'react-use/lib/useEvent'

import { CloseButton } from '@/components/ui/close-button'
import { useColorModeValue } from '@/components/ui/color-mode'

const MotionImage = motion.create(Image)

export type MaterialPictureNode = {
  id: string
  imageName?: string | null
  size?: number | null
  contentUrl?: string | null
  legend?: string | null
  alt?: string | null
  originalUrl?: string | null
}

interface MaterialPicturesDialogProps {
  materialName: string
  images: MaterialPictureNode[]
  isOpen: boolean
  onClose: () => void
  initialIndex?: number
}

export const MaterialPicturesDialog = ({
  materialName,
  images,
  isOpen,
  onClose,
  initialIndex = 0,
}: MaterialPicturesDialogProps) => {
  const { t } = useTranslation()
  const dialogBg = useColorModeValue('brand.100', 'gray.800')
  const [activeIndex, setActiveIndex] = React.useState(initialIndex)

  React.useEffect(() => {
    if (isOpen) {
      setActiveIndex(Math.min(initialIndex, Math.max(images.length - 1, 0)))
    }
  }, [initialIndex, images.length, isOpen])

  const handleKeyDown = React.useCallback(
    (event: Event) => {
      if (!(event instanceof KeyboardEvent)) {
        return
      }

      if (!isOpen || images.length === 0) {
        return
      }

      if (event.key === 'ArrowLeft' || event.keyCode === 37) {
        setActiveIndex((prev) => Math.max(prev - 1, 0))
      } else if (event.key === 'ArrowRight' || event.keyCode === 39) {
        setActiveIndex((prev) => Math.min(prev + 1, images.length - 1))
      } else if (event.key === 'Escape' || event.keyCode === 27) {
        onClose()
      }
    },
    [images.length, isOpen, onClose]
  )

  useEvent('keydown', handleKeyDown, document)

  const currentImage = images[activeIndex]?.contentUrl
  const currentLegend = images[activeIndex]?.legend
  const currentOriginalUrl = images[activeIndex]?.originalUrl

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={({ open }) => (!open ? onClose() : undefined)}
      size="xl"
    >
      <Portal>
        <Dialog.Backdrop _closed={{ pointerEvents: 'none' }} />
        <Dialog.Positioner>
          <Dialog.Content bg={dialogBg} maxW="6xl">
            <Dialog.CloseTrigger asChild>
              <CloseButton position="absolute" top="3" right="3" />
            </Dialog.CloseTrigger>
            <Dialog.Body>
              {images.length > 0 && (
                <VStack gap={4} mt={2} pb={6} alignItems="stretch">
                  {currentImage && (
                    <Box position="relative" width="fit-content" mx="auto">
                      <Image
                        borderRadius={5}
                        h={{ base: '60vh', md: '70vh' }}
                        minH="400px"
                        objectFit="contain"
                        src={currentImage}
                        alt={images[activeIndex]?.alt || materialName}
                      />
                      {currentLegend && (
                        <HStack
                          position="absolute"
                          top={3}
                          right={3}
                          fontSize="10px"
                          color="white"
                          bg="blackAlpha.600"
                          px={2}
                          py={0.5}
                          borderRadius="sm"
                          zIndex={1}
                          gap={1}
                        >
                          <Text pointerEvents="none">{currentLegend}</Text>
                          {currentOriginalUrl && (
                            <Link
                              href={currentOriginalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              color="inherit"
                              _hover={{ color: 'brand.fg' }}
                            >
                              <LuExternalLink size={10} />
                            </Link>
                          )}
                        </HStack>
                      )}
                    </Box>
                  )}

                  {images.length > 1 && (
                    <Box p={5} w="full">
                      <Center>
                        <HStack>
                          {images.map((image, index) => (
                            <MotionImage
                              key={`${image.id}-${index}`}
                              cursor="pointer"
                              src={image.contentUrl ?? undefined}
                              alt={image.alt || materialName}
                              h="100px"
                              maxW="300px"
                              boxShadow={index === activeIndex ? 'md' : 'sm'}
                              borderBottom={
                                index === activeIndex
                                  ? '2px solid #F6AD55'
                                  : '1px solid #ddd'
                              }
                              onClick={() => setActiveIndex(index)}
                              whileHover={{ scale: 1.02 }}
                            />
                          ))}
                        </HStack>
                      </Center>
                    </Box>
                  )}

                  <Box
                    display="flex"
                    justifyContent={{ base: 'flex-end', md: 'center' }}
                    gap={2}
                    flexWrap="wrap"
                  >
                    {images.length > 1 && (
                      <>
                        <Button
                          onClick={() =>
                            setActiveIndex((prev) =>
                              prev === 0 ? images.length - 1 : prev - 1
                            )
                          }
                          variant="ghost"
                          colorPalette="brand"
                        >
                          <Kbd
                            display={{ base: 'none', md: 'inline-flex' }}
                            mr={2}
                          >
                            ←
                          </Kbd>
                          {t('global:previous')}
                        </Button>
                        <Button
                          onClick={() =>
                            setActiveIndex((prev) => (prev + 1) % images.length)
                          }
                          variant="ghost"
                          colorPalette="brand"
                        >
                          <Kbd
                            display={{ base: 'none', md: 'inline-flex' }}
                            mr={2}
                          >
                            →
                          </Kbd>
                          {t('global:next')}
                        </Button>
                      </>
                    )}
                    <Button
                      onClick={onClose}
                      variant="ghost"
                      colorPalette="brand"
                    >
                      <Kbd display={{ base: 'none', md: 'inline-flex' }} mr={2}>
                        Esc
                      </Kbd>
                      {t('modal.close')}
                    </Button>
                  </Box>
                </VStack>
              )}
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
