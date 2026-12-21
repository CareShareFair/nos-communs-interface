import { useMutation, useQuery } from '@apollo/client/react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  CreateNetworkProConnectProviderDocument,
  DeleteNetworkProConnectProviderDocument,
  EditFormNetworkDocument,
  UpdateNetworkProConnectProviderDocument,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'

import {
  coerceEmailDomains,
  parseEmailDomains,
  validateEmailDomain,
} from './networkSsoFormUtils'

export type NetworkProConnectFormData = {
  /** Raw comma/space/newline separated input; parsed via parseEmailDomains. */
  emailDomains: string
  enabled: boolean
}

const DEFAULT_VALUES: NetworkProConnectFormData = {
  emailDomains: '',
  enabled: false,
}

/**
 * Form state for a network's ProConnect activation.
 *
 * Much thinner than useNetworkSsoFormBlock: ProConnect needs no credentials from the admin
 * (Communo holds one instance-wide partner client_id/secret), so all they configure is whether
 * it is on and which email domains it covers.
 */
export function useNetworkProConnectFormBlock() {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const networkIri = slug
    ? generatePath(NetworksRoutes.IRI, { slug })
    : undefined

  const { data, loading } = useQuery(EditFormNetworkDocument, {
    variables: { id: networkIri! },
    skip: !slug,
  })

  const network = data?.network
  const provider = network?.proConnectProvider
  const hasProvider = Boolean(provider)

  const methods = useForm<NetworkProConnectFormData>({
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (provider) {
      methods.reset({
        emailDomains: coerceEmailDomains(provider.emailDomains).join(', '),
        enabled: provider.enabled ?? false,
      })
    } else {
      // No configuration (never created, or just deleted): back to empty defaults so a stale
      // domain list can't be silently resubmitted as a "create".
      methods.reset(DEFAULT_VALUES)
    }
  }, [provider, methods])

  const refetchQueries = networkIri
    ? [{ query: EditFormNetworkDocument, variables: { id: networkIri } }]
    : []

  const [createProvider, { loading: creating }] = useMutation(
    CreateNetworkProConnectProviderDocument,
    { refetchQueries }
  )
  const [updateProvider, { loading: updating }] = useMutation(
    UpdateNetworkProConnectProviderDocument,
    { refetchQueries }
  )
  const [deleteProvider, { loading: deleting }] = useMutation(
    DeleteNetworkProConnectProviderDocument,
    { refetchQueries }
  )

  const onSubmit = async (formData: NetworkProConnectFormData) => {
    if (!network) return

    const domains = parseEmailDomains(formData.emailDomains)
    if (domains.some((domain) => !validateEmailDomain(domain))) {
      methods.setError('emailDomains', {
        message: t('networks.edit.sso.fields.emailDomains.error'),
      })
      toast.error(t('toasts:networks.sso.error'))
      return
    }

    // Enabling with no domain would be a no-op that looks active: every login would be refused
    // by the server-side domain guard, which is confusing rather than secure.
    if (formData.enabled && domains.length === 0) {
      methods.setError('emailDomains', {
        message: t('networks.edit.sso.proConnect.fields.emailDomains.required'),
      })
      toast.error(t('toasts:networks.sso.error'))
      return
    }

    try {
      if (hasProvider && provider) {
        await updateProvider({
          variables: {
            input: {
              id: provider.id,
              emailDomains: domains,
              enabled: formData.enabled,
            },
          },
        })
      } else {
        await createProvider({
          variables: {
            input: {
              network: network.id,
              emailDomains: domains,
              enabled: formData.enabled,
            },
          },
        })
      }

      toast.success(t('toasts:networks.sso.saved'))
    } catch {
      toast.error(t('toasts:networks.sso.error'))
    }
  }

  const onDelete = async () => {
    if (!provider) return

    try {
      await deleteProvider({ variables: { input: { id: provider.id } } })
      toast.success(t('toasts:networks.sso.deleted'))
      setDeleteDialogOpen(false)
    } catch {
      toast.error(t('toasts:networks.sso.error'))
    }
  }

  return {
    methods,
    onSubmit,
    onDelete,
    loading,
    saving: creating || updating,
    deleting,
    hasProvider,
    deleteDialogOpen,
    setDeleteDialogOpen,
  }
}
