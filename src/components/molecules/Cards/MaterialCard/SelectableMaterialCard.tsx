import { Center } from '@chakra-ui/react'
import React from 'react'

import { MaterialContextualButton } from '@/components/views/pooling/show/MaterialContextualButton'
import { MaterialContextualButtonFragment } from '@/graphql/api/generated'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import { SelectableCard } from '../SelectableCard/SelectableCard'
import { MaterialCard } from './MaterialCard'
import { MaterialCardProps } from './types'

export interface SelectableMaterialCardProps extends MaterialCardProps {
  isSelected: boolean
  isSelectionMode: boolean
  onSelectionChange: (materialId: string) => void
  onRegularClick?: () => void
  /** Refetch list after destructive actions from the vignette menu. */
  refetchMaterials?: () => void
}

export const SelectableMaterialCard: React.FC<SelectableMaterialCardProps> = ({
  material,
  isSelected,
  isSelectionMode,
  onSelectionChange,
  onRegularClick,
  refetchMaterials,
  ...otherProps
}) => {
  const navigationUrl = generatePath(PoolingRoutes.Show, {
    slug: material.slug,
  })

  const menuMaterial = material as MaterialContextualButtonFragment

  return (
    <Center py={12} w="full">
      <SelectableCard
        id={material.id}
        isSelected={false}
        isSelectionMode={isSelectionMode}
        onSelectionChange={onSelectionChange}
        navigationUrl={navigationUrl}
        onRegularClick={onRegularClick}
      >
        <MaterialCard
          material={material}
          disabled={false}
          omitRouterLink
          {...otherProps}
          {...(isSelected && { border: '3px solid #ffde59' })}
          trailingAction={
            <MaterialContextualButton
              material={menuMaterial}
              showEditSeeInMenu
              onDeleteSuccess={refetchMaterials}
              subtleTriggerBackground
            />
          }
        />
      </SelectableCard>
    </Center>
  )
}
