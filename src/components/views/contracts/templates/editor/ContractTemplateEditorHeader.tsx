import { Badge, Box, Flex, HStack, Input, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuArrowLeft, LuCheck, LuEye } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { Link } from '@/routing'

import type { ContractTemplateEditorScope } from './ContractTemplateEditorView'

type Props = {
  scope: ContractTemplateEditorScope
  backTo: { label: string; to: string }
  name: string
  onNameChange: (name: string) => void
  isPublished: boolean
  /** Saved edits not yet in the published revision. */
  hasUnpublishedChanges: boolean
  /** Required variables the draft does not print yet: publishing waits for them. */
  missingRequiredCount: number
  revision: number
  dirty: boolean
  saving: boolean
  publishing: boolean
  previewPending: boolean
  onSave: () => void
  onPublish: () => void
  onPreviewPdf: () => void
}

/** The editor's top bar: back link, editable name, status pill, and the three actions of the design. */
export const ContractTemplateEditorHeader = ({
  backTo,
  name,
  onNameChange,
  isPublished,
  hasUnpublishedChanges,
  missingRequiredCount,
  revision,
  dirty,
  saving,
  publishing,
  previewPending,
  onSave,
  onPublish,
  onPreviewPdf,
}: Props) => {
  const { t } = useTranslation()

  return (
    <Flex
      gap={4}
      align="center"
      flexWrap="wrap"
      py={3}
      px={{ base: 4, md: 6 }}
      borderBottomWidth="1px"
      bg="bg.panel"
      position="sticky"
      top={0}
      zIndex={2}
    >
      <Button asChild variant="outline" size="sm" borderRadius="full">
        <Link to={backTo.to}>
          <LuArrowLeft />
          {backTo.label}
        </Link>
      </Button>
      <HStack gap={3} flex="1 1 320px" minW={0} flexWrap="wrap">
        <Box flex="1 1 240px" minW={0}>
          <Input
            aria-label={t('contracts.templates.editor.nameLabel')}
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            fontWeight="bold"
            fontSize="lg"
            variant="flushed"
          />
        </Box>
        {isPublished ? (
          <Badge colorPalette="green" variant="subtle" borderRadius="full">
            {t('contracts.templates.status.publishedVersion', {
              version: revision,
            })}
          </Badge>
        ) : (
          <Badge colorPalette="yellow" variant="subtle" borderRadius="full">
            {t('contracts.templates.status.draft')}
          </Badge>
        )}
        <Text fontSize="sm" color="fg.muted">
          {dirty
            ? t('contracts.templates.editor.unsaved')
            : t('contracts.templates.editor.allSaved')}
        </Text>
      </HStack>
      <HStack gap={2} flexWrap="wrap">
        <Button
          variant="outline"
          size="sm"
          borderRadius="full"
          onClick={onPreviewPdf}
          loading={previewPending}
        >
          <LuEye />
          {t('contracts.templates.actions.previewPdf')}
        </Button>
        <Button
          variant="outline"
          colorPalette="brand"
          size="sm"
          borderRadius="full"
          onClick={onSave}
          disabled={!dirty}
          loading={saving}
        >
          {t('contracts.templates.editor.saveDraft')}
        </Button>
        <Button
          colorPalette="brand"
          size="sm"
          borderRadius="full"
          onClick={onPublish}
          loading={publishing}
          // Republishing an unchanged template would only bump the version and regenerate contracts.
          disabled={
            missingRequiredCount > 0 ||
            (isPublished && !dirty && !hasUnpublishedChanges)
          }
          title={
            missingRequiredCount > 0
              ? t('contracts.templates.editor.required.publishBlocked', {
                  count: missingRequiredCount,
                })
              : undefined
          }
        >
          <LuCheck />
          {t('contracts.templates.editor.publish', { version: revision + 1 })}
        </Button>
      </HStack>
    </Flex>
  )
}
