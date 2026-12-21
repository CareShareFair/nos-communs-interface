import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { TabItem } from '@/components/layout/TabNavigationLayout'
import { useMaterialsListScope } from '@/components/views/pooling/my/material/useMaterialsListScope'
import { useContextualPath } from '@/hooks/useContextualPath'

export const enum MyMaterialsTabs {
  MY_PERSONAL_MATERIALS = 'MY_PERSONAL_MATERIALS',
  CO_OWNED_MATERIALS = 'CO_OWNED_MATERIALS',
}

export const useMyMaterialsTabs = (): TabItem[] => {
  const { t } = useTranslation()
  const { materialsScopeIsNetwork, materialsScopeIsCircle } =
    useMaterialsListScope()
  const { generateContextualPath } = useContextualPath()
  const materialsPath = generateContextualPath('materials')
  const materialsLabel = materialsScopeIsCircle
    ? t('menu.my.materials_circle')
    : materialsScopeIsNetwork
      ? t('menu.my.materials_network')
      : t('pooling.my_materials.index.title')

  return useMemo((): TabItem[] => {
    if (materialsScopeIsNetwork) {
      return [
        {
          key: MyMaterialsTabs.MY_PERSONAL_MATERIALS,
          name: materialsLabel,
          path: materialsPath,
        },
      ]
    }

    return [
      {
        key: MyMaterialsTabs.MY_PERSONAL_MATERIALS,
        name: materialsLabel,
        path: materialsPath,
      },
      {
        key: MyMaterialsTabs.CO_OWNED_MATERIALS,
        name: t('pooling.my_materials.index.tabs.coOwned'),
        path: materialsPath,
      },
    ]
  }, [materialsLabel, materialsPath, materialsScopeIsNetwork, t])
}
