import { useMutation } from '@apollo/client/react'
import { Button, Flex, List, Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import { AcceptTermsOfUseDocument } from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'

import { legalLinkComponents } from './LegalLinks'

const POINTS = ['intermediary', 'lender', 'borrower', 'insurance'] as const

/**
 * Non-closeable dialog collecting the acceptance of the terms of use. There are only two ways
 * out: accepting, or signing out. Nothing behind it is reachable meanwhile — that is the
 * point, an acceptance one can dismiss is not one.
 */
export const TermsAcceptanceDialog = () => {
  const { t } = useTranslation()
  const auth = useAuth()
  const { captureEvent } = useTracking()
  const [checked, setChecked] = useState(false)
  const [acceptTerms, { loading }] = useMutation(AcceptTermsOfUseDocument)

  const user = auth.user
  if (!user) {
    return null
  }

  const submit = () => {
    acceptTerms({
      variables: { input: { id: user.id, acceptTerms: true } },
      onCompleted: (result) => {
        if (result.updateUser?.user?.termsAcceptanceRequired !== false) {
          toast.error(t('terms.gate.error'))
          return
        }
        captureEvent('terms_accepted', { source: 'gate' })
        // Re-read the signed-in user: `termsAcceptanceRequired` is now false, which unmounts
        // this dialog. Not `auth.signin`, which would also reset the active context.
        void auth.refreshSession()
      },
      onError: () => {
        toast.error(t('terms.gate.error'))
      },
    })
  }

  return (
    <DialogRoot
      open
      closeOnEscape={false}
      closeOnInteractOutside={false}
      placement="center"
      size="lg"
      scrollBehavior="inside"
      role="alertdialog"
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('terms.gate.title')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Stack gap="5">
            <Text>{t('terms.gate.description')}</Text>
            <List.Root ps="5" gap="2">
              {POINTS.map((point) => (
                <List.Item key={point}>
                  {t(`terms.gate.points.${point}`)}
                </List.Item>
              ))}
            </List.Root>
            <Checkbox
              checked={checked}
              onCheckedChange={(event) => setChecked(event.checked === true)}
              alignItems="flex-start"
            >
              <Trans
                i18nKey="terms.gate.checkbox"
                components={legalLinkComponents}
              />
            </Checkbox>
          </Stack>
        </DialogBody>
        <DialogFooter>
          <Flex gap="3" wrap="wrap" justify="flex-end" w="full">
            <Button
              variant="ghost"
              onClick={() => void auth.signout()}
              disabled={loading}
            >
              {t('terms.gate.logout')}
            </Button>
            <Button
              colorPalette="brand"
              onClick={submit}
              disabled={!checked}
              loading={loading}
            >
              {t('terms.gate.submit')}
            </Button>
          </Flex>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
