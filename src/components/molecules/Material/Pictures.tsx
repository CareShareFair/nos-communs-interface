import {
  Box,
  Button,
  HStack,
  Image,
  Link,
  Text,
  useDisclosure,
} from '@chakra-ui/react'
import { motion } from 'framer-motion'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { FaExpand } from 'react-icons/fa'
import { LuExternalLink } from 'react-icons/lu'

import { MaterialPicturesDialog } from './MaterialPicturesDialog'

const MotionImage = motion.create(Image)
const MotionBox = motion.create(Box)

export const Pictures = ({
  material,
  imageConnection,
  borderRadius = '10px',
}: {
  material: {
    name: string
  }
  imageConnection?: {
    edges?: ({
      cursor: string
      node?: {
        id: string
        imageName?: string | null
        size?: number | null
        contentUrl?: string | null
        legend?: string | null
        alt?: string | null
        originalUrl?: string | null
      } | null
    } | null)[]
  }
  borderRadius?: string
}) => {
  const images =
    imageConnection?.edges
      ?.map((edge) => edge?.node)
      // Nos Communs : une image sans adresse donnait une requête vers « undefined » (404)
      .filter(
        (node): node is NonNullable<typeof node> => Boolean(node?.contentUrl)
      ) || []

  const { t } = useTranslation()
  const { open, onOpen, onClose } = useDisclosure()
  const [initialDialogIndex, setInitialDialogIndex] = React.useState(0)

  return (
    <Box
      w="100%"
      borderRadius={borderRadius}
      bgGradient="linear(to-r, gray.200, gray.300)"
    >
      {images.length > 0 && (
        <MotionBox
          position="relative"
          width="100%"
          display="inline-block"
          initial="initial"
          whileHover={images.length > 1 ? 'hover' : undefined}
        >
          {images.length > 1 && (
            <MotionImage
              src={images[1].contentUrl ?? undefined}
              position="absolute"
              top={0}
              left={0}
              w="100%"
              h="100%"
              maxH={455}
              objectFit="cover"
              borderRadius={borderRadius}
              variants={{
                initial: { rotate: 0, x: 0, y: 0, opacity: 0 },
                hover: { rotate: 2, x: 4, y: 2, opacity: 0.5 },
              }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              aria-hidden
            />
          )}
          <MotionBox
            position="relative"
            width="100%"
            display="inline-block"
            zIndex={1}
            variants={{
              initial: { y: 0, rotate: 0 },
              hover: {
                y: -12,
                rotate: -2.5,
                transition: {
                  duration: 0.35,
                  ease: 'easeOut',
                },
              },
            }}
          >
            <MotionImage
              title={
                images.length > 1 ? t('pooling.show.pictures.seeOthers') : ''
              }
              cursor="pointer"
              maxH={455}
              w="100%"
              objectFit="cover"
              boxShadow="lg"
              borderRadius={borderRadius}
              src={images[0].contentUrl ?? undefined}
              alt={images[0].alt || material.name}
              onClick={() => {
                setInitialDialogIndex(0)
                onOpen()
              }}
            />
            {images[0].legend && (
              <HStack
                position="absolute"
                top={2}
                right={2}
                fontSize="10px"
                color="white"
                bg="blackAlpha.600"
                px={2}
                py={0.5}
                borderRadius="sm"
                zIndex={1}
                gap={1}
              >
                <Text pointerEvents="none">{images[0].legend}</Text>
                {images[0].originalUrl && (
                  <Link
                    href={images[0].originalUrl}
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
            <HStack position="absolute" right={0} bottom="0" m="5">
              <Button
                size="xs"
                px={2}
                mt={8}
                colorPalette="brand"
                onClick={() => {
                  setInitialDialogIndex(0)
                  onOpen()
                }}
                variant="solid"
              >
                <FaExpand />
              </Button>
            </HStack>
          </MotionBox>

          <MaterialPicturesDialog
            images={images}
            isOpen={open}
            onClose={onClose}
            materialName={material.name}
            initialIndex={initialDialogIndex}
          />
        </MotionBox>
      )}
    </Box>
  )
}
