/**
 * Nos Communs (15 décembre 2026) : signer le contrat dans le site.
 *
 * Le nom vient du compte (non modifiable ici). Avant la toute première signature d'un compte,
 * un code à 6 chiffres est envoyé par e-mail et tapé ici : il prouve que la personne lit bien
 * la boîte de son compte. Ensuite, un clic suffit.
 */
import { useMutation } from '@apollo/client/react'
import { Button, Dialog, Input, Link, Portal, Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'

import { NOS_COMMUNS_ENVOYER_CODE, NOS_COMMUNS_SIGNER } from './documentsGql'
import { codeErreur } from './etatDocuments'

export function SignatureDialog({
  open,
  bookingIri,
  needsEmailCode,
  contratUrl,
  onClose,
  onSigned,
}: {
  open: boolean
  bookingIri: string
  needsEmailCode: boolean
  contratUrl: string | null
  onClose: () => void
  onSigned: () => void | Promise<void>
}) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const nom = [user?.firstname, user?.lastname].filter(Boolean).join(' ')
  const [envoyer, { loading: envoi }] = useMutation(NOS_COMMUNS_ENVOYER_CODE)
  const [signer, { loading: signature }] = useMutation(NOS_COMMUNS_SIGNER)
  const [codeEnvoye, setCodeEnvoye] = useState(false)
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)

  const envoyerCode = async () => {
    setErreur(null)
    try {
      await envoyer({ variables: { id: bookingIri } })
      setCodeEnvoye(true)
    } catch (e) {
      setErreur(codeErreur(e))
    }
  }

  const signerContrat = async () => {
    setErreur(null)
    try {
      await signer({
        variables: { id: bookingIri, code: needsEmailCode ? code : null },
      })
      await onSigned()
    } catch (e) {
      setErreur(codeErreur(e))
    }
  }

  const codeAttendu = needsEmailCode && !codeEnvoye
  const codeValide = /^\d{6}$/.test(code.replace(/\s/g, ''))

  return (
    <Dialog.Root
      placement="center"
      open={open}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content mx={4}>
            <Dialog.Header>
              <Dialog.Title>
                {t('nosCommuns.documents.signature.titre')}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap={3}>
                <Text>
                  {t('nosCommuns.documents.signature.engagement', { nom })}
                </Text>
                {contratUrl ? (
                  <Link
                    href={contratUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    textDecoration="underline"
                  >
                    {t('nosCommuns.documents.signature.relire')}
                  </Link>
                ) : null}
                {needsEmailCode ? (
                  codeEnvoye ? (
                    <Stack gap={1}>
                      <Text fontSize="sm">
                        {t('nosCommuns.documents.signature.codeEnvoye')}
                      </Text>
                      <Input
                        aria-label={t('nosCommuns.documents.signature.codeLibelle')}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={7}
                        size="lg"
                        fontSize="2xl"
                        letterSpacing="0.3em"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                      />
                      <Button
                        variant="plain"
                        size="sm"
                        alignSelf="flex-start"
                        loading={envoi}
                        onClick={() => void envoyerCode()}
                      >
                        {t('nosCommuns.documents.signature.renvoyer')}
                      </Button>
                    </Stack>
                  ) : (
                    <Text fontSize="sm">
                      {t('nosCommuns.documents.signature.premiereFois')}
                    </Text>
                  )
                ) : null}
                {erreur ? (
                  <Text color="fg.error" role="alert">
                    {t(`nosCommuns.documents.erreurs.${erreur}`)}
                  </Text>
                ) : null}
              </Stack>
            </Dialog.Body>
            <Dialog.Footer flexDirection={{ base: 'column', sm: 'row' }}>
              <Button
                variant="outline"
                size="lg"
                w={{ base: 'full', sm: 'auto' }}
                onClick={onClose}
              >
                {t('nosCommuns.documents.annuler')}
              </Button>
              {codeAttendu ? (
                <Button
                  colorPalette="brand"
                  size="lg"
                  w={{ base: 'full', sm: 'auto' }}
                  loading={envoi}
                  onClick={() => void envoyerCode()}
                >
                  {t('nosCommuns.documents.signature.recevoirCode')}
                </Button>
              ) : (
                <Button
                  colorPalette="brand"
                  size="lg"
                  w={{ base: 'full', sm: 'auto' }}
                  loading={signature}
                  disabled={needsEmailCode && !codeValide}
                  onClick={() => void signerContrat()}
                >
                  {t('nosCommuns.documents.signature.bouton')}
                </Button>
              )}
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
