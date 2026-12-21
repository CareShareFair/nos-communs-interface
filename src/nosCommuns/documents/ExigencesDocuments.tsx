'use client'

/**
 * Nos Communs (15 décembre 2026) : « Contrat et récapitulatif ». Deux interrupteurs,
 * « Contrat signé obligatoire » et « Récapitulatif obligatoire », au niveau d'un réseau, d'une
 * communauté ou d'un membre (pour ses propres objets). « Obligatoire » à un niveau l'emporte
 * sur « facultatif » ailleurs : la phrase d'aide le dit à chaque niveau.
 *
 * Requêtes écrites à la main (le schéma généré n'est pas régénéré depuis ce poste). L'API lit
 * les valeurs sous la forme « Optional » / « Required » et accepte les deux écritures.
 */
import { gql, type TypedDocumentNode } from '@apollo/client'
import { useMutation, useQuery } from '@apollo/client/react'
import { Skeleton, Stack, Text } from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSignature } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { ToggleForm } from '@/components/atoms/Form/ToggleForm'
import { Button } from '@/components/ui/button'
import { SettingsCard } from '@/components/ui/settings-card'

export type Exigence = 'Optional' | 'Required'

type Exigences = {
  contractRequirement?: Exigence | null
  recapRequirement?: Exigence | null
}

export type NiveauExigences = 'network' | 'community' | 'member'

const LIRE_RESEAU: TypedDocumentNode<
  { network?: ({ id: string } & Exigences) | null },
  { id: string }
> = gql`
  query nosCommunsExigencesReseau($id: ID!) {
    network(id: $id) {
      id
      contractRequirement
      recapRequirement
    }
  }
`

const ENREGISTRER_RESEAU: TypedDocumentNode<
  unknown,
  { id: string; contractRequirement: Exigence; recapRequirement: Exigence }
> = gql`
  mutation nosCommunsExigencesReseauEnregistrer(
    $id: ID!
    $contractRequirement: String
    $recapRequirement: String
  ) {
    updateDocumentRequirementsNetwork(
      input: {
        id: $id
        contractRequirement: $contractRequirement
        recapRequirement: $recapRequirement
      }
    ) {
      network {
        id
        contractRequirement
        recapRequirement
      }
    }
  }
`

const LIRE_COMMUNAUTE: TypedDocumentNode<
  { circle?: ({ id: string } & Exigences) | null },
  { id: string }
> = gql`
  query nosCommunsExigencesCommunaute($id: ID!) {
    circle(id: $id) {
      id
      contractRequirement
      recapRequirement
    }
  }
`

const ENREGISTRER_COMMUNAUTE: TypedDocumentNode<
  unknown,
  { id: string; contractRequirement: Exigence; recapRequirement: Exigence }
> = gql`
  mutation nosCommunsExigencesCommunauteEnregistrer(
    $id: ID!
    $contractRequirement: String
    $recapRequirement: String
  ) {
    updateBookingDocumentSettingsCircle(
      input: {
        id: $id
        contractRequirement: $contractRequirement
        recapRequirement: $recapRequirement
      }
    ) {
      circle {
        id
        contractRequirement
        recapRequirement
      }
    }
  }
`

const LIRE_MEMBRE: TypedDocumentNode<
  {
    user?: {
      id: string
      settings?: ({ id: string } & Exigences) | null
    } | null
  },
  { id: string }
> = gql`
  query nosCommunsExigencesMembre($id: ID!) {
    user(id: $id) {
      id
      settings {
        id
        contractRequirement
        recapRequirement
      }
    }
  }
`

const ENREGISTRER_MEMBRE: TypedDocumentNode<
  unknown,
  {
    id: string
    settingsId: string
    contractRequirement: Exigence
    recapRequirement: Exigence
  }
> = gql`
  mutation nosCommunsExigencesMembreEnregistrer(
    $id: ID!
    $settingsId: ID!
    $contractRequirement: DocumentRequirement
    $recapRequirement: DocumentRequirement
  ) {
    updateUser(
      input: {
        id: $id
        settings: {
          id: $settingsId
          contractRequirement: $contractRequirement
          recapRequirement: $recapRequirement
        }
      }
    ) {
      user {
        id
        settings {
          id
          contractRequirement
          recapRequirement
        }
      }
    }
  }
`

const estObligatoire = (valeur?: Exigence | null) =>
  String(valeur ?? '').toLowerCase() === 'required'

const versExigence = (obligatoire: boolean): Exigence =>
  obligatoire ? 'Required' : 'Optional'

/** Lit et enregistre les exigences d'un niveau. */
function useExigences(niveau: NiveauExigences, id: string) {
  const reseau = useQuery(LIRE_RESEAU, {
    variables: { id },
    skip: niveau !== 'network',
  })
  const communaute = useQuery(LIRE_COMMUNAUTE, {
    variables: { id },
    skip: niveau !== 'community',
  })
  const membre = useQuery(LIRE_MEMBRE, {
    variables: { id },
    skip: niveau !== 'member',
  })
  const [enregistrerReseau] = useMutation(ENREGISTRER_RESEAU)
  const [enregistrerCommunaute] = useMutation(ENREGISTRER_COMMUNAUTE)
  const [enregistrerMembre] = useMutation(ENREGISTRER_MEMBRE)

  const requete =
    niveau === 'network' ? reseau : niveau === 'community' ? communaute : membre
  const valeurs: Exigences | null | undefined =
    niveau === 'network'
      ? reseau.data?.network
      : niveau === 'community'
        ? communaute.data?.circle
        : membre.data?.user?.settings

  const enregistrer = async (contrat: boolean, recap: boolean) => {
    const exigences = {
      contractRequirement: versExigence(contrat),
      recapRequirement: versExigence(recap),
    }
    if (niveau === 'network') {
      await enregistrerReseau({ variables: { id, ...exigences } })
    } else if (niveau === 'community') {
      await enregistrerCommunaute({ variables: { id, ...exigences } })
    } else {
      const settingsId = membre.data?.user?.settings?.id
      if (!settingsId) throw new Error('settings manquants')
      await enregistrerMembre({ variables: { id, settingsId, ...exigences } })
    }
  }

  return {
    chargement: requete.loading,
    erreur: requete.error,
    valeurs,
    enregistrer,
  }
}

/**
 * Carte « Contrat et récapitulatif » d'un niveau. `id` est l'IRI du réseau
 * (`/networks/<slug>`), de la communauté (`/circles/<slug>`) ou du membre (`/users/<slug>`).
 */
export const ExigencesDocuments = ({
  niveau,
  id,
}: {
  niveau: NiveauExigences
  id: string
}) => {
  const { t } = useTranslation()
  const { chargement, erreur, valeurs, enregistrer } = useExigences(niveau, id)

  return (
    <SettingsCard
      icon={LuSignature}
      title={t('nosCommuns.documents.reglages.titre')}
      description={t(`nosCommuns.documents.reglages.intro.${niveau}`)}
    >
      {erreur ? (
        <Text color="fg.error">{t('global:error')}</Text>
      ) : chargement || !valeurs ? (
        <Stack gap="2">
          <Skeleton height="10" />
          <Skeleton height="10" />
        </Stack>
      ) : (
        <FormulaireExigences
          // Les interrupteurs ne lisent leur valeur qu'au premier affichage.
          key={`${valeurs.contractRequirement}-${valeurs.recapRequirement}`}
          contrat={estObligatoire(valeurs.contractRequirement)}
          recap={estObligatoire(valeurs.recapRequirement)}
          onEnregistrer={async (contrat, recap) => {
            try {
              await enregistrer(contrat, recap)
              toast.success(t('nosCommuns.documents.reglages.enregistre'))
            } catch {
              toast.error(t('nosCommuns.documents.reglages.erreur'))
            }
          }}
        />
      )}
    </SettingsCard>
  )
}

const FormulaireExigences = ({
  contrat: contratInitial,
  recap: recapInitial,
  onEnregistrer,
}: {
  contrat: boolean
  recap: boolean
  onEnregistrer: (contrat: boolean, recap: boolean) => Promise<void>
}) => {
  const { t } = useTranslation()
  const [contrat, setContrat] = useState(contratInitial)
  const [recap, setRecap] = useState(recapInitial)
  const [envoi, setEnvoi] = useState(false)
  const modifie = contrat !== contratInitial || recap !== recapInitial

  return (
    <Stack gap={6}>
      <ToggleForm
        title={t('nosCommuns.documents.reglages.contrat.titre')}
        description={t('nosCommuns.documents.reglages.contrat.aide')}
        checked={contrat}
        onCheckedChange={setContrat}
      />
      <ToggleForm
        title={t('nosCommuns.documents.reglages.recap.titre')}
        description={t('nosCommuns.documents.reglages.recap.aide')}
        checked={recap}
        onCheckedChange={setRecap}
      />
      <Text textStyle="sm" color="fg.muted">
        {t('nosCommuns.documents.reglages.priorite')}
      </Text>
      <div>
        <Button
          fontFamily="heading"
          loading={envoi}
          disabled={!modifie}
          onClick={async () => {
            setEnvoi(true)
            try {
              await onEnregistrer(contrat, recap)
            } finally {
              setEnvoi(false)
            }
          }}
        >
          {t('global:save')}
        </Button>
      </div>
    </Stack>
  )
}
