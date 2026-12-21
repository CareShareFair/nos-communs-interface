import {
  createListCollection,
  Input,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { CheckboxCard } from '@/components/ui/checkbox-card'
import { Field } from '@/components/ui/field'
import {
  SelectContent,
  SelectItem,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
} from '@/components/ui/select'
import { PanelLabel } from '@/components/views/networks/my/settings/webhooks/NetworkWebhookUi'
import type { TemplateDraft } from '@/domain/contracts/templates/contractTemplateDraft'

const TERM_PRESETS = [
  'Convention',
  'Contrat',
  'Procès-verbal',
  'Accord de prêt',
] as const
const OTHER = '__other__'

type Props = {
  draft: TemplateDraft
  onPatch: (patch: Partial<Omit<TemplateDraft, 'articles'>>) => void
}

/** "Document": the term the document calls itself, its title, subtitle and header marks. */
export const DocumentSettingsAside = ({ draft, onPatch }: Props) => {
  const { t } = useTranslation()
  const isPreset = (TERM_PRESETS as readonly string[]).includes(draft.term)
  const collection = useMemo(
    () =>
      createListCollection({
        items: [
          ...TERM_PRESETS.map((term) => ({ label: term, value: term })),
          { label: t('contracts.terms.other'), value: OTHER },
        ],
      }),
    [t]
  )

  return (
    <Stack gap={5}>
      <PanelLabel>{t('contracts.templates.editor.document.title')}</PanelLabel>

      <Field
        label={t('contracts.templates.editor.document.term.label')}
        helperText={t('contracts.templates.editor.document.term.help')}
      >
        <SelectRoot
          collection={collection}
          value={[isPreset ? draft.term : OTHER]}
          onValueChange={(event) => {
            const value = event.value[0]
            if (value && value !== OTHER) onPatch({ term: value })
            else if (isPreset) onPatch({ term: '' })
          }}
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
        {!isPreset && (
          <Input
            mt={2}
            value={draft.term}
            placeholder={t(
              'contracts.templates.editor.document.term.customPlaceholder'
            )}
            onChange={(event) => onPatch({ term: event.target.value })}
          />
        )}
      </Field>

      <Field label={t('contracts.templates.editor.document.titleLabel')}>
        <Input
          value={draft.title}
          onChange={(event) => onPatch({ title: event.target.value })}
        />
      </Field>

      <Field label={t('contracts.templates.editor.document.subtitleLabel')}>
        <Input
          value={draft.subtitle ?? ''}
          onChange={(event) =>
            onPatch({
              subtitle: event.target.value === '' ? null : event.target.value,
            })
          }
        />
      </Field>

      <Stack gap={2}>
        <Text fontWeight="bold" fontSize="sm">
          {t('contracts.templates.editor.document.logos.label')}
        </Text>
        <SimpleGrid columns={2} gap={2}>
          <CheckboxCard
            label={t('contracts.templates.editor.document.logos.network')}
            checked={draft.showNetworkLogo}
            onCheckedChange={(event) =>
              onPatch({ showNetworkLogo: !!event.checked })
            }
            size="sm"
          />
          <CheckboxCard
            label={t('contracts.templates.editor.document.logos.community')}
            checked={draft.showCommunityLogo}
            onCheckedChange={(event) =>
              onPatch({ showCommunityLogo: !!event.checked })
            }
            size="sm"
          />
        </SimpleGrid>
        <Text fontSize="xs" color="fg.muted">
          {t('contracts.templates.editor.document.logos.help')}
        </Text>
      </Stack>
    </Stack>
  )
}
