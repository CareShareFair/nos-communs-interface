import { Flex, Link as ChakraLink } from '@chakra-ui/react'

import { Link, useLocation } from '@/routing'

/**
 * Nos Communs (audit d'affichage, 17 décembre 2026) : une fois connecté, aucune page ne
 * menait aux conditions d'utilisation, à la confidentialité ni au contact. Un pied de page
 * discret les rend accessibles partout. Les pages légales sont servies par des routes
 * (redirection vers le site d'information), d'où des liens simples pour elles.
 * « Code source » : la licence GPLv3 demande de donner accès au code de l'interface modifiée.
 */
const CODE_SOURCE = 'https://github.com/CareShareFair/nos-communs-interface'

// Les recherches remplissent exactement l'écran (liste et carte) : pas de pied de page dessous.
const SANS_PIED_DE_PAGE = ['/pooling', '/search']

export const PiedDePage = () => {
  const { pathname } = useLocation()
  if (SANS_PIED_DE_PAGE.some((debut) => pathname.startsWith(debut))) return null
  return (
    <Flex
      as="footer"
      justify="center"
      wrap="wrap"
      gap={{ base: 3, md: 6 }}
      px={4}
      py={6}
      mt={6}
      borderTopWidth="1px"
      borderColor="border.muted"
      fontSize="sm"
      color="fg.muted"
    >
      <Link to="/aide">Aide</Link>
      <ChakraLink href="/terms" color="fg.muted">
        Conditions d&apos;utilisation
      </ChakraLink>
      <ChakraLink href="/privacy" color="fg.muted">
        Confidentialité
      </ChakraLink>
      <ChakraLink href="mailto:contact@commun.win" color="fg.muted">
        Contact
      </ChakraLink>
      <ChakraLink
        href={CODE_SOURCE}
        color="fg.muted"
        target="_blank"
        rel="noopener noreferrer"
      >
        Code source
      </ChakraLink>
    </Flex>
  )
}
