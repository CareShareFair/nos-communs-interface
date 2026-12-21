import { useLazyQuery, useMutation } from '@apollo/client/react'
import React, { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuBookOpen,
  LuCalendarDays,
  LuPause,
  LuPencil,
  LuPlay,
  LuQrCode,
} from 'react-icons/lu'
import { toast } from 'react-toastify'

import {
  SplitButton,
  SplitMenuItem,
} from '@/components/atoms/Button/SplitButton'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import type { ButtonProps } from '@/components/ui/button'
import { MaterialLabelsLazyDialog } from '@/domain/labels/MaterialLabelsLazyDialog'
import {
  AccessoryOptionsOnLinkedMaterialCountDocument,
  BookButton_MaterialFragment,
  MaterialContextualButtonFragment,
  MaterialMaintenanceLogBookDocument,
  MyMaterialsDocument,
  PauseMaterialDocument,
  PublishMaterialDocument,
  ShowMaterialDocument,
} from '@/graphql/api/generated'
import { useContextualPath } from '@/hooks/useContextualPath'
import { useTracking } from '@/hooks/useTracking'
import { STATUTS_FICHE_OBJET } from '@/nosCommuns/statutsFicheObjet'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'
import {
  normalizeMaterialStatus,
  parseMaterialUserActions,
} from '@/utils/materialUserActions'

type CoOwnerBookSplitButtonMaterial = BookButton_MaterialFragment &
  MaterialContextualButtonFragment

export const CoOwnerBookSplitButton = ({
  material,
  onClick,
  buttonLabel,
  colorPalette = 'green',
}: {
  material: CoOwnerBookSplitButtonMaterial
  onClick: () => void
  /** Label of the primary (booking) button; "Emprunter" by default. */
  buttonLabel?: string
  colorPalette?: ButtonProps['colorPalette']
}) => {
  const { t } = useTranslation()
  const { generateContextualPath } = useContextualPath()
  const { captureEvent } = useTracking()

  const [pauseMaterial, { loading: pauseMaterialLoading }] = useMutation(
    PauseMaterialDocument
  )
  const [publishMaterial] = useMutation(PublishMaterialDocument)
  const [
    fetchAccessoryOptionsOnLinkedCount,
    { loading: accessoryCountLoading },
  ] = useLazyQuery(AccessoryOptionsOnLinkedMaterialCountDocument)

  const refetchQueries = [
    {
      query: ShowMaterialDocument,
      variables: {
        id: material.id,
        statuses: STATUTS_FICHE_OBJET,
      },
    },
    { query: MyMaterialsDocument },
    {
      query: MaterialMaintenanceLogBookDocument,
      variables: { id: material.id, first: 5 },
    },
  ]

  const [pauseAccessoryDialogOpen, setPauseAccessoryDialogOpen] =
    useState(false)
  const [labelsDialogOpen, setLabelsDialogOpen] = useState(false)
  const [accessoryOptionsImpactCount, setAccessoryOptionsImpactCount] =
    useState(0)
  const accessoryOptionsCountForToastRef = useRef<number | null>(null)

  const executePauseMaterial = useCallback(() => {
    pauseMaterial({
      variables: { id: material.id },
      refetchQueries,
      onCompleted: () => {
        captureEvent('material_paused', {
          material_id: material.id,
          material_name: material.name,
          material_slug: material.slug,
          previous_status: material.status,
          new_status: 'paused',
        })
        toast.success(t('toasts:pooling.my_materials.actions.pause.success'))
      },
    })
  }, [
    captureEvent,
    material.id,
    material.name,
    material.slug,
    material.status,
    pauseMaterial,
    refetchQueries,
    t,
  ])

  const handlePauseClick = useCallback(async () => {
    captureEvent('material_pause_started', {
      material_id: material.id,
      material_name: material.name,
      material_slug: material.slug,
      material_status: material.status,
    })

    accessoryOptionsCountForToastRef.current = null
    try {
      const { data, error } = await fetchAccessoryOptionsOnLinkedCount({
        variables: { material: material.id },
      })
      if (error) throw error
      const count =
        data?.pendingCountAccessoryOptionsOnLinkedMaterial?.count ?? 0
      accessoryOptionsCountForToastRef.current = count
      if (count > 0) {
        setAccessoryOptionsImpactCount(count)
        setPauseAccessoryDialogOpen(true)
        return
      }
    } catch {
      const lastCount = accessoryOptionsCountForToastRef.current
      const countForToast =
        typeof lastCount === 'number' && lastCount >= 1 ? lastCount : 2
      toast.error(
        t(
          'pooling.my_materials.actions.pause.accessoryLinkedConfirm.queryError',
          { count: countForToast }
        )
      )
      return
    }
    executePauseMaterial()
  }, [
    captureEvent,
    executePauseMaterial,
    fetchAccessoryOptionsOnLinkedCount,
    material.id,
    material.name,
    material.slug,
    material.status,
    t,
  ])

  const handleConfirmPauseWithAccessories = useCallback(() => {
    setPauseAccessoryDialogOpen(false)
    executePauseMaterial()
  }, [executePauseMaterial])

  const handlePublish = useCallback(() => {
    captureEvent('material_publish_started', {
      material_id: material.id,
      material_name: material.name,
      material_slug: material.slug,
      material_status: material.status,
    })
    publishMaterial({
      variables: { id: material.id },
      refetchQueries,
      onCompleted: () => {
        captureEvent('material_published', {
          material_id: material.id,
          material_name: material.name,
          material_slug: material.slug,
          previous_status: material.status,
          new_status: 'published',
        })
        toast.success(t('toasts:pooling.my_materials.actions.publish.success'))
      },
    })
  }, [
    captureEvent,
    material.id,
    material.name,
    material.slug,
    material.status,
    publishMaterial,
    refetchQueries,
    t,
  ])

  const actions = parseMaterialUserActions(material.userActionAvailables)
  const statusNorm = normalizeMaterialStatus(material.status)
  const showPause =
    actions.length > 0 ? actions.includes('pause') : statusNorm === 'published'
  const showPublish =
    actions.length > 0 ? actions.includes('publish') : statusNorm === 'paused'

  const menuItems: SplitMenuItem[] = [
    {
      value: 'edit',
      label: t('pooling.my_materials.index.table.actions.edit.label'),
      icon: <LuPencil aria-hidden />,
      to: generatePath(PoolingRoutes.EditMyMaterial, { slug: material.slug }),
    },
  ]

  if (showPause) {
    menuItems.push({
      value: 'pause',
      label: t('pooling.my_materials.index.table.actions.pause.label'),
      icon: <LuPause aria-hidden />,
      disabled: accessoryCountLoading,
      onClick: () => void handlePauseClick(),
    })
  }
  if (showPublish) {
    menuItems.push({
      value: 'publish',
      label: t('pooling.my_materials.index.table.actions.publish.label'),
      icon: <LuPlay aria-hidden />,
      onClick: handlePublish,
    })
  }

  menuItems.push(
    {
      value: 'calendar',
      label: t('pooling.my_materials.index.table.actions.calendar.label'),
      icon: <LuCalendarDays aria-hidden />,
      to: generateContextualPath('materialCalendar', {
        materialSlug: material.slug,
      }),
    },
    {
      value: 'logbook',
      label: t('pooling.my_materials.index.table.actions.log_book.label'),
      icon: <LuBookOpen aria-hidden />,
      to: generateContextualPath('materialLogBook', {
        materialSlug: material.slug,
      }),
    },
    {
      value: 'labels',
      label: t('pooling.labels.openDialog.material', {
        count:
          material.instanceManagementEnabled && !material.stockOnlyMode ? 2 : 1,
      }),
      icon: <LuQrCode aria-hidden />,
      onClick: () => setLabelsDialogOpen(true),
    }
  )

  return (
    <>
      <ConfirmDialog
        title={t(
          'pooling.my_materials.actions.pause.accessoryLinkedConfirm.title',
          { count: accessoryOptionsImpactCount }
        )}
        description={t(
          'pooling.my_materials.actions.pause.accessoryLinkedConfirm.description',
          { count: accessoryOptionsImpactCount }
        )}
        progressText=""
        confirmLabelKey="pooling.my_materials.actions.pause.accessoryLinkedConfirm.confirm"
        confirmColorPalette="blue"
        onConfirm={handleConfirmPauseWithAccessories}
        open={pauseAccessoryDialogOpen}
        setOpen={setPauseAccessoryDialogOpen}
        isActive={pauseMaterialLoading}
        progress={{ completed: 0, total: 0, percentage: 0 }}
      />

      <MaterialLabelsLazyDialog
        materialIri={material.id}
        open={labelsDialogOpen}
        onOpenChange={setLabelsDialogOpen}
      />

      <SplitButton
        stretch
        colorPalette={colorPalette}
        size="sm"
        onPrimaryClick={onClick}
        buttonLabel={buttonLabel ?? t('pooling.show.button.label')}
        menuItems={menuItems}
      />
    </>
  )
}
