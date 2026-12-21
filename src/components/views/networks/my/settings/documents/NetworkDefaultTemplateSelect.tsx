import { createListCollection, Flex, Stack, Text } from '@chakra-ui/react'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import {
  SelectContent,
  SelectItem,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
} from '@/components/ui/select'

import type { ContractTemplateRow } from './useNetworkContractTemplates'

const STANDARD = '__standard__'

type Props = {
  templates: ContractTemplateRow[]
  defaultTemplate: ContractTemplateRow | null
  onChange: (template: ContractTemplateRow | null) => void
}

/**
 * "Modèle proposé par défaut aux communautés": one of the published templates, or the
 * Communo standard (no default flagged). Drafts are not offered: communities cannot follow
 * what is not published.
 */
export const NetworkDefaultTemplateSelect = ({
  templates,
  defaultTemplate,
  onChange,
}: Props) => {
  const { t } = useTranslation()
  const published = useMemo(
    () => templates.filter((template) => template.isPublished),
    [templates]
  )
  const collection = useMemo(
    () =>
      createListCollection({
        items: [
          {
            label: t('networks.edit.documents.default.standard'),
            value: STANDARD,
          },
          ...published.map((template) => ({
            label: template.name,
            value: template.id,
          })),
        ],
      }),
    [published, t]
  )

  return (
    <Flex
      gap={4}
      align={{ base: 'stretch', md: 'center' }}
      direction={{ base: 'column', md: 'row' }}
      p={4}
      borderWidth="1px"
      borderRadius="xl"
      bg="bg.subtle"
    >
      <Stack gap={0.5} flex="1" minW={0}>
        <Text fontWeight="bold" asChild>
          <label htmlFor="network-default-template">
            {t('networks.edit.documents.default.label')}
          </label>
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {t('networks.edit.documents.default.help')}
        </Text>
      </Stack>
      <SelectRoot
        collection={collection}
        value={[defaultTemplate?.id ?? STANDARD]}
        onValueChange={(event) => {
          const value = event.value[0]
          onChange(
            value && value !== STANDARD
              ? (published.find((template) => template.id === value) ?? null)
              : null
          )
        }}
        width={{ base: 'full', md: '360px' }}
        size="md"
      >
        <SelectTrigger id="network-default-template">
          <SelectValueText
            placeholder={t('networks.edit.documents.default.placeholder')}
          />
        </SelectTrigger>
        <SelectContent portalled>
          {collection.items.map((item) => (
            <SelectItem item={item} key={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </SelectRoot>
    </Flex>
  )
}
