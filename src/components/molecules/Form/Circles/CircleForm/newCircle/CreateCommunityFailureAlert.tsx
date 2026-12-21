import { Button, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuArrowRight } from 'react-icons/lu'

import { Alert } from '@/components/ui/alert'

import type { CreateCommunityFailure } from './createCommunityError'

type Props = {
  failure: Exclude<CreateCommunityFailure, { kind: 'unknown' }>
  /** Offered on a full network: the way to its subscription page, for its managers. */
  onOpenSubscription?: () => void
}

/** Why the community was not created, right where the person clicked "Créer". */
export const CreateCommunityFailureAlert = ({
  failure,
  onOpenSubscription,
}: Props) => {
  const { t } = useTranslation()

  if (failure.kind === 'territory') {
    return (
      <Alert
        status="error"
        role="alert"
        title={t('communities.new.territory.refused')}
      >
        {failure.message}
      </Alert>
    )
  }

  return (
    <Alert
      status="warning"
      role="alert"
      title={t('communities.new.seatLimit.title')}
    >
      <Stack gap="2" align="flex-start">
        <Text>
          {failure.message || t('communities.new.seatLimit.description')}
        </Text>
        <Text>{t('communities.new.seatLimit.hint')}</Text>
        {onOpenSubscription && (
          <Button
            size="sm"
            colorPalette="orange"
            variant="solid"
            onClick={onOpenSubscription}
          >
            {t('communities.new.seatLimit.cta')}
            <LuArrowRight />
          </Button>
        )}
      </Stack>
    </Alert>
  )
}
