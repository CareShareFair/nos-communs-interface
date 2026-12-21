import { Group, useBreakpointValue } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa'

import { Button, ButtonProps } from '@/components/ui/button'

type ItemNav = ButtonProps & { title?: string }

export const PrevNextNav = ({
  prev,
  next,
  empilerSurTelephone = false,
}: {
  prev?: ItemNav
  next?: ItemNav
  /**
   * Nos Communs : sur un petit écran, les deux boutons sont l'un sous l'autre,
   * pleine largeur, le bouton principal en haut (titres longs, ex.
   * « Terminer mon inscription », qui débordaient côte à côte).
   */
  empilerSurTelephone?: boolean
}) => {
  const petitEcran = useBreakpointValue({ base: true, sm: false }) ?? false
  const empile = empilerSurTelephone && petitEcran
  const baseButtonProps: ButtonProps = {
    size: { base: 'lg', md: 'xl' },
    alignSelf: { base: 'stretch', sm: 'start' },
  }

  const { t } = useTranslation()
  // Nos Communs (lot A) : les boutons disent ce qu'ils font (« Retour »,
  // « Continuer ») au lieu d'une simple flèche, sauf titre fourni par l'appelant.
  const { title: prevTitle = t('nosCommuns.navigation.retour'), ...prevProps } =
    prev || {}
  const {
    title: nextTitle = t('nosCommuns.navigation.continuer'),
    ...nextProps
  } = next || {}

  return (
    // Nos Communs (audit d'affichage) : deux boutons séparés, « Retour » discret (contour) et
    // le bouton principal plein ; ils ne se ressemblent plus (risque de clic sur le mauvais).
    <Group
      attached={false}
      gap="3"
      {...(empile && {
        flexDirection: 'column-reverse',
        w: 'full',
        gap: '2',
      })}
    >
      {(prev && (
        <Button {...baseButtonProps} variant="outline" {...prevProps}>
          <FaChevronLeft />
          {prevTitle && prevTitle}
        </Button>
      )) || (
        <Button {...baseButtonProps} variant="outline" disabled={true}>
          <FaChevronLeft />
        </Button>
      )}
      {(next && (
        <Button
          {...baseButtonProps}
          colorPalette="brand"
          variant="solid"
          {...nextProps}
        >
          {nextTitle && nextTitle}
          <FaChevronRight />
        </Button>
      )) || (
        <Button {...baseButtonProps} disabled={true}>
          {t('nosCommuns.navigation.continuer')}
          <FaChevronRight />
        </Button>
      )}
    </Group>
  )
}
