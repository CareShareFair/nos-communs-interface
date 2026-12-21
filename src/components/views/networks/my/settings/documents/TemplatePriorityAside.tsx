import { Card, List, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { PanelLabel } from '@/components/views/networks/my/settings/webhooks/NetworkWebhookUi'

/**
 * The right-hand aside of the design: where communities choose, and the order in which the
 * resolver picks a template (own > network > standard).
 */
export const TemplatePriorityAside = () => {
  const { t } = useTranslation()

  return (
    <Card.Root
      borderRadius="xl"
      w={{ base: 'full', xl: '300px', '2xl': '340px' }}
      flex="none"
    >
      <Card.Body gap={5}>
        <Stack gap={1}>
          <PanelLabel>{t('contracts.templates.usage.title')}</PanelLabel>
          <Text fontSize="sm" color="fg.muted">
            {t('contracts.templates.usage.intro')}
          </Text>
        </Stack>
        <Stack gap={2} borderTopWidth="1px" pt={4}>
          <PanelLabel>{t('contracts.templates.priority.title')}</PanelLabel>
          <Text fontSize="sm" color="fg.muted">
            {t('contracts.templates.priority.intro')}
          </Text>
          <List.Root as="ol" gap={1} pl={5} fontSize="sm">
            <List.Item>{t('contracts.templates.priority.custom')}</List.Item>
            <List.Item>{t('contracts.templates.priority.network')}</List.Item>
            <List.Item>{t('contracts.templates.priority.standard')}</List.Item>
          </List.Root>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
