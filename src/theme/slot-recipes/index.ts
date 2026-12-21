import { alertSlotRecipe } from './alert'
import { cardSlotRecipe } from './card'
import { dialogSlotRecipe } from './dialog'
import { tagSlotRecipe } from './tag'

export const slotRecipes = {
  dialog: dialogSlotRecipe,
  alert: alertSlotRecipe,
  tag: tagSlotRecipe,
  card: cardSlotRecipe,
}
