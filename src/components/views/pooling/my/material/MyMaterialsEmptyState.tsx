import { Flex } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuPlus, LuSparkles, LuUpload } from 'react-icons/lu'

import { PrimaryButton } from '@/components/atoms/Button'
import { CtaVertical } from '@/components/molecules/CTA/CtaVertical'
import { useContextualPath } from '@/hooks/useContextualPath'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'
import { useMyMaterialsUI } from '@/stores/myMaterialsStore'

export const MyMaterialsEmptyState = () => {
  const { t } = useTranslation()
  const ui = useMyMaterialsUI()
  const { generateContextualPath } = useContextualPath()
  const addFromTemplatesPath = generateContextualPath('addFromTemplates')

  return (
    <CtaVertical
      title={t('pooling.my_materials.index.empty.title')}
      description={t('pooling.my_materials.index.empty.description')}
      emphasisColor="brand.fg"
      buttons={[
        {
          key: 'newMaterial',
          component: (
            <PrimaryButton asChild size={'xs'}>
              <Link to={PoolingRoutes.New}>
                <LuPlus />
                {t('pooling.my_materials.index.actions.new.label')}
              </Link>
            </PrimaryButton>
          ),
        },
        {
          key: 'addFromTemplates',
          component: (
            <PrimaryButton asChild size={'xs'}>
              <Link to={addFromTemplatesPath}>
                <Flex gap={2} alignItems="center">
                  <LuSparkles />
                  {t(
                    'pooling.my_materials.index.actions.addFromTemplates.label'
                  )}
                </Flex>
              </Link>
            </PrimaryButton>
          ),
        },
        {
          key: 'importMaterial',
          component: (
            <PrimaryButton
              size={'xs'}
              onClick={() => ui.setIsImportModalOpen(true)}
            >
              <Flex gap={2} alignItems="center">
                <LuUpload />
                {t('pooling.my_materials.index.actions.import.label')}
              </Flex>
            </PrimaryButton>
          ),
        },
      ]}
    />
  )
}
