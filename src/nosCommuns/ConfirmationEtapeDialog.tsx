/**
 * Nos Communs (étude parcours, lot A) : demander « Êtes-vous sûr ? » avant
 * « Matériel remis » et « Confirmer le retour » quand aucune liste de contrôle
 * ne le fait déjà. Ces deux boutons faisaient avancer le prêt d'un seul toucher,
 * sans retour possible : un toucher par erreur sur téléphone suffisait.
 */
import { Button, Dialog, Portal, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

export type EtapeAConfirmer = 'remise' | 'retour'

export const ConfirmationEtapeDialog = ({
  etape,
  onConfirm,
  onClose,
}: {
  etape: EtapeAConfirmer | null
  onConfirm: () => void
  onClose: () => void
}) => {
  const { t } = useTranslation()
  const cle = `nosCommuns.confirmationEtape.${etape ?? 'remise'}`

  return (
    <Dialog.Root
      placement="center"
      role="alertdialog"
      open={etape !== null}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content mx={4}>
            <Dialog.Header>
              <Dialog.Title>{t(`${cle}.titre`)}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Text>{t(`${cle}.texte`)}</Text>
            </Dialog.Body>
            <Dialog.Footer flexDirection={{ base: 'column', sm: 'row' }}>
              <Button
                variant="outline"
                size="lg"
                w={{ base: 'full', sm: 'auto' }}
                onClick={onClose}
              >
                {t('nosCommuns.confirmationEtape.pasEncore')}
              </Button>
              <Button
                colorPalette="brand"
                size="lg"
                w={{ base: 'full', sm: 'auto' }}
                onClick={onConfirm}
              >
                {t(`${cle}.oui`)}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
