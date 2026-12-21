import { useTranslation } from 'react-i18next'
import {
  LuCopy,
  LuEye,
  LuNotebookText,
  LuPause,
  LuPencil,
  LuPlay,
  LuTrash2,
} from 'react-icons/lu'

import { ThreeDotsMenu } from '@/components/atoms/Menu/ThreeDotsMenu'
import { useNavigate } from '@/routing'

import type { AdminMaterialListRow } from './adminMaterialListRow'
import {
  materialEditHref,
  materialLogBookHref,
  materialPublicHref,
} from './materialLinks'
import { materialStatusOp } from './materialOperations'

/**
 * The actions of a material row: those of the former list, « Voir » (its public page),
 * « Modifier », « Carnet de suivi », « Dupliquer comme modèle » and « Supprimer », which the
 * page confirms; and « Mettre en pause » (published) or « Publier » (paused), through the
 * admin operations.
 */
export function MaterialRowActions({
  material,
  onForkAsTemplate,
  onDelete,
  onToggleStatus,
}: {
  material: AdminMaterialListRow
  onForkAsTemplate: (row: AdminMaterialListRow) => void
  onDelete: (row: AdminMaterialListRow) => void
  onToggleStatus: (row: AdminMaterialListRow) => void
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const slug = material.slug
  const statusOp = materialStatusOp(material.status)
  const pausing = statusOp === 'material.pause'

  return (
    <ThreeDotsMenu
      ariaLabel={t('admin:list.materials.actionsAriaLabel', {
        name: material.name ?? slug,
      })}
      buttons={[
        { key: 'view', label: t('admin:actions.view'), icon: <LuEye /> },
        { key: 'edit', label: t('admin:actions.edit'), icon: <LuPencil /> },
        {
          key: 'logBook',
          label: t('admin:materials.actions.logBook'),
          icon: <LuNotebookText />,
        },
        // « Publier » only for a paused material: a draft is published from its editor.
        ...(statusOp
          ? [
              {
                key: 'status',
                label: t(
                  `admin:operations.row.${pausing ? 'pause' : 'publish'}`
                ),
                icon: pausing ? <LuPause /> : <LuPlay />,
              },
            ]
          : []),
        {
          key: 'forkAsTemplate',
          label: t('admin:materials.actions.forkAsTemplate'),
          icon: <LuCopy />,
        },
        {
          key: 'delete',
          label: t('admin:actions.delete'),
          icon: <LuTrash2 />,
          destructive: true,
        },
      ]}
      onSelect={(key) => {
        if (key === 'view') navigate(materialPublicHref(slug))
        else if (key === 'edit') navigate(materialEditHref(slug))
        else if (key === 'logBook') navigate(materialLogBookHref(slug))
        else if (key === 'status') onToggleStatus(material)
        else if (key === 'forkAsTemplate') onForkAsTemplate(material)
        else if (key === 'delete') onDelete(material)
      }}
    />
  )
}
