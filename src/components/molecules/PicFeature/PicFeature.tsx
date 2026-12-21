import { Box, Center, Image, Stack } from '@chakra-ui/react'
import { type ReactNode } from 'react'

import { Heading } from '@/components/atoms/Heading'
import { useColorModeValue } from '@/components/ui/color-mode'

type PicFeatureProps = {
  picturePosition?: 'left' | 'right'
  feature: {
    title: ReactNode
    description: string
    image: string
    button?: ReactNode
  }
}

export const PicFeature = ({
  feature: { title, description, image, button },
  picturePosition = 'left',
}: PicFeatureProps) => {
  return (
    <Stack
      gap={{ base: '4', lg: '20' }}
      direction={{ base: 'column', lg: 'row' }}
    >
      <Box
        maxW={{ lg: 'lg' }}
        order={{ base: 2, lg: picturePosition === 'right' ? 1 : 2 }}
      >
        <Heading
          as={'h3'}
          size="3xl"
          mt="10"
          fontWeight="extrabold"
          letterSpacing="tight"
          lineHeight="normal"
        >
          {title}
        </Heading>
        <Box
          fontSize="lg"
          mt="6"
          color={useColorModeValue('gray.600', 'gray.400')}
          my={10}
        >
          {description}
        </Box>
        {button}
      </Box>
      <Box order={{ base: 1, lg: picturePosition === 'right' ? 2 : 1 }}>
        <Center flex="1" shadow="lg" minH="26rem" maxW={{ lg: 'xl' }}>
          <Image
            rounded={'lg'}
            objectFit="cover"
            w="full"
            h="full"
            htmlWidth="576px"
            htmlHeight="420px"
            src={image}
            alt="Bring team together"
          />
        </Center>
      </Box>
    </Stack>
  )
}
