import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

export const SidebarsPage = () => {
  return (
    <div>
      <Container>
        <H1>Barres Latérales</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">
              Aucun composant disponible pour le moment
            </Heading>
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
