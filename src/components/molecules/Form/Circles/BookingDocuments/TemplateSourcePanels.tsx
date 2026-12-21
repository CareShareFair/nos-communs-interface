import { createListCollection, HStack, Stack, Text } from '@chakra-ui/react'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuInfo, LuPlus } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import {
  SelectContent,
  SelectItem,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
} from '@/components/ui/select'
import type { ContractTemplate__SummaryFragment } from '@/graphql/api/generated'

import { TemplateSummaryCard } from './TemplateSummaryCard'

const DEFAULT = '__default__'

type NetworkOption = { id: string; name: string }

export const TemplateSourceNetworkPanel = ({
  networks,
  networkIri,
  onNetworkChange,
  templates,
  templateIri,
  onTemplateChange,
  onPreview,
}: {
  networks: NetworkOption[]
  networkIri: string | null
  onNetworkChange: (iri: string | null) => void
  templates: ContractTemplate__SummaryFragment[]
  templateIri: string | null
  onTemplateChange: (iri: string | null) => void
  onPreview: (template: ContractTemplate__SummaryFragment) => void
}) => {
  const { t } = useTranslation()
  const defaultTemplate =
    templates.find((template) => template.isDefault) ?? null
  const chosen =
    templates.find((template) => template.id === templateIri) ?? defaultTemplate
  const networkCollection = useMemo(
    () =>
      createListCollection({
        items: networks.map((n) => ({ value: n.id, label: n.name })),
      }),
    [networks]
  )
  const templateCollection = useMemo(
    () =>
      createListCollection({
        items: [
          ...(defaultTemplate
            ? [
                {
                  value: DEFAULT,
                  label: t(
                    'communities.settings.bookingDocuments.template.network.defaultOption',
                    { name: defaultTemplate.name }
                  ),
                },
              ]
            : []),
          ...templates
            .filter((template) => !template.isDefault)
            .map((template) => ({ value: template.id, label: template.name })),
        ],
      }),
    [defaultTemplate, t, templates]
  )

  return (
    <HStack
      gap={5}
      align="stretch"
      flexWrap="wrap"
      p={5}
      borderWidth="1px"
      borderRadius="xl"
      bg="bg.subtle"
    >
      <Stack gap={3} flex="1 1 280px" minW={0}>
        {networks.length > 1 && (
          <Field
            label={t(
              'communities.settings.bookingDocuments.template.network.networkLabel'
            )}
            helperText={t(
              'communities.settings.bookingDocuments.template.network.networkHelp',
              { count: networks.length }
            )}
          >
            <SelectRoot
              collection={networkCollection}
              value={networkIri ? [networkIri] : []}
              onValueChange={(event) => {
                onNetworkChange(event.value[0] ?? null)
                onTemplateChange(null)
              }}
            >
              <SelectTrigger>
                <SelectValueText />
              </SelectTrigger>
              <SelectContent portalled>
                {networkCollection.items.map((item) => (
                  <SelectItem item={item} key={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </SelectRoot>
          </Field>
        )}
        <Field
          label={t(
            'communities.settings.bookingDocuments.template.network.templateLabel'
          )}
        >
          {templates.length === 0 ? (
            <Text fontSize="sm" color="fg.muted">
              {t('communities.settings.bookingDocuments.template.network.none')}
            </Text>
          ) : (
            <SelectRoot
              collection={templateCollection}
              value={[
                templateIri &&
                templates.some(
                  (template) =>
                    template.id === templateIri && !template.isDefault
                )
                  ? templateIri
                  : DEFAULT,
              ]}
              onValueChange={(event) => {
                const value = event.value[0]
                onTemplateChange(value && value !== DEFAULT ? value : null)
              }}
            >
              <SelectTrigger>
                <SelectValueText
                  placeholder={t(
                    'communities.settings.bookingDocuments.template.network.templatePlaceholder'
                  )}
                />
              </SelectTrigger>
              <SelectContent portalled>
                {templateCollection.items.map((item) => (
                  <SelectItem item={item} key={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </SelectRoot>
          )}
        </Field>
      </Stack>
      {chosen && (
        <TemplateSummaryCard
          template={chosen}
          onPreview={() => onPreview(chosen)}
        />
      )}
    </HStack>
  )
}

export const TemplateSourceStandardPanel = ({
  onPreview,
}: {
  onPreview: () => void
}) => {
  const { t } = useTranslation()

  return (
    <HStack
      gap={3}
      align="center"
      p={4}
      borderWidth="1px"
      borderRadius="xl"
      bg="bg.subtle"
      flexWrap="wrap"
    >
      <LuInfo aria-hidden />
      <Text fontSize="sm" color="fg.muted" flex="1 1 320px">
        {t('communities.settings.bookingDocuments.template.standard.info')}
      </Text>
      <Button
        variant="plain"
        size="sm"
        colorPalette="brand"
        onClick={onPreview}
      >
        {t('communities.settings.bookingDocuments.template.previewLink')}
      </Button>
    </HStack>
  )
}

export const TemplateSourceCustomPanel = ({
  templates,
  templateIri,
  onTemplateChange,
  onCreateFromNetwork,
  onCreateFromStandard,
  canCreateFromNetwork,
  creating,
  onEdit,
  onPreview,
}: {
  templates: ContractTemplate__SummaryFragment[]
  templateIri: string | null
  onTemplateChange: (iri: string | null) => void
  onCreateFromNetwork: () => void
  onCreateFromStandard: () => void
  canCreateFromNetwork: boolean
  creating: boolean
  onEdit: (template: ContractTemplate__SummaryFragment) => void
  onPreview: (template: ContractTemplate__SummaryFragment) => void
}) => {
  const { t } = useTranslation()
  const chosen =
    templates.find((template) => template.id === templateIri) ??
    templates[0] ??
    null

  if (templates.length === 0) {
    return (
      <HStack
        gap={5}
        align="center"
        flexWrap="wrap"
        p={5}
        borderWidth="1px"
        borderRadius="xl"
        bg="bg.subtle"
      >
        <Stack gap={1} flex="1 1 320px" minW={0}>
          <Text fontWeight="bold">
            {t(
              'communities.settings.bookingDocuments.template.custom.empty.title'
            )}
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {t(
              'communities.settings.bookingDocuments.template.custom.empty.description'
            )}
          </Text>
        </Stack>
        <HStack gap={2} flexWrap="wrap">
          {canCreateFromNetwork && (
            <Button
              colorPalette="brand"
              borderRadius="full"
              onClick={onCreateFromNetwork}
              loading={creating}
            >
              <LuPlus />
              {t(
                'communities.settings.bookingDocuments.template.custom.empty.fromNetwork'
              )}
            </Button>
          )}
          <Button
            variant="outline"
            borderRadius="full"
            onClick={onCreateFromStandard}
            loading={creating}
          >
            {t(
              'communities.settings.bookingDocuments.template.custom.empty.fromStandard'
            )}
          </Button>
        </HStack>
      </HStack>
    )
  }

  const collection = createListCollection({
    items: templates.map((template) => ({
      value: template.id,
      label: template.isPublished
        ? template.name
        : `${template.name} · ${t('communities.settings.bookingDocuments.template.draftOption')}`,
    })),
  })

  return (
    <HStack
      gap={5}
      align="stretch"
      flexWrap="wrap"
      p={5}
      borderWidth="1px"
      borderRadius="xl"
      bg="bg.subtle"
    >
      <Stack gap={3} flex="1 1 280px" minW={0}>
        <Field
          label={t(
            'communities.settings.bookingDocuments.template.custom.templateLabel'
          )}
        >
          <SelectRoot
            collection={collection}
            value={chosen ? [chosen.id] : []}
            onValueChange={(event) => onTemplateChange(event.value[0] ?? null)}
          >
            <SelectTrigger>
              <SelectValueText />
            </SelectTrigger>
            <SelectContent portalled>
              {collection.items.map((item) => (
                <SelectItem item={item} key={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </SelectRoot>
        </Field>
        <Button
          variant="outline"
          size="sm"
          borderRadius="full"
          alignSelf="flex-start"
          onClick={onCreateFromStandard}
          loading={creating}
        >
          <LuPlus />
          {t('communities.settings.bookingDocuments.template.custom.another')}
        </Button>
      </Stack>
      {chosen && (
        <TemplateSummaryCard
          template={chosen}
          onPreview={() => onPreview(chosen)}
          action={
            <Button
              variant="plain"
              size="sm"
              colorPalette="brand"
              px={0}
              onClick={() => onEdit(chosen)}
            >
              {t('contracts.templates.actions.edit')}
            </Button>
          }
        />
      )}
    </HStack>
  )
}
