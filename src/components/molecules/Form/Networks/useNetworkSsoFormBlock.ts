import { useMutation, useQuery } from '@apollo/client/react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { env } from '@/config/env'
import {
  CreateNetworkIdentityProviderDocument,
  DeleteNetworkIdentityProviderDocument,
  EditFormNetworkDocument,
  UpdateNetworkIdentityProviderDocument,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'

import {
  coerceEmailDomains,
  isValidOidcDiscoveryUrl,
  parseEmailDomains,
  validateEmailDomain,
} from './networkSsoFormUtils'

export type NetworkSsoFormData = {
  displayName: string
  oidcDiscoveryUrl: string
  clientId: string
  /** Write-only: never pre-filled from server data. */
  clientSecret: string
  /** Raw comma/space/newline separated input; parsed via parseEmailDomains. */
  emailDomains: string
  enabled: boolean
}

const DEFAULT_VALUES: NetworkSsoFormData = {
  displayName: '',
  oidcDiscoveryUrl: '',
  clientId: '',
  clientSecret: '',
  emailDomains: '',
  enabled: false,
}

export function useNetworkSsoFormBlock() {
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
  const identityProvider = network?.identityProvider
  const hasIdp = Boolean(identityProvider)

  const methods = useForm<NetworkSsoFormData>({
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (identityProvider) {
      methods.reset({
        displayName: identityProvider.displayName ?? '',
        oidcDiscoveryUrl: identityProvider.oidcDiscoveryUrl ?? '',
        clientId: identityProvider.clientId ?? '',
        // Secret is write-only and never returned by the API: always reset empty.
        clientSecret: '',
        emailDomains: coerceEmailDomains(identityProvider.emailDomains).join(
          ', '
        ),
        enabled: identityProvider.enabled ?? false,
      })
    } else {
      // No identity provider (e.g. right after a successful delete, or a
      // network that never had one): reset to empty defaults so stale
      // displayName/oidcDiscoveryUrl/clientId/emailDomains from a previous
      // provider don't linger and silently get resubmitted as a "create".
      methods.reset(DEFAULT_VALUES)
    }
  }, [identityProvider, methods])

  const refetchQueries = networkIri
    ? [{ query: EditFormNetworkDocument, variables: { id: networkIri } }]
    : []

  const [createIdp, { loading: creating }] = useMutation(
    CreateNetworkIdentityProviderDocument,
    { refetchQueries }
  )
  const [updateIdp, { loading: updating }] = useMutation(
    UpdateNetworkIdentityProviderDocument,
    { refetchQueries }
  )
  const [deleteIdp, { loading: deleting }] = useMutation(
    DeleteNetworkIdentityProviderDocument,
    { refetchQueries }
  )

  const onSubmit = async (formData: NetworkSsoFormData) => {
    if (!network) return

    if (!isValidOidcDiscoveryUrl(formData.oidcDiscoveryUrl)) {
      methods.setError('oidcDiscoveryUrl', {
        message: t('networks.edit.sso.fields.oidcDiscoveryUrl.error'),
      })
      toast.error(t('toasts:networks.sso.error'))
      return
    }

    const domains = parseEmailDomains(formData.emailDomains)
    if (domains.some((domain) => !validateEmailDomain(domain))) {
      methods.setError('emailDomains', {
        message: t('networks.edit.sso.fields.emailDomains.error'),
      })
      toast.error(t('toasts:networks.sso.error'))
      return
    }

    const trimmedSecret = formData.clientSecret.trim()

    // The client secret is write-only: it is required on create (there is no
    // existing value to fall back on), and only sent on update when the admin
    // actually typed a new one.
    if (!hasIdp && !trimmedSecret) {
      methods.setError('clientSecret', {
        message: t('networks.edit.sso.fields.clientSecret.error'),
      })
      toast.error(t('toasts:networks.sso.error'))
      return
    }

    try {
      if (hasIdp && identityProvider) {
        await updateIdp({
          variables: {
            input: {
              id: identityProvider.id,
              displayName: formData.displayName,
              oidcDiscoveryUrl: formData.oidcDiscoveryUrl,
              clientId: formData.clientId,
              emailDomains: domains,
              enabled: formData.enabled,
              ...(trimmedSecret ? { clientSecret: trimmedSecret } : {}),
            },
          },
        })
      } else {
        await createIdp({
          variables: {
            input: {
              network: network.id,
              displayName: formData.displayName,
              oidcDiscoveryUrl: formData.oidcDiscoveryUrl,
              clientId: formData.clientId,
              clientSecret: trimmedSecret,
              emailDomains: domains,
              enabled: formData.enabled,
            },
          },
        })
      }

      toast.success(t('toasts:networks.sso.saved'))
      // Always clear the secret field after a successful save: it must never
      // linger as plain text in the form once it has been sent.
      methods.setValue('clientSecret', '')
    } catch (error) {
      toast.error(t('toasts:networks.sso.error'))
    }
  }

  const onDelete = async () => {
    if (!identityProvider) return

    try {
      await deleteIdp({ variables: { input: { id: identityProvider.id } } })
      toast.success(t('toasts:networks.sso.deleted'))
      setDeleteDialogOpen(false)
    } catch (error) {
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
    hasIdp,
    keycloakAlias: identityProvider?.keycloakAlias,
    // Shareable absolute URL: prefer the canonical SITE_URL (prod), fall back to
    // the current browser origin so the link is usable in local/dev too.
    loginUrl: network
      ? `${
          env.SITE_URL ||
          (typeof window !== 'undefined' ? window.location.origin : '')
        }/login/${network.slug}`
      : '',
    deleteDialogOpen,
    setDeleteDialogOpen,
  }
}
