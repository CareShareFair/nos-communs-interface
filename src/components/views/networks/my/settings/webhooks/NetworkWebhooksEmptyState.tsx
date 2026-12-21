import { Card, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuPlus,
  LuRefreshCw,
  LuShieldCheck,
  LuWebhook,
  LuZap,
} from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

const GUARANTEES = [
  { icon: LuZap, key: 'events', bg: 'orange.subtle', fg: 'orange.fg' },
  { icon: LuRefreshCw, key: 'retries', bg: 'teal.subtle', fg: 'teal.fg' },
  {
    icon: LuShieldCheck,
    key: 'signature',
    bg: 'purple.subtle',
    fg: 'purple.fg',
  },
] as const

/**
 * "Aucun endpoint pour ce réseau" — the empty state doubles as the feature's pitch: what an
 * endpoint is, and the three guarantees (catalogue, retries, HMAC signature), each with its
 * own colored tile, separated by hairlines like the design's bottom strip.
 */
export const NetworkWebhooksEmptyState = ({ slug }: { slug: string }) => {
  const { t } = useTranslation()

  return (
    <Card.Root borderRadius="xl" overflow="hidden">
      <Card.Body p={0}>
        <Stack
          gap={5}
          align="center"
          textAlign="center"
          px={8}
          py={12}
          borderBottomWidth="1px"
        >
          <Flex
            w={14}
            h={14}
            borderRadius="2xl"
            bg="brand.subtle"
            color="brand.fg"
            align="center"
            justify="center"
          >
            <LuWebhook size={28} />
          </Flex>
          <Stack gap={2} align="center" maxW="lg">
            <Text fontSize="lg" fontWeight="semibold">
              {t('networks.edit.webhooks.empty.title')}
            </Text>
            <Text color="fg.muted" fontSize="sm">
              {t('networks.edit.webhooks.empty.description')}
            </Text>
          </Stack>
          {/* Single CTA: no public webhook docs page exists yet, and a dead
              "Lire la documentation" link would be worse than none. */}
          <Button asChild colorPalette="brand" borderRadius="full">
            <Link
              to={generatePath(NetworksRoutes.SettingsWebhookNew, { slug })}
            >
              <LuPlus />
              {t('networks.edit.webhooks.actions.create')}
            </Link>
          </Button>
        </Stack>
        <SimpleGrid columns={{ base: 1, md: 3 }}>
          {GUARANTEES.map(({ icon: Icon, key, bg, fg }, index) => (
            <Stack
              key={key}
              gap={1.5}
              px={6}
              py={5}
              borderLeftWidth={{ base: 0, md: index > 0 ? '1px' : 0 }}
              borderTopWidth={{ base: index > 0 ? '1px' : 0, md: 0 }}
            >
              <Flex
                w={9}
                h={9}
                borderRadius="lg"
                bg={bg}
                color={fg}
                align="center"
                justify="center"
              >
                <Icon size={17} />
              </Flex>
              <Text fontWeight="semibold" fontSize="sm" mt={1.5}>
                {t(`networks.edit.webhooks.empty.${key}.title`)}
              </Text>
              <Text color="fg.muted" fontSize="sm">
                {t(`networks.edit.webhooks.empty.${key}.description`)}
              </Text>
            </Stack>
          ))}
        </SimpleGrid>
      </Card.Body>
    </Card.Root>
  )
}
