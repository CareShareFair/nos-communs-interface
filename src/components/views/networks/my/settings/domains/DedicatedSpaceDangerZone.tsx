import { useMutation } from '@apollo/client/react'
import {
  Box,
  Button,
  Card,
  Field,
  Flex,
  Heading,
  Input,
  List,
  Stack,
  Text,
} from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuGlobe, LuSearch, LuTriangleAlert, LuUsers } from 'react-icons/lu'

import { toaster } from '@/components/ui/toaster'
import { platformFrontUrl } from '@/config/env'
import { DeactivateDedicatedSpaceDocument } from '@/graphql/api/generated'

/**
 * Closing the space is as self-service as opening it, and demands the same ceremony —
 * because what it publishes is not less sensitive than what activation hides: the
 * network's catalogue and communities return to the shared platform, and every dedicated
 * address (the custom domain included) stops serving.
 *
 * The host the owner is standing on stops existing during the call, so on success the
 * session is carried back to the shared platform — a destination that can only come from
 * build-time configuration, never from window.location.
 *
 * Folded until asked for. It used to sit open between the addresses and the visual identity,
 * so every visit to this screen crossed a red panel and a confirmation field on the way to
 * choosing a colour. Opening it is one click; what it then asks for has not been softened.
 */
export const DedicatedSpaceDangerZone = ({
  networkIri,
  slug,
}: {
  networkIri: string
  slug: string
}) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [confirmation, setConfirmation] = useState('')

  const [deactivate, { loading }] = useMutation(
    DeactivateDedicatedSpaceDocument,
    {
      onCompleted: () => {
        const platform = platformFrontUrl()
        window.location.assign(
          platform ? `${platform}/n/${slug}/settings/white-label` : '/'
        )
      },
      onError: (mutationError) =>
        toaster.create({ type: 'error', title: mutationError.message }),
    }
  )

  const points = [
    t('networks.settings.domains.deactivation.pointRepublish'),
    t('networks.settings.domains.deactivation.pointAddresses'),
    t('networks.settings.domains.deactivation.pointMembers'),
  ]
  const icons = [<LuSearch key="s" />, <LuGlobe key="g" />, <LuUsers key="u" />]

  if (!open) {
    return (
      <Card.Root rounded="2xl">
        <Card.Body>
          <Flex align="center" gap={3} wrap="wrap">
            <Flex
              w="30px"
              h="30px"
              rounded="lg"
              bg="red.subtle"
              color="red.fg"
              align="center"
              justify="center"
              flexShrink={0}
            >
              <LuTriangleAlert size={15} />
            </Flex>
            <Box flex="1" minW="12rem">
              <Text textStyle="sm" fontWeight="bold">
                {t('networks.settings.domains.deactivation.title')}
              </Text>
              <Text textStyle="xs" color="fg.subtle">
                {t('networks.settings.domains.deactivation.summary')}
              </Text>
            </Box>
            <Button
              colorPalette="red"
              variant="outline"
              size="sm"
              onClick={() => setOpen(true)}
            >
              {t('networks.settings.domains.deactivation.submit')}
            </Button>
          </Flex>
        </Card.Body>
      </Card.Root>
    )
  }

  return (
    <Card.Root rounded="2xl" borderColor="red.muted">
      <Card.Body>
        <Stack gap={5}>
          <Stack gap={1}>
            <Heading size="sm" color="red.fg">
              {t('networks.settings.domains.deactivation.title')}
            </Heading>
            <Text color="fg.muted" textStyle="sm">
              {t('networks.settings.domains.deactivation.lead')}
            </Text>
          </Stack>

          <List.Root gap={2} variant="plain">
            {points.map((point, index) => (
              <List.Item key={index} alignItems="flex-start" gap={2}>
                <List.Indicator color="red.fg" mt={1}>
                  {icons[index]}
                </List.Indicator>
                <Text textStyle="sm">{point}</Text>
              </List.Item>
            ))}
          </List.Root>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (confirmation === slug) {
                void deactivate({
                  variables: { id: networkIri, confirmation },
                })
              }
            }}
          >
            <Field.Root>
              <Field.Label>
                {t('networks.settings.domains.deactivation.confirmLabel', {
                  slug,
                })}
              </Field.Label>
              <Flex w="full" gap={2} wrap="wrap">
                <Input
                  flex="1"
                  minW="16rem"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  placeholder={slug}
                  fontFamily="mono"
                />
                <Button
                  type="submit"
                  colorPalette="red"
                  variant="outline"
                  loading={loading}
                  disabled={confirmation !== slug}
                >
                  {t('networks.settings.domains.deactivation.submit')}
                </Button>
              </Flex>
            </Field.Root>
          </form>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
