// Nos Communs (lot A, 14 déc. 2026) : libellé d'un champ facultatif, avec la
// mention « (facultatif) » à droite, plus claire pour tous que la seule absence
// d'étoile rouge (choix du propriétaire du site).
import { Flex, Text } from '@chakra-ui/react'
import { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

export const OptionalLabel = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation()
  return (
    <Flex gap="1" alignItems="center" wrap="wrap">
      {children}
      <Text as="span" color="fg.muted" fontWeight="normal">
        ({t('nosCommuns.inscription.facultatif')})
      </Text>
    </Flex>
  )
}
