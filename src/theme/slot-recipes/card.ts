import { defineSlotRecipe } from '@chakra-ui/react'

/**
 * Nos Communs (17 décembre 2026), audit d'affichage : sur téléphone, une carte posée dans la
 * page (elle-même avec ses marges) gardait 24 px de marge intérieure de chaque côté, souvent
 * deux fois (carte dans une carte) : le contenu tombait à 150-250 px de large. On réduit la
 * marge intérieure des cartes « md » (taille par défaut) sur les petits écrans seulement.
 *
 * Tous les emplacements de l'anatomie sont listés, dans l'ordre (voir tag.ts : la fusion du
 * thème joint les listes position par position).
 */
export const cardSlotRecipe = defineSlotRecipe({
  slots: ['root', 'header', 'body', 'footer', 'title', 'description'],
  variants: {
    size: {
      md: {
        root: {
          '--card-padding': { base: 'spacing.3', md: 'spacing.6' },
        },
      },
    },
  },
})
