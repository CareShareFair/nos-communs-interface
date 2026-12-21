import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { Button, ButtonProps } from '@/components/ui/button'
import { Material } from '@/graphql/api/generated'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

export const EditButton = ({
  material,
  ...otherProps
}: {
  material: Pick<Material, 'slug'>
} & ButtonProps) => {
  const { t } = useTranslation()
  return (
    <Button
      asChild
      flex={1}
      width="full"
      fontSize="sm"
      colorPalette="green"
      _hover={{
        transform: 'translateY(2px)',
        boxShadow: 'lg',
      }}
      {...otherProps}
    >
      <Link
        to={generatePath(PoolingRoutes.EditMyMaterial, {
          slug: material.slug,
        })}
      >
        {t('pooling.edit.button')}
      </Link>
    </Button>
  )
}
