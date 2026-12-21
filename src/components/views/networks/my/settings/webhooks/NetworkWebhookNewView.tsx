import { useMutation, useQuery } from '@apollo/client/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { HubPage } from '@/components/templates/Hub/HubPage'
import {
  CreateNetworkWebhookEndpointDocument,
  NetworkWebhooksSettingsViewDocument,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate, useParams } from '@/routing'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

import {
  EMPTY_NETWORK_WEBHOOK_FORM,
  NetworkWebhookForm,
  type NetworkWebhookFormValues,
} from './NetworkWebhookForm'
import { NetworkWebhookSecretRevealDialog } from './NetworkWebhookSecretRevealDialog'
import { NetworkWebhooksUpsellCard } from './NetworkWebhooksUpsellCard'
import { useNetworkWebhookCatalogue } from './useNetworkWebhookCatalogue'

/**
 * "Nouvel endpoint". On success the server-minted secret is revealed once, then the user
 * lands on the endpoint sheet. The navigation happens AFTER the dialog closed (and a beat
 * later): navigating from an open Chakra dialog cancels the navigation.
 */
export const NetworkWebhookNewView = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()

  if (!slug) {
    throw new Error('slug is required')
  }

  const networkQuery = useQuery(NetworkWebhooksSettingsViewDocument, {
    variables: { id: generatePath(NetworksRoutes.IRI, { slug }) },
  })
  const { catalogueGroups, catalogueLoading } = useNetworkWebhookCatalogue(slug)
  const [createEndpoint, { loading: saving }] = useMutation(
    CreateNetworkWebhookEndpointDocument
  )

  const [revealedSecret, setRevealedSecret] = useState<string | null>(null)
  const [createdId, setCreatedId] = useState<string | null>(null)

  if (networkQuery.error) return t('global:error')
  if (networkQuery.loading || !networkQuery.data?.network) {
    return <FullScreenLoader />
  }

  const listPath = generatePath(NetworksRoutes.SettingsWebhooks, { slug })

  if (!networkQuery.data.network.hasWebhooksFeature) {
    return (
      <HubPage
        title={t('networks.edit.webhooks.new.title')}
        crumbs={[{ label: t('networks.edit.webhooks.new.title') }]}
        backTo={{ label: t('networks.edit.webhooks.back.list'), to: listPath }}
      >
        <NetworkWebhooksUpsellCard />
      </HubPage>
    )
  }

  const networkIri = networkQuery.data.network.id

  const handleSubmit = async (
    values: NetworkWebhookFormValues
  ): Promise<boolean> => {
    try {
      const result = await createEndpoint({
        variables: {
          input: {
            label: values.label.trim(),
            url: values.url.trim(),
            scope: 'NETWORK',
            network: networkIri,
            subscribedEvents: values.subscribedEvents,
            enabled: values.enabled,
            maxAttempts: values.maxAttempts,
            autoDisableOnFailure: values.autoDisableOnFailure,
          },
        },
      })
      const endpoint =
        result.data?.createWebhookEndpoint?.webhookEndpoint ?? null
      toast.success(t('toasts:network.webhook.save.success'))
      setCreatedId(endpoint?.id ?? null)
      setRevealedSecret(endpoint?.generatedSecret ?? null)
      // No generated secret (should not happen on create): go straight to the sheet.
      if (!endpoint?.generatedSecret && endpoint?.id) {
        navigate(
          generatePath(NetworksRoutes.SettingsWebhookDetail, {
            slug,
            endpointId: extractIdFromIri(endpoint.id),
          })
        )
      }
      return true
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t('toasts:network.webhook.save.error')
      )
      return false
    }
  }

  const dismissReveal = () => {
    const target = createdId
    setRevealedSecret(null)
    // Close first, navigate a beat later — navigating from an open dialog cancels the nav.
    setTimeout(() => {
      navigate(
        target
          ? generatePath(NetworksRoutes.SettingsWebhookDetail, {
              slug,
              endpointId: extractIdFromIri(target),
            })
          : generatePath(NetworksRoutes.SettingsWebhooks, { slug })
      )
    }, 150)
  }

  return (
    <HubPage
      title={t('networks.edit.webhooks.new.title')}
      description={t('networks.edit.webhooks.new.subTitle')}
      crumbs={[{ label: t('networks.edit.webhooks.new.title') }]}
      backTo={{ label: t('networks.edit.webhooks.back.list'), to: listPath }}
    >
      <NetworkWebhookForm
        initial={EMPTY_NETWORK_WEBHOOK_FORM}
        groups={catalogueGroups}
        catalogueLoading={catalogueLoading}
        saving={saving}
        submitLabel={t('networks.edit.webhooks.actions.create')}
        onSubmit={handleSubmit}
        onCancel={() =>
          navigate(generatePath(NetworksRoutes.SettingsWebhooks, { slug }))
        }
      />
      <NetworkWebhookSecretRevealDialog
        secret={revealedSecret}
        onDismiss={dismissReveal}
      />
    </HubPage>
  )
}
