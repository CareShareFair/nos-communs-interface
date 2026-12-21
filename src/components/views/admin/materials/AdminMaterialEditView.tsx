import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminMaterialEditForm } from '@/components/molecules/Admin/Materials/AdminMaterialEditForm'
import { createMaterialIRI } from '@/components/molecules/Form/Pooling/Material/types'
import { useParams } from '@/routing'

export const AdminMaterialEditView = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  if (!slug) {
    return <FullScreenLoader />
  }

  return (
    <>
      <Meta title={t('admin:materials.edit.title')} />

      <Suspense fallback={<FullScreenLoader />}>
        <AdminMaterialEditForm materialId={createMaterialIRI(slug)} />
      </Suspense>
    </>
  )
}
