import { useMutation } from '@apollo/client/react'
import { Box, Stack, Text, Textarea } from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Alert } from '@/components/ui/alert'
import { toaster } from '@/components/ui/toaster'
import { UpdateNetworkBrandingDocument } from '@/graphql/api/generated'

/**
 * The escape hatch, and it is meant to look like one.
 *
 * The swatches and the five marks cover what most networks want. This covers the rest — a
 * font, a radius, a variable the brand ramp does not expose, one stubborn component — without
 * anyone having to ship a release for a customer's border colour.
 *
 * Saved on blur like every other field here, and applied only inside the network's own space:
 * on the shared platform there is nothing of theirs to style.
 */
export const NetworkCustomCssSettings = ({
  networkIri,
  initialCss,
  onSaved,
}: {
  networkIri: string
  initialCss: string
  onSaved: () => void
}) => {
  const { t } = useTranslation()
  const [css, setCss] = useState(initialCss)

  const [update, { loading }] = useMutation(UpdateNetworkBrandingDocument, {
    onCompleted: () => onSaved(),
    onError: (error) => toaster.create({ type: 'error', title: error.message }),
  })

  return (
    <Stack gap={3}>
      <Alert status="info" title="">
        {t('networks.settings.branding.css.note')}
      </Alert>

      <Textarea
        value={css}
        onChange={(event) => setCss(event.target.value)}
        onBlur={() => {
          const next = css.trim()

          if (next === initialCss.trim()) {
            return
          }

          void update({
            variables: {
              input: { id: networkIri, customCss: next === '' ? null : next },
            },
          })
        }}
        disabled={loading}
        placeholder={':root {\n  --communo-brand-500: #7C5CFF;\n}'}
        fontFamily="mono"
        fontSize="13px"
        rows={12}
        rounded="xl"
        spellCheck={false}
      />

      <Box>
        <Text textStyle="xs" color="fg.subtle">
          {t('networks.settings.branding.css.help')}
        </Text>
      </Box>
    </Stack>
  )
}
