import { useMutation } from '@apollo/client/react'
import { Button, HStack, Stack } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { Alert } from '@/components/ui/alert'
import { UpdateNetworkTerritoryDocument } from '@/graphql/api/generated'

import { NetworkTerritoryFields } from './NetworkTerritoryFields'
import type { NetworkTerritoryData } from './networkTerritoryView'
import { territoryErrorMessage } from './territoryErrorMessage'
import { useNetworkTerritoryInput } from './useNetworkTerritoryInput'

type Props = {
  networkId: string
  network: NetworkTerritoryData
  onDone: () => void
}

/**
 * Changes the local authority of a local-authority network: its SIRET, looked up in the
 * directory, with a declared population when the directory has none. A local-authority network
 * always keeps a SIRET: to stop being one, the manager changes the network's type.
 */
export const NetworkTerritoryForm = ({ networkId, network, onDone }: Props) => {
  const { t } = useTranslation()
  const input = useNetworkTerritoryInput(network)
  const [serverError, setServerError] = useState<string | null>(null)
  const [update, { loading }] = useMutation(UpdateNetworkTerritoryDocument)

  const submit = async () => {
    const payload = input.submit()
    if (!payload) return
    setServerError(null)
    try {
      await update({ variables: { input: { id: networkId, ...payload } } })
      toast.success(t('toasts:networks.territory.update.success'))
      onDone()
    } catch (error) {
      const message = territoryErrorMessage(error)
      if (message) setServerError(message)
      else toast.error(t('toasts:networks.territory.update.error'))
    }
  }

  return (
    <Stack asChild gap="4">
      {/* The form checks the SIRET itself, with messages that say what to do. */}
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <NetworkTerritoryFields input={input} autoFocus />

        {serverError && (
          <Alert status="error" role="alert" title={serverError} />
        )}

        <HStack gap="2">
          <Button
            type="submit"
            colorPalette="brand"
            loading={loading}
            disabled={input.lookup.status === 'loading'}
          >
            {t('networks.edit.territory.actions.save')}
          </Button>
          <Button variant="ghost" onClick={onDone} disabled={loading}>
            {t('global:cancel')}
          </Button>
        </HStack>
      </form>
    </Stack>
  )
}
