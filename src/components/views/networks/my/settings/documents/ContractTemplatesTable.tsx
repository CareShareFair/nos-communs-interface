import { Card, HStack, IconButton, Stack, Table, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCopy, LuEllipsis, LuFileOutput } from 'react-icons/lu'

import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'

import { ContractTemplateRow, TemplateThumbnail } from './ContractTemplateRow'
import { StandardTemplateChip } from './ContractTemplateStatusChips'
import type { ContractTemplateRow as Row } from './useNetworkContractTemplates'

type Props = {
  slug: string
  templates: Row[]
  onDuplicate: (template: Row) => void
  onDuplicateStandard: () => void
  onPreviewStandard: () => void
  onSetDefault: (template: Row) => void
  onUnpublish: (template: Row) => void
  onPreviewPdf: (template: Row) => void
  onDelete: (template: Row) => void
}

/**
 * The templates table of the design: one row per network template, then the Communo
 * standard as a last, non-editable row that can only be previewed or duplicated.
 */
export const ContractTemplatesTable = ({
  slug,
  templates,
  onDuplicate,
  onDuplicateStandard,
  onPreviewStandard,
  onSetDefault,
  onUnpublish,
  onPreviewPdf,
  onDelete,
}: Props) => {
  const { t } = useTranslation()

  const columnHeader = (label: string) => (
    <Table.ColumnHeader
      py={3}
      px={4}
      fontSize="xs"
      fontWeight="bold"
      textTransform="uppercase"
      letterSpacing="wider"
      color="fg.muted"
      bg="bg.subtle"
    >
      {label}
    </Table.ColumnHeader>
  )

  return (
    <Card.Root borderRadius="xl" overflow="hidden">
      <Card.Body p={0} overflowX="auto">
        <Table.Root size="md">
          <Table.Header>
            <Table.Row>
              {columnHeader(t('networks.edit.documents.table.template'))}
              {columnHeader(t('networks.edit.documents.table.term'))}
              {columnHeader(t('networks.edit.documents.table.content'))}
              {columnHeader(t('networks.edit.documents.table.usedBy'))}
              <Table.ColumnHeader bg="bg.subtle" />
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {templates.map((template) => (
              <ContractTemplateRow
                key={template.id}
                slug={slug}
                template={template}
                onDuplicate={onDuplicate}
                onSetDefault={onSetDefault}
                onUnpublish={onUnpublish}
                onPreviewPdf={onPreviewPdf}
                onDelete={onDelete}
              />
            ))}
            <Table.Row>
              <Table.Cell py={4} px={4}>
                <HStack gap={3} align="center">
                  <TemplateThumbnail muted />
                  <Stack gap={1}>
                    <HStack gap={2} flexWrap="wrap">
                      <Text fontWeight="bold">
                        {t('contracts.templates.standard.name')}
                      </Text>
                      <StandardTemplateChip />
                    </HStack>
                    <Text fontSize="sm" color="fg.muted">
                      {t('contracts.templates.standard.meta')}
                    </Text>
                  </Stack>
                </HStack>
              </Table.Cell>
              <Table.Cell py={4} px={4}>
                {t('contracts.terms.contract')}
              </Table.Cell>
              <Table.Cell py={4} px={4}>
                {t('networks.edit.documents.table.articles', { count: 8 })}
              </Table.Cell>
              <Table.Cell py={4} px={4} color="fg.muted">
                —
              </Table.Cell>
              <Table.Cell py={4} px={4}>
                <HStack gap={2} justify="flex-end">
                  <MenuRoot positioning={{ placement: 'bottom-end' }}>
                    <MenuTrigger asChild>
                      <IconButton
                        aria-label={t('contracts.templates.actions.more')}
                        variant="ghost"
                        size="sm"
                        borderRadius="full"
                      >
                        <LuEllipsis />
                      </IconButton>
                    </MenuTrigger>
                    <MenuContent>
                      <MenuItem value="preview" onClick={onPreviewStandard}>
                        <LuFileOutput />{' '}
                        {t('contracts.templates.actions.previewPdf')}
                      </MenuItem>
                      <MenuItem value="duplicate" onClick={onDuplicateStandard}>
                        <LuCopy /> {t('contracts.templates.actions.duplicate')}
                      </MenuItem>
                    </MenuContent>
                  </MenuRoot>
                </HStack>
              </Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table.Root>
      </Card.Body>
    </Card.Root>
  )
}
