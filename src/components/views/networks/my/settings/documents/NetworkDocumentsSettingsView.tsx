import { Box, Flex, Stack } from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuFileText, LuPlus } from 'react-icons/lu'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { Button } from '@/components/ui/button'
import { SettingsCard } from '@/components/ui/settings-card'
import { Skeleton } from '@/components/ui/skeleton'
import { useContractTemplatePdfPreview } from '@/domain/contracts/templates/useContractTemplatePdfPreview'
import { useContractTemplatesFeature } from '@/hooks/featureFlags'
import { ExigencesDocuments } from '@/nosCommuns/documents/ExigencesDocuments'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate, useParams } from '@/routing'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

import { ContractTemplatesTable } from './ContractTemplatesTable'
import { CreateTemplateDialog } from './CreateTemplateDialog'
import { NetworkDefaultTemplateSelect } from './NetworkDefaultTemplateSelect'
import { NetworkDocumentsEmptyState } from './NetworkDocumentsEmptyState'
import { NetworkDocumentsUpsellCard } from './NetworkDocumentsUpsellCard'
import { TemplatePriorityAside } from './TemplatePriorityAside'
import {
  type ContractTemplateRow,
  useNetworkContractTemplates,
} from './useNetworkContractTemplates'

/**
 * "Paramètres › Documents" — the contract templates of one network. Plan-gated: without the
 * Signature `contract_templates` feature the page shows the upsell card, like SSO and
 * webhooks do. Flag-gated for the rollout: off, the page renders nothing (the nav entry is a
 * disabled teaser).
 */
export const NetworkDocumentsSettingsView = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const enabled = useContractTemplatesFeature()

  if (!slug) {
    throw new Error('slug is required')
  }

  const {
    network,
    networkLoading,
    networkError,
    hasFeature,
    templates,
    templatesLoading,
    defaultTemplate,
    create,
    duplicate,
    remove,
    setDefault,
    unpublish,
    busy,
  } = useNetworkContractTemplates(slug)
  const { previewPdf } = useContractTemplatePdfPreview()

  const [creating, setCreating] = useState(false)
  const [pendingDelete, setPendingDelete] =
    useState<ContractTemplateRow | null>(null)

  // Nos Communs : sans les modèles de contrat, la page ne montre que « Contrat et
  // récapitulatif » (obligatoire ou facultatif dans tout le réseau).
  if (!enabled)
    return (
      <HubPage
        title={t('networks.edit.documents.title')}
        description={t('nosCommuns.documents.reglages.intro.network')}
      >
        <ExigencesDocuments niveau="network" id={`/networks/${slug}`} />
      </HubPage>
    )
  if (networkError) return t('global:error')
  if (networkLoading || !network) return <FullScreenLoader />

  const openEditor = (id: string) =>
    navigate(
      generatePath(NetworksRoutes.SettingsDocumentTemplate, {
        slug,
        templateId: extractIdFromIri(id),
      })
    )

  const handleCreate = async (name: string) => {
    const id = await create(name)
    if (id) {
      setCreating(false)
      openEditor(id)
    }
  }

  const handleDuplicate = async (
    source: { id: string } | { fromPlatformStandard: true },
    name?: string
  ) => {
    const id = await duplicate(source, name)
    if (id) openEditor(id)
  }

  return (
    <HubPage
      title={t('networks.edit.documents.title')}
      description={t('networks.edit.documents.subTitle')}
      actions={
        hasFeature && templates.length > 0 ? (
          <Button
            colorPalette="brand"
            size="sm"
            borderRadius="full"
            onClick={() => setCreating(true)}
          >
            <LuPlus />
            {t('contracts.templates.actions.create')}
          </Button>
        ) : undefined
      }
    >
      <Box mb={6}>
        <ExigencesDocuments niveau="network" id={`/networks/${slug}`} />
      </Box>
      {!hasFeature ? (
        <NetworkDocumentsUpsellCard />
      ) : templatesLoading ? (
        <Stack gap="2">
          <Skeleton height="10" />
          <Skeleton height="10" />
        </Stack>
      ) : templates.length === 0 ? (
        <NetworkDocumentsEmptyState
          onCreate={() =>
            void handleDuplicate(
              { fromPlatformStandard: true },
              t('contracts.terms.convention')
            )
          }
          pending={busy}
        />
      ) : (
        <Flex
          gap={6}
          direction={{ base: 'column', xl: 'row' }}
          align="flex-start"
        >
          {/* minW=0 lets the table shrink instead of pushing the page wider than the viewport. */}
          <Box flex="1" minW={0} w="full">
            <SettingsCard
              icon={LuFileText}
              title={t('networks.edit.documents.card.title')}
              description={t('networks.edit.documents.card.intro')}
            >
              <Stack gap={5}>
                <NetworkDefaultTemplateSelect
                  templates={templates}
                  defaultTemplate={defaultTemplate}
                  onChange={(template) => void setDefault(template)}
                />
                <ContractTemplatesTable
                  slug={slug}
                  templates={templates}
                  onDuplicate={(template) =>
                    void handleDuplicate({ id: template.id })
                  }
                  onDuplicateStandard={() =>
                    void handleDuplicate({ fromPlatformStandard: true })
                  }
                  onPreviewStandard={() =>
                    void previewPdf({ sampleKey: 'contract_insurance_deposit' })
                  }
                  onSetDefault={(template) => void setDefault(template)}
                  onUnpublish={(template) => void unpublish(template)}
                  onPreviewPdf={(template) =>
                    void previewPdf({
                      template: template.id,
                      sampleKey: 'contract_insurance_deposit',
                    })
                  }
                  onDelete={setPendingDelete}
                />
              </Stack>
            </SettingsCard>
          </Box>
          <TemplatePriorityAside />
        </Flex>
      )}

      <CreateTemplateDialog
        open={creating}
        onOpenChange={setCreating}
        onCreate={handleCreate}
        pending={busy}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        setOpen={(open) => {
          if (!open) setPendingDelete(null)
        }}
        title={t('contracts.templates.delete.title')}
        description={t('contracts.templates.delete.description', {
          name: pendingDelete?.name ?? '',
        })}
        confirmColorPalette="red"
        isActive={busy}
        progress={{ completed: 0, total: 1, percentage: 0 }}
        onConfirm={() => {
          if (pendingDelete) {
            void remove(pendingDelete).then(() => setPendingDelete(null))
          }
        }}
      />
    </HubPage>
  )
}
