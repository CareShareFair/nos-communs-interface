/**
 * Nos Communs (15 décembre 2026) : avant de créer un contrat, dire ce qui y figurera.
 */
import { Button, Dialog, Portal, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

export function AvertissementContratDialog({
  open,
  enCours,
  onClose,
  onConfirm,
}: {
  open: boolean
  enCours: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
}) {
  const { t } = useTranslation()
  return (
    <Dialog.Root
      placement="center"
      role="alertdialog"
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
                {t('nosCommuns.documents.avertissement.titre')}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Text mb={2}>{t('nosCommuns.documents.avertissement.texte')}</Text>
              <Text fontSize="sm" color="fg.muted">
                {t('nosCommuns.documents.avertissement.signature')}
              </Text>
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
              <Button
                colorPalette="brand"
                size="lg"
                w={{ base: 'full', sm: 'auto' }}
                loading={enCours}
                onClick={() => void onConfirm()}
              >
                {t('nosCommuns.documents.contrat.creer')}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
