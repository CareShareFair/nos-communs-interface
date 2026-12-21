import { useMutation } from '@apollo/client/react'
import {
  Box,
  Field,
  Flex,
  HStack,
  Input,
  Stack,
  Switch,
  Text,
  Textarea,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuSparkles } from 'react-icons/lu'

import { toaster } from '@/components/ui/toaster'
import { UpdateNetworkBrandingDocument } from '@/graphql/api/generated'

import { useBrandDraft } from './brandDraft'

interface EmailBranding {
  name: string
  primaryColor?: string | null
  emailSenderName?: string | null
  emailReplyTo?: string | null
  emailWelcomeMessage?: string | null
  emailSignature?: string | null
  hidePoweredBy: boolean
  emailLogo?: { contentUrl?: string | null } | null
}

/**
 * "E-mails": who the mail is from, and what it says around the message itself.
 *
 * Every field falls back rather than being required — a network that fills none of them still
 * sends perfectly good mail under its own name. That is why each one saves on blur instead of
 * behind a form: they are independent sentences, not a record to complete.
 *
 * What a member receives is previewed by the screen's one pinned panel, not here: the same
 * decision is being made across three sections, and it deserves one picture rather than three
 * small ones.
 */
export const NetworkEmailBrandingSettings = ({
  networkIri,
  branding,
  canHidePoweredBy,
  onSaved,
}: {
  networkIri: string
  branding: EmailBranding
  /** Whether the plan actually carries dropping our mention — the toggle is honest about it. */
  canHidePoweredBy: boolean
  onSaved: () => void
}) => {
  const { t } = useTranslation()

  // The four texts live in the shared draft: the one preview on this screen paints them as
  // they are typed, and it no longer sits inside this section.
  const { senderName, replyTo, welcome, signature, hidePoweredBy, patch } =
    useBrandDraft()
  const setSenderName = (value: string) => patch({ senderName: value })
  const setReplyTo = (value: string) => patch({ replyTo: value })
  const setWelcome = (value: string) => patch({ welcome: value })
  const setSignature = (value: string) => patch({ signature: value })

  const [update] = useMutation(UpdateNetworkBrandingDocument, {
    onCompleted: () => onSaved(),
    onError: (error) => toaster.create({ type: 'error', title: error.message }),
  })

  const save = (input: Record<string, unknown>) =>
    void update({ variables: { input: { id: networkIri, ...input } } })

  /** Saves only when the value actually moved: a blur is not an edit. */
  const saveIfChanged = (
    field: string,
    value: string,
    previous: string | null | undefined
  ) => {
    const next = value.trim()
    if (next !== (previous ?? '')) {
      save({ [field]: next === '' ? null : next })
    }
  }

  return (
    <Stack gap={4}>
      <Field.Root>
        <Field.Label>
          {t('networks.settings.branding.email.senderName')}
        </Field.Label>
        <Input
          value={senderName}
          placeholder={branding.name}
          onChange={(event) => setSenderName(event.target.value)}
          onBlur={() =>
            saveIfChanged(
              'emailSenderName',
              senderName,
              branding.emailSenderName
            )
          }
        />
        <Field.HelperText>
          {t('networks.settings.branding.email.senderNameHelp')}
        </Field.HelperText>
      </Field.Root>

      <Field.Root>
        <Field.Label>
          {t('networks.settings.branding.email.replyTo')}
        </Field.Label>
        <Input
          type="email"
          value={replyTo}
          fontFamily="mono"
          onChange={(event) => setReplyTo(event.target.value)}
          onBlur={() =>
            saveIfChanged('emailReplyTo', replyTo, branding.emailReplyTo)
          }
        />
        <Field.HelperText>
          {t('networks.settings.branding.email.replyToHelp')}
        </Field.HelperText>
      </Field.Root>

      <Field.Root>
        <Field.Label>
          {t('networks.settings.branding.email.welcome')}
        </Field.Label>
        <Textarea
          rows={3}
          resize="none"
          value={welcome}
          onChange={(event) => setWelcome(event.target.value)}
          onBlur={() =>
            saveIfChanged(
              'emailWelcomeMessage',
              welcome,
              branding.emailWelcomeMessage
            )
          }
        />
        <Field.HelperText>
          {t('networks.settings.branding.email.welcomeHelp')}
        </Field.HelperText>
      </Field.Root>

      <Field.Root>
        <Field.Label>
          {t('networks.settings.branding.email.signature')}
        </Field.Label>
        <Textarea
          rows={3}
          resize="none"
          value={signature}
          onChange={(event) => setSignature(event.target.value)}
          onBlur={() =>
            saveIfChanged('emailSignature', signature, branding.emailSignature)
          }
        />
        <Field.HelperText>
          {t('networks.settings.branding.email.signatureHelp')}
        </Field.HelperText>
      </Field.Root>

      <Flex
        align="center"
        gap={3}
        px={3.5}
        py={3}
        rounded="xl"
        bg="bg.subtle"
        borderWidth="1px"
      >
        <Flex
          w="30px"
          h="30px"
          rounded="lg"
          bg="brand.subtle"
          color="brand.fg"
          align="center"
          justify="center"
          flexShrink={0}
        >
          <LuSparkles size={15} />
        </Flex>
        <Box flex="1" minW={0}>
          <Text textStyle="sm" fontWeight="bold">
            {t('networks.settings.branding.email.hidePoweredBy')}
          </Text>
          <Text textStyle="xs" color="fg.subtle">
            {canHidePoweredBy
              ? t('networks.settings.branding.email.hidePoweredByHelp')
              : t('networks.settings.branding.email.hidePoweredByLocked')}
          </Text>
        </Box>
        <Switch.Root
          checked={hidePoweredBy}
          disabled={!canHidePoweredBy}
          onCheckedChange={(details) => {
            patch({ hidePoweredBy: details.checked })
            save({ hidePoweredBy: details.checked })
          }}
        >
          <Switch.HiddenInput />
          <Switch.Control />
        </Switch.Root>
      </Flex>
    </Stack>
  )
}
