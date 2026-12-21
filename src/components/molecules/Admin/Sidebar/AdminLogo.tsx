import { Box, HStack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { Logo } from '@/components/atoms/Logo/Logo'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

// Nos Communs : l'en-tête de l'administration affichait le logo Communo dessiné
// directement ici (SVG). On reprend le logo du site, que l'habillage `marque/`
// remplace déjà par celui de Nos Communs à la construction de l'image.
export const AdminLogo = () => {
  const { t } = useTranslation()
  return (
    <Link to={AdminRoutes.Home} style={{ textDecoration: 'none' }}>
      <HStack gap="3" alignItems="center">
        <Box height="10" display="flex" alignItems="center">
          <Logo width="120px" />
        </Box>
        <Box>
          <Text fontSize="xs" color="fg.muted">
            {t('admin:adminLabel')}
          </Text>
        </Box>
      </HStack>
    </Link>
  )
}
