import { Box, Flex, HStack, Stack, Table, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

import { ContractTemplateRowMenu } from './ContractTemplateRowMenu'
import { ContractTemplateStatusChips } from './ContractTemplateStatusChips'
import type { ContractTemplateRow as Row } from './useNetworkContractTemplates'

/** A tiny white "sheet" with a brand-colored title bar — the thumbnail of every template row. */
export const TemplateThumbnail = ({ muted = false }: { muted?: boolean }) => (
  <Flex
    w={10}
    h="52px"
    flex="none"
    bg="white"
    borderRadius="sm"
    borderWidth="1px"
    borderColor="gray.200"
    p={1.5}
    direction="column"
    gap={0.5}
    aria-hidden
  >
    <Box
      h="3px"
      w="60%"
      bg={muted ? 'gray.400' : 'brand.400'}
      borderRadius="full"
    />
    <Box h="2px" bg="gray.300" />
    <Box h="2px" bg="gray.300" />
    <Box h="2px" w="70%" bg="gray.300" />
  </Flex>
)

type Props = {
  slug: string
  template: Row
  onDuplicate: (template: Row) => void
  onSetDefault: (template: Row) => void
  onUnpublish: (template: Row) => void
  onPreviewPdf: (template: Row) => void
  onDelete: (template: Row) => void
}

export const ContractTemplateRow = ({
  slug,
  template,
  onDuplicate,
  onSetDefault,
  onUnpublish,
  onPreviewPdf,
  onDelete,
}: Props) => {
  const { t, i18n } = useTranslation()
  const editPath = generatePath(NetworksRoutes.SettingsDocumentTemplate, {
    slug,
    templateId: extractIdFromIri(template.id),
  })
  const updated = template.updatedAt
    ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(
        new Date(template.updatedAt)
      )
    : null
  const logos = [
    template.showNetworkLogo
      ? t('networks.edit.documents.table.logos.network')
      : null,
    template.showCommunityLogo
      ? t('networks.edit.documents.table.logos.community')
      : null,
  ].filter(Boolean)

  return (
    <Table.Row _hover={{ bg: 'bg.muted' }}>
      <Table.Cell py={4} px={4}>
        <HStack gap={3} align="center">
          <TemplateThumbnail />
          <Stack gap={1} minW={0}>
            <HStack gap={2} flexWrap="wrap">
              <Text fontWeight="bold">{template.name}</Text>
              <ContractTemplateStatusChips template={template} />
            </HStack>
            <Text fontSize="sm" color="fg.muted">
              {template.isPublished
                ? t('networks.edit.documents.meta.published', {
                    version: template.revision,
                    date: updated ?? '',
                  })
                : t('networks.edit.documents.meta.draft', {
                    date: updated ?? '',
                  })}
            </Text>
          </Stack>
        </HStack>
      </Table.Cell>
      <Table.Cell py={4} px={4}>
        {template.term}
      </Table.Cell>
      <Table.Cell py={4} px={4}>
        {t('networks.edit.documents.table.articles', {
          count: template.articleCount,
        })}
        {logos.length > 0 && ` · ${logos.join(' + ')}`}
      </Table.Cell>
      <Table.Cell py={4} px={4}>
        {t('networks.edit.documents.table.usedByCount', {
          count: template.usedByCirclesCount,
        })}
      </Table.Cell>
      <Table.Cell py={4} px={4}>
        <HStack gap={2} justify="flex-end">
          <Button asChild size="sm" variant="outline" borderRadius="full">
            <Link to={editPath}>{t('contracts.templates.actions.edit')}</Link>
          </Button>
          <ContractTemplateRowMenu
            template={template}
            onDuplicate={() => onDuplicate(template)}
            onSetDefault={() => onSetDefault(template)}
            onUnpublish={() => onUnpublish(template)}
            onPreviewPdf={() => onPreviewPdf(template)}
            onDelete={() => onDelete(template)}
          />
        </HStack>
      </Table.Cell>
    </Table.Row>
  )
}
