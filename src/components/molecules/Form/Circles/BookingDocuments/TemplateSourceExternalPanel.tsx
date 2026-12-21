import { HStack, List, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuInfo } from 'react-icons/lu'

const KEY = 'communities.settings.bookingDocuments.template.external'

/**
 * Explains the external file source: Communo generates nothing, the community uploads its own
 * document at each confirmation. Nobody signing for the community means a report: the file is
 * then only shared, so the signature steps are left out.
 */
export const TemplateSourceExternalPanel = ({
  reportMode,
}: {
  reportMode: boolean
}) => {
  const { t } = useTranslation()
  const steps = reportMode
    ? ['upload']
    : ['upload', 'signatory', 'zones', 'send']

  return (
    <HStack
      gap={3}
      align="flex-start"
      p={4}
      borderWidth="1px"
      borderRadius="xl"
      bg="bg.subtle"
    >
      <LuInfo aria-hidden style={{ flexShrink: 0, marginTop: '3px' }} />
      <Stack gap={2} fontSize="sm" minW={0}>
        <Text fontWeight="semibold">{t(`${KEY}.title`)}</Text>
        <List.Root as="ol" ps={5} gap={1} color="fg.muted">
          {steps.map((step) => (
            <List.Item key={step}>{t(`${KEY}.steps.${step}`)}</List.Item>
          ))}
        </List.Root>
        {reportMode && <Text color="fg.muted">{t(`${KEY}.report`)}</Text>}
      </Stack>
    </HStack>
  )
}
