import { useMutation, useQuery } from '@apollo/client/react'
import { useCallback, useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  BookingContractTemplateSource,
  BookingDocumentMode,
  CircleBookingDocumentSettingsDocument,
  CircleOwnContractTemplatesDocument,
  type ContractTemplate__SummaryFragment,
  EditFormCircleDocument,
  NetworkPublishedContractTemplatesDocument,
  UpdateCircleBookingDocumentSettingsDocument,
} from '@/graphql/api/generated'
import { useContractTemplatesFeature } from '@/hooks/featureFlags'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import { toMandatoryMode } from './BookingDocumentModeCards'
import {
  initialSignatories,
  toBookingDocumentSettingsInput,
} from './bookingDocumentSettingsInput'
import { useCircleSignatoryCandidates } from './useCircleSignatoryCandidates'

export type SignatoryFormValue = { membership: string; functionLabel: string }

export type BookingDocumentSettingsFormData = {
  bookingDocumentMode: BookingDocumentMode
  contractTemplateSource: BookingContractTemplateSource
  contractTemplateNetwork: string | null
  contractTemplate: string | null
  signatories: SignatoryFormValue[]
}

/**
 * The three sections of "Documents de réservation" in one form: the document kind, where the
 * template comes from, who signs. One query loads the community and its networks; the
 * network templates follow the chosen network; one mutation saves everything.
 */
export function useBookingDocumentSettingsForm(slug: string) {
  const { t } = useTranslation()
  const circleIri = generatePath(CommunitiesRoutes.IRI, { slug })

  const settingsQuery = useQuery(CircleBookingDocumentSettingsDocument, {
    variables: { id: circleIri },
  })
  const circle = settingsQuery.data?.circle ?? null

  const networks = useMemo(
    () =>
      (circle?.networks?.edges ?? [])
        .map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => Boolean(node)),
    [circle]
  )
  const eligibleNetworks = useMemo(
    () => networks.filter((n) => n.hasContractTemplatesFeature),
    [networks]
  )

  const templatesEnabled = useContractTemplatesFeature()
  const { candidates, loading: candidatesLoading } =
    useCircleSignatoryCandidates(slug)
  // Saved signatories no longer active owners or administrators can be neither shown nor saved.
  const candidateIds = useMemo(
    () =>
      candidatesLoading
        ? null
        : new Set(candidates.map((candidate) => candidate.membershipId)),
    [candidates, candidatesLoading]
  )

  const methods = useForm<BookingDocumentSettingsFormData>({
    defaultValues: {
      bookingDocumentMode: BookingDocumentMode.ContractRequired,
      contractTemplateSource: BookingContractTemplateSource.Network,
      contractTemplateNetwork: null,
      contractTemplate: null,
      signatories: [],
    },
  })

  // Reset once the community and its possible signatories are both known: the signatories
  // shown depend on both (a contract community that never chose one is signed by its owner).
  useEffect(() => {
    if (!circle || candidatesLoading) return
    const stored = (circle.contractSignatories?.edges ?? [])
      .map((edge) => edge?.node)
      .filter((node): node is NonNullable<typeof node> => Boolean(node))
      .sort((a, b) => a.position - b.position)
      .map((node) => ({
        membership: node.membership.id,
        functionLabel: node.functionLabel ?? '',
      }))
    methods.reset({
      bookingDocumentMode: toMandatoryMode(circle.bookingDocumentMode),
      contractTemplateSource: circle.contractTemplateSource,
      contractTemplateNetwork: circle.contractTemplateNetwork?.id ?? null,
      contractTemplate: circle.contractTemplate?.id ?? null,
      signatories: initialSignatories(
        circle.bookingDocumentMode,
        stored,
        candidates
      ).filter((s) => candidateIds === null || candidateIds.has(s.membership)),
    })
  }, [circle, candidates, candidateIds, candidatesLoading, methods])

  const watchedNetwork = methods.watch('contractTemplateNetwork')
  const effectiveNetworkIri = watchedNetwork ?? eligibleNetworks[0]?.id ?? null

  const networkTemplatesQuery = useQuery(
    NetworkPublishedContractTemplatesDocument,
    {
      variables: { network: effectiveNetworkIri ?? '' },
      fetchPolicy: 'cache-and-network',
      skip: !effectiveNetworkIri,
    }
  )
  const networkTemplates = useMemo<ContractTemplate__SummaryFragment[]>(
    () =>
      (networkTemplatesQuery.data?.contractTemplates?.edges ?? [])
        .map((edge) => edge?.node)
        .filter((node): node is ContractTemplate__SummaryFragment =>
          Boolean(node)
        ),
    [networkTemplatesQuery.data]
  )

  // Revalidated on every visit: templates are created and published in the editor, another page.
  const ownTemplatesQuery = useQuery(CircleOwnContractTemplatesDocument, {
    variables: { circle: circleIri },
    fetchPolicy: 'cache-and-network',
    skip: !circle?.hasContractTemplatesFeature,
  })
  const ownTemplates = useMemo<ContractTemplate__SummaryFragment[]>(
    () =>
      (ownTemplatesQuery.data?.contractTemplates?.edges ?? [])
        .map((edge) => edge?.node)
        .filter((node): node is ContractTemplate__SummaryFragment =>
          Boolean(node)
        ),
    [ownTemplatesQuery.data]
  )

  const [updateSettings, { loading: saving }] = useMutation(
    UpdateCircleBookingDocumentSettingsDocument,
    {
      refetchQueries: [
        {
          query: CircleBookingDocumentSettingsDocument,
          variables: { id: circleIri },
        },
        { query: EditFormCircleDocument, variables: { id: circleIri } },
      ],
      awaitRefetchQueries: true,
    }
  )

  const submit = useCallback(
    async (data: BookingDocumentSettingsFormData) => {
      if (!circle) return
      try {
        await updateSettings({
          variables: {
            input: toBookingDocumentSettingsInput(circle.id, data, {
              ownTemplateIds: ownTemplates.map((template) => template.id),
              networkTemplateIds: networkTemplates.map(
                (template) => template.id
              ),
              candidateIds,
              templatesEnabled,
            }),
          },
        })
        toast.success(t('toasts:communities.bookingDocuments.saved'))
      } catch (error) {
        toast.error(
          error instanceof Error && error.message
            ? error.message
            : t('toasts:communities.bookingDocuments.error')
        )
      }
    },
    [
      candidateIds,
      circle,
      networkTemplates,
      ownTemplates,
      t,
      templatesEnabled,
      updateSettings,
    ]
  )

  return {
    circle,
    circleIri,
    loading: (settingsQuery.loading && !circle) || candidatesLoading,
    candidates,
    templatesEnabled,
    error: settingsQuery.error,
    methods,
    networks,
    eligibleNetworks,
    effectiveNetworkIri,
    networkTemplates,
    networkTemplatesLoading: networkTemplatesQuery.loading,
    ownTemplates,
    submit,
    saving,
  }
}
