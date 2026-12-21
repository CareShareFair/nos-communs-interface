import { Box, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuUsers } from 'react-icons/lu'

export interface SharingPanelHeaderProps {
  enabled: number
  /** null while the server counters are still loading. */
  total: number | null
}

export const SharingPanelHeader: React.FC<SharingPanelHeaderProps> = ({
  enabled,
  total,
}) => {
  const { t } = useTranslation()

  return (
    <Box display="flex" gap={3}>
      <Box color="brand.fg" mt={1}>
        <LuUsers size={20} />
      </Box>
      <Box>
        <Text fontWeight="semibold" fontSize="lg">
          {t('pooling.form.conditions.communitySharing.title')}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {t('pooling.form.conditions.communitySharing.description')}
        </Text>
        <Text fontSize="xs" color="fg.muted" mt={1}>
          {total === null
            ? t('pooling.form.conditions.sharing.summaryLoading')
            : // Two separately pluralized clauses: "enabled" and "candidates"
              // count different things and can each be 1.
              [
                t('pooling.form.conditions.sharing.summaryEnabled', {
                  count: enabled,
                }),
                t('pooling.form.conditions.sharing.summaryCandidates', {
                  count: total,
                }),
              ].join(' ')}
        </Text>
        {/* Nos Communs (audit d'affichage) : sans communauté activée, l'objet publié n'est
            prêté à personne. On le dit clairement au lieu de le laisser deviner. */}
        {total !== null && total > 0 && enabled === 0 && (
          <Text
            fontSize="sm"
            fontWeight="semibold"
            color="orange.700"
            bg="orange.50"
            _dark={{ color: 'orange.200', bg: 'orange.950' }}
            borderRadius="md"
            px={3}
            py={2}
            mt={2}
            role="status"
          >
            {t('pooling.form.conditions.sharing.noneEnabledWarning')}
          </Text>
        )}
      </Box>
    </Box>
  )
}
