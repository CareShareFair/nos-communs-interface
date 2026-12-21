import { Box, Card, Code, Flex, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

/**
 * The headers actually sent with every delivery — the real names (symfony/webhook's wire
 * format plus our Webhook-Scope), so an integrator writes their verification against what
 * genuinely arrives. Dotted leaders between name and sample, like the design.
 */
export const NetworkWebhookHeadersCard = ({
  networkId,
}: {
  networkId: string | null
}) => {
  const { t } = useTranslation()

  const headers: Array<[string, string]> = [
    ['Webhook-Event', 'booking.created'],
    ['Webhook-Id', '0198c1f2-…'],
    ['Webhook-Signature', 'sha256=…'],
    [
      'Webhook-Scope',
      networkId ? `network:${networkId.slice(0, 8)}…` : 'network:<id>',
    ],
    ['Content-Type', 'application/json'],
  ]

  return (
    <Card.Root borderRadius="xl">
      <Card.Header pb={3}>
        <Text fontWeight="semibold">
          {t('networks.edit.webhooks.headers.title')}
        </Text>
      </Card.Header>
      <Card.Body pt={0}>
        <Stack gap={2.5}>
          {headers.map(([name, sample]) => (
            <Flex key={name} align="baseline" gap={2}>
              <Code fontSize="xs" color="brand.fg" bg="transparent" p={0}>
                {name}
              </Code>
              <Box
                flex={1}
                borderBottomWidth="1px"
                borderStyle="dotted"
                borderColor="border.emphasized"
              />
              <Text fontSize="xs" fontFamily="mono" color="fg.muted">
                {sample}
              </Text>
            </Flex>
          ))}
          <Text fontSize="xs" color="fg.muted" mt={2}>
            {t('networks.edit.webhooks.headers.signatureNote')}
          </Text>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
