import { Box, Center, Container, Text, VStack } from '@chakra-ui/react'
import * as React from 'react'

import { H1 } from '@/components/atoms/Heading'
import { Error } from '@/components/atoms/Illustrations/Error'
import { Button } from '@/components/ui/button'
import { Link } from '@/routing'

/**
 * Nos Communs (17 décembre 2026), audit d'affichage : la page d'erreur était sur fond bleu nuit
 * avec un titre noir illisible, un sous-titre en anglais et aucun moyen de revenir. Elle reprend
 * le fond du site, un texte en français et un bouton « Revenir à l'accueil ».
 */
export const ErrorPage = ({
  title = 'Oups !',
  subtitle = "Cette page n'existe pas ou n'est plus disponible.",
}: {
  title?: string
  subtitle?: string
}) => {
  return (
    <Box minH="100vh" bg="bg.canvas" px={4}>
      <Center>
        <VStack gap={5} mt={{ base: 16, md: 24 }} mb={10} textAlign="center">
          <H1 color="fg">{title}</H1>
          {subtitle && (
            <Container>
              <Text color="fg.muted" fontSize="lg">
                {subtitle}
              </Text>
            </Container>
          )}
          <Button colorPalette="brand" size="lg" asChild>
            <Link to="/">Revenir à l&apos;accueil</Link>
          </Button>
          <Box maxW="200px" opacity={0.8}>
            <Error />
          </Box>
        </VStack>
      </Center>
    </Box>
  )
}
