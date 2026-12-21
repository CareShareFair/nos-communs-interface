import { chakra } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuPlus } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

/** "+ Add" / "✓ Added" toggle shown on every selectable row */
export const CategoryToggleButton = ({
  selected,
  onToggle,
}: {
  selected: boolean
  onToggle: () => void
}) => {
  const { t } = useTranslation()
  const label = selected
    ? t('pooling.form.categories.actions.added')
    : t('pooling.form.categories.actions.add')

  return (
    <Button
      aria-label={label}
      minW="36px"
      size="xs"
      variant={selected ? 'subtle' : 'outline'}
      colorPalette={selected ? 'green' : undefined}
      flexShrink={0}
      minH="32px"
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
    >
      {selected ? <LuCheck /> : <LuPlus />}
      {/* Nos Communs : sur téléphone, l'icône seule laisse la place au nom de la catégorie. */}
      <chakra.span hideBelow="md">{label}</chakra.span>
    </Button>
  )
}
