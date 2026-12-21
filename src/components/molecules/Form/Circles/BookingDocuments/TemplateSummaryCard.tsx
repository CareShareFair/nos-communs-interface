import { HStack, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuTriangleAlert } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { TemplateThumbnail } from '@/components/views/networks/my/settings/documents/ContractTemplateRow'
import type { ContractTemplate__SummaryFragment } from '@/graphql/api/generated'

type Props = {
  template: ContractTemplate__SummaryFragment
  onPreview: () => void
  action?: React.ReactNode
}

/** A template at a glance: thumbnail, name, term, articles, version — with a preview link. */
export const TemplateSummaryCard = ({ template, onPreview, action }: Props) => {
  const { t, i18n } = useTranslation()
  const published = template.publishedAt
    ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(
        new Date(template.publishedAt)
      )
    : null

  return (
    <HStack
      gap={4}
      align="center"
      p={4}
      borderWidth="1px"
      borderRadius="xl"
      bg="bg.panel"
      flex="1 1 280px"
    >
      <TemplateThumbnail />
      <Stack gap={1} minW={0} flex="1">
        <Text fontWeight="bold">{template.name}</Text>
        <Text fontSize="sm" color="fg.muted">
          {template.isPublished
            ? t('communities.settings.bookingDocuments.template.summary', {
                term: template.term,
                count: template.articleCount,
                version: template.revision,
                date: published ?? '—',
              })
            : t('communities.settings.bookingDocuments.template.summaryDraft', {
                term: template.term,
                count: template.articleCount,
              })}
        </Text>
        {/* The resolver ignores unpublished templates: say so rather than let it look in use. */}
        {!template.isPublished && (
          <HStack gap={2} align="flex-start" color="orange.fg" fontSize="sm">
            <LuTriangleAlert
              aria-hidden
              style={{ marginTop: 3, flex: 'none' }}
            />
            <Text>
              {t('communities.settings.bookingDocuments.template.notPublished')}
            </Text>
          </HStack>
        )}
        <HStack gap={3} mt={1}>
          <Button
            variant="plain"
            size="sm"
            colorPalette="brand"
            onClick={onPreview}
            px={0}
          >
            {t('communities.settings.bookingDocuments.template.previewLink')}
          </Button>
          {action}
        </HStack>
      </Stack>
    </HStack>
  )
}
