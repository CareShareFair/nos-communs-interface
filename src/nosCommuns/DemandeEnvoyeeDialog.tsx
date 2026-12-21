/**
 * Nos Communs : écran « Demande envoyée » après une demande d'emprunt.
 *
 * Avant, la confirmation n'était qu'un bandeau de quelques secondes : une personne
 * qui lit lentement (persona Christian, 70 ans) ne savait pas si sa demande était
 * partie ni ce qui allait se passer ensuite. Cette fenêtre reste ouverte jusqu'à
 * ce qu'on la ferme, rappelle la demande (carte de la réservation), explique la
 * suite et propose de suivre la demande.
 */
import { Button, Dialog, Portal, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { BookingCard } from '@/components/molecules/Cards/BookingCard/BookingCard'
import type { BookingTable__MaterialBookingFragment } from '@/graphql/api/generated'
import { useContextualPath } from '@/hooks/useContextualPath'
import { Link } from '@/routing'
import { useConfettiOnMount } from '@/utils/confetti/useConfettiOnMount'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

export type DemandeEnvoyee = {
  booking: BookingTable__MaterialBookingFragment
  titre: string
  texte?: string
  /** Réservation confirmée tout de suite (gestionnaire de l'objet) : pas d'attente. */
  confirmee: boolean
  datePeriodOverride?: string
}

const Confettis = () => {
  useConfettiOnMount(true)
  return null
}

export const DemandeEnvoyeeDialog = ({
  demande,
  onClose,
}: {
  demande: DemandeEnvoyee | undefined
  onClose: () => void
}) => {
  const { t } = useTranslation()
  const { generateContextualPath } = useContextualPath()

  const cheminDemande = demande
    ? generateContextualPath('bookingShow', {
        id: extractIdFromIri(demande.booking.id),
      })
    : ''

  return (
    <Dialog.Root
      placement="center"
      size={{ base: 'full', md: 'md' }}
      open={Boolean(demande)}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            {demande ? (
              <>
                <Confettis />
                <Dialog.Header>
                  <Dialog.Title fontSize="xl">{demande.titre}</Dialog.Title>
                </Dialog.Header>
                <Dialog.Body>
                  <Stack gap={4}>
                    {demande.texte ? (
                      <Text fontSize="md" whiteSpace="pre-line">
                        {demande.texte}
                      </Text>
                    ) : null}
                    <BookingCard
                      booking={demande.booking}
                      datePeriodOverride={demande.datePeriodOverride}
                    />
                    <Text fontSize="md" color="fg.muted">
                      {demande.confirmee
                        ? t('nosCommuns.demandeEnvoyee.suiteConfirmee')
                        : t('nosCommuns.demandeEnvoyee.suite')}
                    </Text>
                  </Stack>
                </Dialog.Body>
                <Dialog.Footer flexDirection={{ base: 'column', sm: 'row' }}>
                  <Button
                    variant="outline"
                    size="lg"
                    w={{ base: 'full', sm: 'auto' }}
                    onClick={onClose}
                  >
                    {t('nosCommuns.demandeEnvoyee.fermer')}
                  </Button>
                  <Button
                    asChild
                    colorPalette="brand"
                    size="lg"
                    w={{ base: 'full', sm: 'auto' }}
                  >
                    <Link to={cheminDemande} onClick={onClose}>
                      {t('nosCommuns.demandeEnvoyee.voir')}
                    </Link>
                  </Button>
                </Dialog.Footer>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
