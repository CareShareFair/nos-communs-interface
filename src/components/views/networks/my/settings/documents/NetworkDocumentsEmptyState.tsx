import { Card, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlus } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

/** "Aucun modèle pour ce réseau" — the first template starts from the Communo standard. */
export const NetworkDocumentsEmptyState = ({
  onCreate,
  pending,
}: {
  onCreate: () => void
  pending: boolean
}) => {
  const { t } = useTranslation()

  return (
    <Card.Root borderRadius="xl">
      <Card.Body>
        <Stack gap={4} align="center" textAlign="center" px={6} py={10}>
          <Text fontSize="lg" fontWeight="bold">
            {t('networks.edit.documents.empty.title')}
          </Text>
          <Text color="fg.muted" maxW="2xl">
            {t('networks.edit.documents.empty.description')}
          </Text>
          <Button
            colorPalette="brand"
            borderRadius="full"
            onClick={onCreate}
            loading={pending}
          >
            <LuPlus />
            {t('networks.edit.documents.empty.cta')}
          </Button>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
