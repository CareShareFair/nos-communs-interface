import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useLazyQuery, useMutation } from '@apollo/client/react'
import { useDisclosure } from '@chakra-ui/react'
import React, { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuBookOpen,
  LuCalendarDays,
  LuEye,
  LuPause,
  LuPencil,
  LuPlay,
  LuTrash2,
} from 'react-icons/lu'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { SplitButton } from '@/components/atoms/Button/SplitButton'
import type { ThreeDotsMenuItem } from '@/components/atoms/Menu/ThreeDotsMenu'
import { ThreeDotsMenu } from '@/components/atoms/Menu/ThreeDotsMenu'
import { DangerOverlay } from '@/components/atoms/Modal/Overlay/DangerOverlay'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import {
  AccessoryOptionsOnLinkedMaterialCountDocument,
  DeleteMaterialDocument,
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
import { generatePath, useNavigate } from '@/routing'
import {
  normalizeMaterialStatus,
  parseMaterialUserActions,
} from '@/utils/materialUserActions'

export const MaterialContextualButton = ({
  material,
  showEditSeeInMenu,
  editTo,
  onDeleteSuccess,
  subtleTriggerBackground,
}: {
  material: MaterialContextualButtonFragment
  showEditSeeInMenu?: boolean
  /** When provided, renders as a SplitButton with edit as the primary action */
  editTo?: string
  onDeleteSuccess?: () => void
  /** Pass true on material card image overlay so the trigger stays visible on light photos */
  subtleTriggerBackground?: boolean
}) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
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
        // Nos Communs (14 déc. 2026) : mêmes variables que la fiche (MaterialShowView), sinon
        // ce rechargement demandait toutes les réservations de l'objet et ne mettait pas à
        // jour la fiche affichée (« statusesList » n'est pas une variable de cette requête).
        statuses: STATUTS_FICHE_OBJET,
      },
    },
    {
      query: MyMaterialsDocument,
    },
    {
      query: MaterialMaintenanceLogBookDocument,
      variables: {
        id: material.id,
        first: 5,
      },
    },
  ]

  const [pauseAccessoryDialogOpen, setPauseAccessoryDialogOpen] =
    useState(false)
  const [accessoryOptionsImpactCount, setAccessoryOptionsImpactCount] =
    useState(0)
  const accessoryOptionsCountForToastRef = useRef<number | null>(null)

  const executePauseMaterial = useCallback(() => {
    pauseMaterial({
      variables: {
        id: material.id,
      },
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
      onError: (error) => {
        captureEvent('material_pause_error', {
          material_id: material.id,
          material_name: material.name,
          material_slug: material.slug,
          error_message: error.message,
        })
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
      if (error) {
        throw error
      }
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
          {
            count: countForToast,
          }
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

  const auth = useAuth()
  const cancelRef = React.useRef<HTMLButtonElement>(null)
  const {
    open: isDeleteModalOpen,
    onOpen: onDeleteModalOpen,
    onClose: onDeleteModalClose,
  } = useDisclosure()
  const [deleteMaterial] = useMutation(DeleteMaterialDocument)
  const onDelete = (_material: { id: string }) => {
    deleteMaterial({
      variables: {
        id: _material.id,
      },
      refetchQueries,
    }).then((res) => {
      if (!CombinedGraphQLErrors.is(res.error)) {
        captureEvent('material_deleted', {
          material_id: material.id,
          material_slug: material.slug,
          material_status: material.status,
          deletion_mode: 'individual',
        })

        onDeleteModalClose()
        toast.success(t('toasts:pooling.my_materials.actions.delete.success'))
        if (onDeleteSuccess) {
          onDeleteSuccess()
        }
      }
    })
  }

  const handleMenuSelect = useCallback(
    (key: string) => {
      if (key === 'edit') {
        navigate(
          generatePath(PoolingRoutes.EditMyMaterial, { slug: material.slug })
        )
        return
      }
      if (key === 'see') {
        navigate(generatePath(PoolingRoutes.Show, { slug: material.slug }))
        return
      }
      if (key === 'pause') {
        void handlePauseClick()
        return
      }
      if (key === 'publish') {
        captureEvent('material_publish_started', {
          material_id: material.id,
          material_name: material.name,
          material_slug: material.slug,
          material_status: material.status,
        })

        publishMaterial({
          variables: {
            id: material.id,
          },
          refetchQueries,
          onCompleted: () => {
            captureEvent('material_published', {
              material_id: material.id,
              material_name: material.name,
              material_slug: material.slug,
              previous_status: material.status,
              new_status: 'published',
            })

            toast.success(
              t('toasts:pooling.my_materials.actions.publish.success')
            )
          },
          onError: (error) => {
            captureEvent('material_publish_error', {
              material_id: material.id,
              material_name: material.name,
              material_slug: material.slug,
              error_message: error.message,
            })
          },
        })
        return
      }
      if (key === 'calendar') {
        navigate(
          generateContextualPath('materialCalendar', {
            materialSlug: material.slug,
          })
        )
        captureEvent('material_calendar_accessed', {
          material_id: material.id,
          material_name: material.name,
          material_slug: material.slug,
          material_status: material.status,
        })
        return
      }
      if (key === 'logbook') {
        navigate(
          generateContextualPath('materialLogBook', {
            materialSlug: material.slug,
          })
        )
        captureEvent('material_logbook_accessed', {
          material_id: material.id,
          material_name: material.name,
          material_slug: material.slug,
          material_status: material.status,
        })
        return
      }
      if (key === 'delete') {
        onDeleteModalOpen()
      }
    },
    [
      captureEvent,
      handlePauseClick,
      material.id,
      material.name,
      material.slug,
      material.status,
      navigate,
      onDeleteModalOpen,
      publishMaterial,
      refetchQueries,
      t,
    ]
  )

  const buttons: ThreeDotsMenuItem[] = []

  if (showEditSeeInMenu) {
    buttons.push(
      {
        key: 'edit',
        label: t('pooling.my_materials.index.table.actions.edit.label'),
        icon: <LuPencil aria-hidden />,
      },
      {
        key: 'see',
        label: t('global:see'),
        icon: <LuEye aria-hidden />,
      }
    )
  }

  const actions = parseMaterialUserActions(material.userActionAvailables)
  const statusNorm = normalizeMaterialStatus(material.status)

  const showPauseFromWorkflow =
    actions.length > 0 ? actions.includes('pause') : statusNorm === 'published'
  const showPublishFromWorkflow =
    actions.length > 0 ? actions.includes('publish') : statusNorm === 'paused'

  if (showPauseFromWorkflow) {
    buttons.push({
      key: 'pause',
      label: t('pooling.my_materials.index.table.actions.pause.label'),
      icon: <LuPause aria-hidden />,
      disabled: accessoryCountLoading,
    })
  }
  if (showPublishFromWorkflow) {
    buttons.push({
      key: 'publish',
      label: t('pooling.my_materials.index.table.actions.publish.label'),
      icon: <LuPlay aria-hidden />,
    })
  }

  buttons.push(
    {
      key: 'calendar',
      label: t('pooling.my_materials.index.table.actions.calendar.label'),
      icon: <LuCalendarDays aria-hidden />,
    },
    {
      key: 'logbook',
      label: t('pooling.my_materials.index.table.actions.log_book.label'),
      icon: <LuBookOpen aria-hidden />,
    },
    {
      key: 'delete',
      label: t('pooling.my_materials.index.table.actions.delete.label'),
      icon: <LuTrash2 aria-hidden />,
      destructive: true,
    }
  )

  const dialogContentProps = {
    bg: useColorModeValue('blue.50', 'blue.900'),
  }

  const dialogs = (
    <>
      <ConfirmDialog
        title={t(
          'pooling.my_materials.actions.pause.accessoryLinkedConfirm.title',
          {
            count: accessoryOptionsImpactCount,
          }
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
        progress={{
          completed: 0,
          total: 0,
          percentage: 0,
        }}
      />
      <DialogRoot
        lazyMount
        open={isDeleteModalOpen}
        onOpenChange={({ open }) =>
          open ? onDeleteModalOpen() : onDeleteModalClose()
        }
        role="alertdialog"
        placement={'center'}
      >
        <DangerOverlay />
        <DialogContent {...dialogContentProps} zIndex={1600}>
          <DialogHeader fontSize="lg" fontWeight="bold">
            {t('pooling.form.delete.confirm.title', {
              context: auth.user?.gender,
            })}
          </DialogHeader>
          <DialogBody>{t('pooling.form.delete.confirm.body')}</DialogBody>

          <DialogFooter>
            <Button ref={cancelRef} onClick={onDeleteModalClose}>
              {t('global:cancel')}
            </Button>
            <Button
              colorPalette="red"
              onClick={() => onDelete(material)}
              ml={3}
            >
              {t('pooling.form.delete.confirm.button')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  )

  if (editTo) {
    return (
      <>
        {dialogs}
        <SplitButton
          colorPalette="brand"
          primaryTo={editTo}
          buttonLabel={t('pooling.my_materials.index.table.actions.edit.label')}
          menuItems={buttons
            .filter(
              (
                btn
              ): btn is Extract<
                ThreeDotsMenuItem,
                { label: React.ReactNode }
              > => 'label' in btn
            )
            .map((btn) => ({
              value: btn.key,
              label: btn.label,
              icon: btn.icon,
              disabled: btn.disabled,
              destructive: btn.destructive,
            }))}
          onSelect={handleMenuSelect}
          stretch
        />
      </>
    )
  }

  return (
    <>
      {dialogs}
      <ThreeDotsMenu
        ariaLabel={t('pooling.my_materials.index.table.actions.menuAriaLabel')}
        buttons={buttons}
        onSelect={handleMenuSelect}
        subtleTriggerBackground={subtleTriggerBackground}
      />
    </>
  )
}
