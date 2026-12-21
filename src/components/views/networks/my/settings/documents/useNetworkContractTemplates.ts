import { useMutation, useQuery } from '@apollo/client/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  type ContractTemplate__SummaryFragment,
  CreateContractTemplateDocument,
  DeleteContractTemplateDocument,
  DuplicateContractTemplateDocument,
  NetworkContractTemplatesDocument,
  NetworkDocumentsSettingsDocument,
  SetContractTemplateAsNetworkDefaultDocument,
  UnpublishContractTemplateDocument,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

export type ContractTemplateRow = ContractTemplate__SummaryFragment

/**
 * The network "Documents" screen's data: the network (plan gate included), its templates and
 * the row-level actions (create, duplicate, default, unpublish, delete). The table stays
 * presentational.
 */
export function useNetworkContractTemplates(slug: string) {
  const { t } = useTranslation()
  const networkIri = generatePath(NetworksRoutes.IRI, { slug })

  const networkQuery = useQuery(NetworkDocumentsSettingsDocument, {
    variables: { id: networkIri },
  })
  const hasFeature =
    networkQuery.data?.network?.hasContractTemplatesFeature ?? false

  const templatesQuery = useQuery(NetworkContractTemplatesDocument, {
    variables: { network: networkIri },
    fetchPolicy: 'cache-and-network',
    skip: !hasFeature,
  })

  const templates: ContractTemplateRow[] = (
    templatesQuery.data?.contractTemplates?.edges ?? []
  )
    .map((edge) => edge?.node)
    .filter((node): node is ContractTemplateRow => Boolean(node))
    .sort((a, b) => a.name.localeCompare(b.name))

  const refetch = {
    refetchQueries: [
      { query: NetworkContractTemplatesDocument, variables: { network: networkIri } },
    ],
    awaitRefetchQueries: true,
  }

  const [createMutation, { loading: creating }] = useMutation(
    CreateContractTemplateDocument,
    refetch
  )
  const [duplicateMutation, { loading: duplicating }] = useMutation(
    DuplicateContractTemplateDocument,
    refetch
  )
  const [deleteMutation, { loading: deleting }] = useMutation(
    DeleteContractTemplateDocument,
    refetch
  )
  const [setDefaultMutation] = useMutation(
    SetContractTemplateAsNetworkDefaultDocument,
    refetch
  )
  const [unpublishMutation] = useMutation(
    UnpublishContractTemplateDocument,
    refetch
  )

  /** Creates a draft seeded with the platform standard and returns its id, or null on failure. */
  const create = useCallback(
    async (name: string): Promise<string | null> => {
      try {
        const result = await createMutation({
          variables: { input: { network: networkIri, name } },
        })
        const id = result.data?.createContractTemplate?.contractTemplate?.id
        if (!id) throw new Error('no id')
        toast.success(t('toasts:contracts.templates.created'))
        return id
      } catch {
        toast.error(t('toasts:contracts.templates.createError'))
        return null
      }
    },
    [createMutation, networkIri, t]
  )

  const duplicate = useCallback(
    async (
      source: { id: string } | { fromPlatformStandard: true },
      name?: string
    ): Promise<string | null> => {
      try {
        const result = await duplicateMutation({
          variables: {
            input: {
              targetNetwork: networkIri,
              name: name ?? null,
              ...('id' in source
                ? { source: source.id }
                : { fromPlatformStandard: true }),
            },
          },
        })
        const id = result.data?.duplicateContractTemplate?.contractTemplate?.id
        if (!id) throw new Error('no id')
        toast.success(t('toasts:contracts.templates.duplicated'))
        return id
      } catch {
        toast.error(t('toasts:contracts.templates.duplicateError'))
        return null
      }
    },
    [duplicateMutation, networkIri, t]
  )

  const remove = useCallback(
    async (template: ContractTemplateRow) => {
      try {
        await deleteMutation({ variables: { input: { id: template.id } } })
        toast.success(t('toasts:contracts.templates.deleted'))
      } catch {
        toast.error(t('toasts:contracts.templates.deleteError'))
      }
    },
    [deleteMutation, t]
  )

  /** `null` clears the network default (the standard becomes the proposal). */
  const setDefault = useCallback(
    async (template: ContractTemplateRow | null) => {
      try {
        if (template) {
          await setDefaultMutation({
            variables: { input: { id: template.id, isDefault: true } },
          })
        } else {
          const current = templates.find((row) => row.isDefault)
          if (current) {
            await setDefaultMutation({
              variables: { input: { id: current.id, isDefault: false } },
            })
          }
        }
        toast.success(t('toasts:contracts.templates.defaultSet'))
      } catch {
        toast.error(t('toasts:contracts.templates.defaultError'))
      }
    },
    [setDefaultMutation, t, templates]
  )

  const unpublish = useCallback(
    async (template: ContractTemplateRow) => {
      try {
        await unpublishMutation({ variables: { input: { id: template.id } } })
        toast.success(t('toasts:contracts.templates.unpublished'))
      } catch {
        toast.error(t('toasts:contracts.templates.unpublishError'))
      }
    },
    [t, unpublishMutation]
  )

  return {
    network: networkQuery.data?.network ?? null,
    networkLoading: networkQuery.loading,
    networkError: networkQuery.error,
    hasFeature,
    templates,
    templatesLoading: templatesQuery.loading && !templatesQuery.data,
    defaultTemplate: templates.find((row) => row.isDefault) ?? null,
    create,
    duplicate,
    remove,
    setDefault,
    unpublish,
    busy: creating || duplicating || deleting,
  }
}
