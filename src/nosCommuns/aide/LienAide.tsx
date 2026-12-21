import { Link as ChakraLink, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Link } from '@/routing'

import { PAGE_AIDE } from './parcoursAide'

/**
 * Nos Communs (étude parcours, lot D) : « Besoin d'aide pour commencer ? Par où commencer »,
 * sous la connexion et sous la première question de l'inscription.
 */
export function LienAide() {
  const { t } = useTranslation()
  return (
    <Text textStyle="sm" color="fg.muted" textAlign="center">
      {t('nosCommuns.aide.lienAide')}{' '}
      <ChakraLink variant="underline" fontWeight="semibold" asChild>
        <Link to={PAGE_AIDE}>{t('nosCommuns.aide.lienAideAction')}</Link>
      </ChakraLink>
    </Text>
  )
}
