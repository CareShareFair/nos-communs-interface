import type { ApolloCache } from '@apollo/client'
import { useMutation, useQuery } from '@apollo/client/react'
import {
  Badge,
  Box,
  Card,
  Flex,
  Heading,
  HStack,
  Separator,
  Stack,
  Text,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { toaster } from '@/components/ui/toaster'
import {
  ClaimNetworkDomainDocument,
  DeleteNetworkDomainDocument,
  NetworkDomainsSettingsViewDocument,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'

import { CustomDomainCard } from './CustomDomainCard'
import { DedicatedSpaceActivationCard } from './DedicatedSpaceActivationCard'

/**
 * "Adresse du réseau" — the address block of the white-label screen, and the doorway of the
 * dedicated space itself.
 *
 * Three postures, decided by the backend's own truth (never inferred client-side):
 * - no `isolated_space` feature: a sober sentence — this is what the Signature plan adds;
 * - entitled but still on the shared platform: the activation ceremony, self-service since
 *   the product decision of 2026-08-29 — no Communo staff in the loop, but explicit consent;
 * - isolated: the addresses per the design — the always-on Communo subdomain, one optional
 *   customer domain with its DNS walk-up, and the closing danger zone. No address choice: the
 *   customer's domain is the address once it serves, and the subdomain then redirects to it.
 *
 * The statuses come from the backend's lifecycle, each earned from evidence (ownership TXT,
 * DNS pointing here, certificate observed); the reconciler advances them every minute, and
 * the 30s poll below is only so a panel left open during a DNS edit notices on its own.
 */
export const NetworkAddressSettings = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const [pendingRemoval, setPendingRemoval] = React.useState<{
    id: string
    host: string
  } | null>(null)

  if (!slug) {
    throw new Error('slug is required')
  }

  const networkIri = generatePath(NetworksRoutes.IRI, { slug })

  const { data, error, loading, refetch } = useQuery(
    NetworkDomainsSettingsViewDocument,
    {
      variables: { id: networkIri, networkIri },
      pollInterval: 30_000,
    }
  )

  // Any change to the domains can move the space's address, and the address is cached on the
  // network — where the header's "Voir la page du réseau" reads it cache-first, and where
  // sessionStorage keeps it across reloads. Dropping the field makes every reader ask the API
  // again, rather than offer an address that may no longer answer.
  const forgetSpaceUrl = (cache: ApolloCache) => {
    cache.modify({
      id: cache.identify({ __typename: 'Network', id: networkIri }),
      fields: { dedicatedSpaceUrl: (_, { DELETE }) => DELETE },
    })
  }

  const [claim, { loading: claiming }] = useMutation(
    ClaimNetworkDomainDocument,
    {
      update: forgetSpaceUrl,
      onCompleted: () => void refetch(),
      onError: (mutationError) =>
        toaster.create({ type: 'error', title: mutationError.message }),
    }
  )

  const [remove, { loading: removing }] = useMutation(
    DeleteNetworkDomainDocument,
    {
      update: forgetSpaceUrl,
      onCompleted: () => {
        setPendingRemoval(null)
        void refetch()
      },
      onError: (mutationError) =>
        toaster.create({ type: 'error', title: mutationError.message }),
    }
  )

  if (error) {
    return t('global:error')
  }

  // Only while there is nothing to show. `pollInterval` re-emits `loading: true` every 30
  // seconds and Apollo 4 notifies on it by default, so keying the loader on `loading` alone
  // swaps the whole panel for a spinner on every poll — unmounting the claim form and taking
  // the hostname its owner was halfway through typing with it.
  if (!data?.network) {
    return loading ? <FullScreenLoader /> : t('global:error')
  }

  const network = data.network

  if (!network.isolated) {
    return network.hasIsolatedSpaceFeature ? (
      <DedicatedSpaceActivationCard networkIri={networkIri} slug={slug} />
    ) : (
      <Card.Root rounded="2xl">
        <Card.Body>
          <Text color="fg.muted">
            {t('networks.settings.domains.requiresIsolation')}
          </Text>
        </Card.Body>
      </Card.Root>
    )
  }

  const domains = data.networkDomains ?? []
  // A domain claimed without a verification token lives under our own base — the network's
  // conventional subdomain first among them. Customer-owned domains carry the TXT proof.
  const subdomain = domains.find((domain) => !domain.verificationToken) ?? null
  const custom =
    domains.find((domain) => Boolean(domain.verificationToken)) ?? null

  // A domain removal ends an address people may be using: it asks first, on purpose.
  const confirmRemoval = (id: string, host: string) =>
    setPendingRemoval({ id, host })

  return (
    <Stack gap={6}>
      <Card.Root rounded="2xl">
        <Card.Body>
          <Stack gap={5}>
            <Stack gap={1}>
              <Heading size="md">
                {t('networks.settings.domains.section.title')}
              </Heading>
              <Text color="fg.muted" textStyle="sm">
                {t('networks.settings.domains.section.desc')}
              </Text>
            </Stack>

            {subdomain ? (
              <Box>
                <HStack mb={2}>
                  <Text fontWeight="semibold" textStyle="sm">
                    {t('networks.settings.domains.subdomain.title')}
                  </Text>
                  {custom?.status === 'Active' ? (
                    <Badge variant="subtle">
                      {t('networks.settings.domains.subdomain.redirects', {
                        host: custom.host,
                      })}
                    </Badge>
                  ) : (
                    <Badge colorPalette="green" variant="subtle">
                      {t('networks.settings.domains.subdomain.alwaysOn')}
                    </Badge>
                  )}
                </HStack>
                <Flex
                  align="center"
                  borderWidth="1px"
                  rounded="lg"
                  px={3}
                  minH="2.75rem"
                  bg="bg.subtle"
                >
                  <Text color="fg.muted" textStyle="sm">
                    https://
                  </Text>
                  {/* The stored host, whole. Splitting it on the current slug assumed the
                      two still agree: `slug` is a Gedmo slug on the network's name and moves
                      when it is renamed, while the host is frozen when the domain is created.
                      Renaming a network would have rendered a spliced, non-existent address
                      and presented it as the space's own. */}
                  <Text fontFamily="mono" fontWeight="semibold" textStyle="sm">
                    {subdomain.host}
                  </Text>
                </Flex>
                <Text textStyle="xs" color="fg.muted" mt={2}>
                  {t('networks.settings.domains.subdomain.help')}
                </Text>
              </Box>
            ) : null}

            <Separator />

            <Box>
              <HStack mb={2}>
                <Text fontWeight="semibold" textStyle="sm">
                  {t('networks.settings.domains.custom.title')}
                </Text>
                <Badge variant="subtle">
                  {t('networks.settings.domains.custom.optional')}
                </Badge>
              </HStack>
              <CustomDomainCard
                domain={custom}
                claiming={claiming}
                onClaim={(host) =>
                  void claim({ variables: { network: networkIri, host } })
                }
                onRemove={confirmRemoval}
              />
            </Box>
          </Stack>
        </Card.Body>
      </Card.Root>
      <ConfirmDialog
        open={pendingRemoval !== null}
        setOpen={(open) => {
          if (!open) setPendingRemoval(null)
        }}
        title={t('networks.settings.domains.delete.title')}
        description={t('networks.settings.domains.delete.description', {
          host: pendingRemoval?.host ?? '',
        })}
        isActive={removing}
        progress={{ completed: 0, total: 0, percentage: 0 }}
        onConfirm={() => {
          if (pendingRemoval) {
            void remove({ variables: { id: pendingRemoval.id } })
          }
        }}
      />
    </Stack>
  )
}
