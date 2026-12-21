import { useMutation } from '@apollo/client/react'
import { Button, HStack, Icon, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { Alert } from '@/components/ui/alert'
import { RadioCardItem, RadioCardRoot } from '@/components/ui/radio-card'
import {
  ORGANIZATION_KINDS,
  OrganizationKind,
  organizationKindFromApi,
  organizationKindKey,
} from '@/domain/network/organizationKind'
import {
  type NetworkOrganizationKind,
  UpdateNetworkOrganizationKindDocument,
} from '@/graphql/api/generated'

import { NetworkTerritoryFields } from '../territory/NetworkTerritoryFields'
import type { NetworkTerritoryData } from '../territory/networkTerritoryView'
import { territoryErrorMessage } from '../territory/territoryErrorMessage'
import { useNetworkTerritoryInput } from '../territory/useNetworkTerritoryInput'
import {
  ORGANIZATION_KIND_ICONS,
  organizationKindChange,
} from './networkOrganizationKindView'

export type NetworkOrganizationKindData = NetworkTerritoryData & {
  organizationKind?: NetworkOrganizationKind | null
}

type Props = {
  networkId: string
  network: NetworkOrganizationKindData
  onDone: () => void
  /** False while the network has no kind yet: there is nothing to go back to. */
  cancellable: boolean
}

/**
 * Chooses the kind of organisation running the network. A local authority is given with its
 * SIRET in the same call; leaving it removes the network's territory, which the form says first.
 */
export const NetworkOrganizationKindForm = ({
  networkId,
  network,
  onDone,
  cancellable,
}: Props) => {
  const { t } = useTranslation()
  const prefix = 'networks.edit.organizationKind'
  const current = organizationKindFromApi(network.organizationKind)
  const [selected, setSelected] = useState(current)
  const territory = useNetworkTerritoryInput(
    current === OrganizationKind.LocalAuthority ? network : null
  )
  const [serverError, setServerError] = useState<string | null>(null)
  const [update, { loading }] = useMutation(
    UpdateNetworkOrganizationKindDocument
  )

  const localAuthority = selected === OrganizationKind.LocalAuthority
  const change = organizationKindChange(current, selected)

  const submit = async () => {
    if (!selected) return
    if (!localAuthority && selected === current) {
      onDone()
      return
    }
    const territoryPayload = localAuthority ? territory.submit() : {}
    if (!territoryPayload) return

    setServerError(null)
    try {
      await update({
        variables: {
          input: {
            id: networkId,
            organizationKind: selected,
            ...territoryPayload,
          },
        },
      })
      toast.success(t('toasts:networks.organizationKind.update.success'))
      onDone()
    } catch (error) {
      const message = territoryErrorMessage(error)
      if (message) setServerError(message)
      else toast.error(t('toasts:networks.organizationKind.update.error'))
    }
  }

  return (
    <Stack asChild gap="5">
      {/* The form checks the SIRET itself, with messages that say what to do. */}
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <RadioCardRoot
          size="sm"
          value={selected}
          onValueChange={(event) => {
            setSelected(event.value as OrganizationKind)
            setServerError(null)
          }}
          width="full"
        >
          <SimpleGrid columns={{ base: 1, md: 3 }} gap="3">
            {ORGANIZATION_KINDS.map((kind) => {
              const key = organizationKindKey(kind)
              return (
                <RadioCardItem
                  key={kind}
                  value={kind}
                  indicatorPlacement="start"
                  icon={
                    <Icon
                      as={ORGANIZATION_KIND_ICONS[kind]}
                      boxSize="5"
                      color="fg.muted"
                    />
                  }
                  label={t(`${prefix}.kinds.${key}.label`)}
                  description={t(`${prefix}.kinds.${key}.description`)}
                />
              )
            })}
          </SimpleGrid>
        </RadioCardRoot>

        {localAuthority && (
          <Stack
            gap="3"
            p={{ base: 4, md: 5 }}
            rounded="xl"
            borderWidth="1px"
            bg="bg.subtle"
          >
            <Text fontSize="sm" color="fg.muted">
              {t(`${prefix}.localAuthority.intro`)}
            </Text>
            <NetworkTerritoryFields
              input={territory}
              autoFocus={current !== OrganizationKind.LocalAuthority}
            />
          </Stack>
        )}

        {change === 'territoryRemoved' && (
          <Alert
            status="warning"
            title={t(`${prefix}.change.territoryRemoved.title`)}
          >
            {t(`${prefix}.change.territoryRemoved.description`)}
          </Alert>
        )}
        {change === 'priceChanges' && (
          <Alert status="info" title={t(`${prefix}.change.priceChanges`)} />
        )}

        {serverError && (
          <Alert status="error" role="alert" title={serverError} />
        )}

        <HStack gap="2">
          <Button
            type="submit"
            colorPalette="brand"
            loading={loading}
            disabled={
              !selected ||
              (localAuthority && territory.lookup.status === 'loading')
            }
          >
            {t(`${prefix}.actions.save`)}
          </Button>
          {cancellable && (
            <Button variant="ghost" onClick={onDone} disabled={loading}>
              {t('global:cancel')}
            </Button>
          )}
        </HStack>
      </form>
    </Stack>
  )
}
