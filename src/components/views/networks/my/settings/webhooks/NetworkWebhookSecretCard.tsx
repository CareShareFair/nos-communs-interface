import { Card, Code, Flex, HStack, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { LuKey, LuRefreshCw } from 'react-icons/lu'

import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { Button } from '@/components/ui/button'

type Props = {
  hasSecret: boolean
  rotating: boolean
  onRotate: () => void
}

/**
 * "Secret de signature". The stored value is never shown — it cannot be, the API refuses to
 * serialise it. What the card offers is the fact a secret exists, how to verify signatures,
 * and rotation (which reveals the NEW value once, through the reveal dialog).
 */
export const NetworkWebhookSecretCard = ({
  hasSecret,
  rotating,
  onRotate,
}: Props) => {
  const { t } = useTranslation()
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  return (
    <Card.Root borderRadius="xl">
      <Card.Header pb={3}>
        <HStack gap={2.5}>
          <Flex
            w={8}
            h={8}
            borderRadius="lg"
            bg="brand.subtle"
            color="brand.fg"
            align="center"
            justify="center"
          >
            <LuKey size={15} />
          </Flex>
          <Text fontWeight="semibold">
            {t('networks.edit.webhooks.secret.title')}
          </Text>
        </HStack>
      </Card.Header>
      <Card.Body pt={0}>
        <Stack gap={3}>
          <Text fontSize="sm" color="fg.muted">
            <Trans
              i18nKey="networks.edit.webhooks.secret.description"
              components={{ code: <Code fontSize="xs" /> }}
            />
          </Text>
          <Text
            fontSize="sm"
            fontFamily="mono"
            color="fg.muted"
            px={3}
            py={2}
            borderRadius="lg"
            borderWidth="1px"
            bg="bg.subtle"
          >
            {hasSecret
              ? 'whsec_••••••••••••••••••••'
              : t('networks.edit.webhooks.secret.none')}
          </Text>
          <Button
            size="sm"
            variant="outline"
            borderRadius="full"
            alignSelf="flex-start"
            loading={rotating}
            onClick={() => setConfirmOpen(true)}
          >
            <LuRefreshCw />
            {t('networks.edit.webhooks.secret.rotate')}
          </Button>
        </Stack>
      </Card.Body>

      <ConfirmDialog
        open={confirmOpen}
        setOpen={setConfirmOpen}
        title={t('networks.edit.webhooks.secret.rotateConfirmTitle')}
        description={t(
          'networks.edit.webhooks.secret.rotateConfirmDescription'
        )}
        confirmLabelKey="networks.edit.webhooks.secret.rotate"
        confirmColorPalette="yellow"
        isActive={false}
        progress={{ completed: 0, total: 0, percentage: 0 }}
        onConfirm={() => {
          setConfirmOpen(false)
          onRotate()
        }}
      />
    </Card.Root>
  )
}
