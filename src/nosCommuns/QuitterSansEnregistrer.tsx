/*
 * Nos Communs (14 décembre 2026), étude parcours, lot B : Christine remplit la fiche d'un objet,
 * touche un lien (« Accueil », « Ajouter »…) et perd sans le savoir ce qu'elle a saisi. Tant
 * que le formulaire a des modifications non enregistrées, quitter la page demande confirmation :
 * fenêtre du site pour un lien du site (et pour un changement d'étape qui perdrait les prix),
 * message du navigateur pour une fermeture ou un rechargement. Le bouton « précédent » du
 * navigateur et le geste retour du téléphone ne sont pas interceptés (limite connue, comme
 * l'éditeur de contrats dont la garde est reprise).
 */
import { Button, Dialog, Portal } from '@chakra-ui/react'
import { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { UnsavedChangesGuard } from '@/components/views/contracts/templates/editor/UnsavedChangesGuard'
import { useNavigate } from '@/routing'

export const useQuitterSansEnregistrer = ({
  modifie,
  onQuitter,
}: {
  modifie: boolean
  /** Appelé quand la personne choisit de quitter (p. ex. effacer le brouillon). */
  onQuitter?: () => void
}) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [suite, setSuite] = useState<(() => void) | null>(null)
  // « quitter » : on quitte la page ; « etape » : on change d'étape et seuls les prix sont perdus.
  const [cas, setCas] = useState<'quitter' | 'etape'>('quitter')
  const onQuitterRef = useRef(onQuitter)
  onQuitterRef.current = onQuitter

  /** Demande confirmation avant `action` ; la fait tout de suite si rien n'est à perdre. */
  const demander = useCallback(
    (
      action: () => void,
      aPerdre: boolean = modifie,
      nouveauCas: 'quitter' | 'etape' = 'quitter'
    ) => {
      if (!aPerdre) {
        action()
        return
      }
      setCas(nouveauCas)
      setSuite(() => action)
    },
    [modifie]
  )
  const textes = `nosCommuns.formulaireObjet.${cas === 'etape' ? 'etape' : 'quitter'}`

  const element = (
    <>
      <UnsavedChangesGuard
        dirty={modifie}
        onLeaveRequest={(vers) => {
          setCas('quitter')
          setSuite(() => () => navigate(vers))
        }}
      />
      <Dialog.Root
        placement="center"
        role="alertdialog"
        open={suite !== null}
        onOpenChange={(details) => {
          if (!details.open) setSuite(null)
        }}
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content mx={4}>
              <Dialog.Header>
                <Dialog.Title>{t(`${textes}.title`)}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Dialog.Description>
                  {t(`${textes}.description`)}
                </Dialog.Description>
              </Dialog.Body>
              <Dialog.Footer flexWrap="wrap" gap={2}>
                <Button colorPalette="brand" onClick={() => setSuite(null)}>
                  {t(`${textes}.stay`)}
                </Button>
                <Button
                  variant="outline"
                  colorPalette="red"
                  onClick={() => {
                    const action = suite
                    setSuite(null)
                    if (cas === 'quitter') onQuitterRef.current?.()
                    action?.()
                  }}
                >
                  {t(`${textes}.leave`)}
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  )

  return { element, demander }
}
