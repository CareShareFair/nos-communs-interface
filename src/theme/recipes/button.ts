import { defineRecipe } from '@chakra-ui/react'

export const buttonRecipe = defineRecipe({
  base: {
    borderRadius: 'l3',
    // Nos Communs (audit d'affichage, 17 décembre 2026) : sur un écran tactile, aucun bouton
    // ne descend sous 36 px de haut (« Voir » faisait 21 px, « Actions » 24 px), pour qu'on
    // puisse le toucher sans viser. Rien ne change à la souris.
    '@media (pointer: coarse)': {
      minHeight: '36px',
      minWidth: '32px',
    },
  },
})
