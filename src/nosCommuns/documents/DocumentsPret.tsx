/**
 * Nos Communs (15 décembre 2026) : les documents d'un prêt, d'un don ou d'une vente, dans
 * l'onglet « Documents & prix ».
 *
 *  - Le contrat se crée d'un clic par l'une des deux parties (« Créer le contrat (à signer) »),
 *    après un avertissement : noms, prénoms et adresses y figurent, jamais d'e-mail.
 *  - Chacun le signe dans le site (« Je signe ») ; avant sa toute première signature, un code
 *    à 6 chiffres est envoyé par e-mail.
 *  - Le récapitulatif (sans signature) se crée d'un clic, ou tout seul à l'acceptation quand
 *    il est obligatoire.
 *  - Quand le réseau, la communauté ou la personne qui prête demande un contrat signé, une
 *    mention le dit, et l'objet ne peut être marqué « remis » qu'une fois signé des deux côtés.
 *
 * Aucune erreur technique n'est jamais affichée : seulement des phrases simples.
 */
import { useMutation, useQuery } from '@apollo/client/react'
import {
  Alert,
  Box,
  Button,
  HStack,
  Link,
  Stack,
  Text,
} from '@chakra-ui/react'
import NextLink from 'next/link'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaFileAlt, FaFileSignature } from 'react-icons/fa'

import { toaster } from '@/components/ui/toaster'

import { AvertissementContratDialog } from './AvertissementContratDialog'
import {
  NOS_COMMUNS_CREER_DOCUMENT,
  NOS_COMMUNS_DOCUMENTS_PRET,
} from './documentsGql'
import {
  codeErreur,
  type EtatDocuments,
  lireEtatDocuments,
  phraseExigence,
} from './etatDocuments'
import { SignatureDialog } from './SignatureDialog'

type Props = {
  bookingIri: string
}

export function DocumentsPret({ bookingIri }: Props) {
  const { t, i18n } = useTranslation()
  const { data, refetch } = useQuery(NOS_COMMUNS_DOCUMENTS_PRET, {
    variables: { id: bookingIri },
    fetchPolicy: 'cache-and-network',
  })
  const [creer, { loading: creation }] = useMutation(
    NOS_COMMUNS_CREER_DOCUMENT
  )
  const [avertissementOuvert, setAvertissementOuvert] = useState(false)
  const [signatureOuverte, setSignatureOuverte] = useState(false)

  const booking = data?.materialBooking
  const etat = lireEtatDocuments(booking?.nosCommunsDocuments)
  if (!booking || !etat) return null

  const contrat = booking.contract
  const date = (iso: string | null | undefined) =>
    iso
      ? new Date(iso).toLocaleString(i18n.language, {
          dateStyle: 'long',
          timeStyle: 'short',
        })
      : ''

  const creerDocument = async (kind: 'contract' | 'recap') => {
    try {
      await creer({ variables: { id: bookingIri, kind } })
      await refetch()
      toaster.create({
        type: 'success',
        title: t(`nosCommuns.documents.cree.${kind}`),
      })
    } catch (erreur) {
      toaster.create({
        type: 'error',
        title: t(`nosCommuns.documents.erreurs.${codeErreur(erreur)}`),
      })
    }
  }

  const exigenceContrat = phraseExigence(etat.requirements.contract, 'contrat')
  const exigenceRecap = phraseExigence(etat.requirements.recap, 'recapitulatif')
  const type = etat.kind

  return (
    <Stack gap={3} data-testid="nos-communs-documents">
      {exigenceContrat ? (
        <Alert.Root status="info" borderRadius="lg">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>
              {t(exigenceContrat.cle, { nom: exigenceContrat.nom })}
              {etat.blocksHandover && etat.viewer.side === 'owner'
                ? ` ${t(`nosCommuns.documents.remiseBloquee.${type}`)}`
                : ''}
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      ) : null}

      {/* Le contrat */}
      <Box borderWidth="1px" borderRadius="xl" p={4}>
        <HStack gap={2} mb={2}>
          <FaFileSignature aria-hidden />
          <Text fontWeight="semibold">
            {t(`nosCommuns.documents.contrat.titre.${type}`)}
          </Text>
        </HStack>

        {etat.contract?.outdated ? (
          <Text fontSize="sm" mb={3} color="fg.warning">
            {t('nosCommuns.documents.contrat.perime')}
          </Text>
        ) : null}

        {etat.contract && !etat.contract.outdated ? (
          <Stack gap={2}>
            <Text fontSize="sm" color="fg.muted">
              {t('nosCommuns.documents.creeLe', {
                date: date(etat.contract.createdAt),
              })}
            </Text>
            <LigneSignature
              libelle={t(`nosCommuns.documents.cote.owner.${type}`)}
              signature={etat.contract.owner}
              date={date}
            />
            <LigneSignature
              libelle={t(`nosCommuns.documents.cote.borrower.${type}`)}
              signature={etat.contract.borrower}
              date={date}
            />
            <HStack gap={2} wrap="wrap" mt={1}>
              {contrat?.pdfDocument?.contentUrl ? (
                <Button asChild variant="outline" size="md">
                  <a
                    href={contrat.pdfDocument.contentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t('nosCommuns.documents.contrat.ouvrir')}
                  </a>
                </Button>
              ) : null}
              {etat.viewer.canSign ? (
                <Button
                  colorPalette="brand"
                  size="md"
                  onClick={() => setSignatureOuverte(true)}
                >
                  {t('nosCommuns.documents.signature.bouton')}
                </Button>
              ) : null}
              {etat.contract.proofReady && contrat?.proofDocument?.contentUrl ? (
                <Button asChild variant="outline" size="md">
                  <a
                    href={contrat.proofDocument.contentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t('nosCommuns.documents.contrat.justificatif')}
                  </a>
                </Button>
              ) : null}
            </HStack>
            {etat.contract.fullySigned ? (
              <Text fontSize="sm" color="fg.success">
                {t('nosCommuns.documents.contrat.signeDesDeuxCotes')}
              </Text>
            ) : null}
          </Stack>
        ) : null}

        {etat.viewer.canCreateContract ? (
          <AvantCreation
            etat={etat}
            onCreer={() => setAvertissementOuvert(true)}
            creation={creation}
          />
        ) : null}

        {!etat.contract && !etat.viewer.canCreateContract ? (
          <Text fontSize="sm" color="fg.muted">
            {t('nosCommuns.documents.contrat.pasEncore')}
          </Text>
        ) : null}
      </Box>

      {/* Le récapitulatif */}
      <Box borderWidth="1px" borderRadius="xl" p={4}>
        <HStack gap={2} mb={2}>
          <FaFileAlt aria-hidden />
          <Text fontWeight="semibold">
            {t(`nosCommuns.documents.recap.titre.${type}`)}
          </Text>
        </HStack>
        {exigenceRecap ? (
          <Text fontSize="sm" mb={2}>
            {t(exigenceRecap.cle, { nom: exigenceRecap.nom })}
          </Text>
        ) : null}
        {etat.recap && contrat?.recapDocument?.contentUrl ? (
          <Stack gap={2}>
            <Text fontSize="sm" color="fg.muted">
              {t('nosCommuns.documents.creeLe', {
                date: date(etat.recap.createdAt),
              })}
            </Text>
            <Button asChild variant="outline" size="md" alignSelf="flex-start">
              <a
                href={contrat.recapDocument.contentUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('nosCommuns.documents.recap.ouvrir')}
              </a>
            </Button>
          </Stack>
        ) : etat.viewer.canCreateRecap ? (
          <Stack gap={2}>
            <Text fontSize="sm" color="fg.muted">
              {t('nosCommuns.documents.recap.explication')}
            </Text>
            <Button
              variant="outline"
              size="md"
              alignSelf="flex-start"
              loading={creation}
              onClick={() => void creerDocument('recap')}
            >
              {t(`nosCommuns.documents.recap.creer.${type}`)}
            </Button>
          </Stack>
        ) : (
          <Text fontSize="sm" color="fg.muted">
            {t('nosCommuns.documents.recap.pasEncore')}
          </Text>
        )}
      </Box>

      <AvertissementContratDialog
        open={avertissementOuvert}
        enCours={creation}
        onClose={() => setAvertissementOuvert(false)}
        onConfirm={async () => {
          await creerDocument('contract')
          setAvertissementOuvert(false)
        }}
      />

      {etat.viewer.canSign ? (
        <SignatureDialog
          open={signatureOuverte}
          bookingIri={bookingIri}
          needsEmailCode={etat.viewer.needsEmailCode}
          contratUrl={contrat?.pdfDocument?.contentUrl ?? null}
          onClose={() => setSignatureOuverte(false)}
          onSigned={async () => {
            setSignatureOuverte(false)
            await refetch()
          }}
        />
      ) : null}
    </Stack>
  )
}

function LigneSignature({
  libelle,
  signature,
  date,
}: {
  libelle: string
  signature: { name: string; signedAt: string | null } | null
  date: (iso: string | null | undefined) => string
}) {
  const { t } = useTranslation()
  return (
    <Text fontSize="sm">
      <Text as="span" fontWeight="semibold">
        {libelle} :{' '}
      </Text>
      {signature
        ? t('nosCommuns.documents.signature.faite', {
            nom: signature.name,
            date: date(signature.signedAt),
          })
        : t('nosCommuns.documents.signature.attendue')}
    </Text>
  )
}

function AvantCreation({
  etat,
  onCreer,
  creation,
}: {
  etat: EtatDocuments
  onCreer: () => void
  creation: boolean
}) {
  const { t } = useTranslation()
  if (etat.viewer.missingAddress) {
    return (
      <Text fontSize="sm">
        {t('nosCommuns.documents.adresse.manquante')}{' '}
        <Link asChild color="brand.solid" textDecoration="underline">
          <NextLink href="/my/profile">
            {t('nosCommuns.documents.adresse.lien')}
          </NextLink>
        </Link>
      </Text>
    )
  }
  if (etat.viewer.otherPartyMissingAddress) {
    return (
      <Text fontSize="sm" color="fg.muted">
        {t('nosCommuns.documents.adresse.autre')}
      </Text>
    )
  }
  return (
    <Stack gap={2}>
      <Text fontSize="sm" color="fg.muted">
        {t('nosCommuns.documents.contrat.explication')}
      </Text>
      <Button
        colorPalette="brand"
        size="md"
        alignSelf="flex-start"
        loading={creation}
        onClick={onCreer}
      >
        {t('nosCommuns.documents.contrat.creer')}
      </Button>
    </Stack>
  )
}
