import { useMutation } from '@apollo/client/react'
import { Button, IconButton } from '@chakra-ui/react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { FaClone } from 'react-icons/fa6'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { MaterialFormSteps } from '@/components/molecules/Form/Pooling/Material/types'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogActionTrigger,
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  ForkMaterialDocument,
  MaterialCard__MaterialFragment,
} from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'

import { MaterialCard } from '../Cards/MaterialCard/MaterialCard'

export const ForkButton = ({
  material,
}: {
  material: MaterialCard__MaterialFragment
}) => {
  const { t } = useTranslation()
  const [duplicateMaterial] = useMutation(ForkMaterialDocument)
  const navigate = useNavigate()
  const auth = useAuth()
  const { captureEvent } = useTracking()
  const [open, setOpen] = React.useState(false)

  return (
    <DialogRoot
      placement="center"
      open={open}
      onOpenChange={(e) => setOpen(e.open)}
    >
      <DialogBackdrop />
      <DialogTrigger asChild>
        <IconButton
          fontSize="sm"
          rounded="full"
          colorPalette="brand"
          boxShadow="0px 1px 25px -5px rgb(66 153 225 / 48%), 0 10px 10px -5px rgb(66 153 225 / 43%)"
          _focus={{
            bg: 'brand.solid',
          }}
          _hover={{
            bg: 'brand.solid',
            transform: 'translateY(2px)',
            boxShadow: 'lg',
          }}
          aria-label={t('pooling.show.button.duplicate.label')}
        >
          <FaClone />
        </IconButton>
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent bg={useColorModeValue('blue.300', 'blue.800')}>
        <DialogHeader>
          <DialogTitle>{t('pooling.duplicate.title')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          {t('pooling.duplicate.description')}
          {auth.user && (
            <MaterialCard
              disabled={true}
              material={{
                ...material,
                mainOwnershipUser: auth.user,
              }}
            />
          )}
        </DialogBody>
        <DialogFooter>
          <DialogActionTrigger asChild>
            <Button variant="outline">{t('global:cancel')}</Button>
          </DialogActionTrigger>
          <Button
            onClick={() => {
              captureEvent('material_fork_started', {
                material_id: material.id,
                material_name: material.name,
                material_slug: material.slug,
                material_brand: material.brand,
                material_model: material.model,
              })

              duplicateMaterial({
                variables: {
                  input: { id: material.id },
                },
                onCompleted: (data) => {
                  if (data.forkMaterial?.material) {
                    captureEvent('material_forked', {
                      material_id: material.id,
                      material_name: material.name,
                      material_slug: material.slug,
                      material_brand: material.brand,
                      material_model: material.model,
                      forked_material_id: data.forkMaterial.material.id,
                      forked_material_slug: data.forkMaterial.material.slug,
                    })

                    toast.success(t('toasts:pooling.duplicate.success'))
                    const { slug } = data.forkMaterial.material
                    // Close the modal first, then defer navigation: while the
                    // Ark/Chakra modal is open it traps focus and marks the rest
                    // of the document inert, which silently cancels the
                    // router.push navigation (toast still fires from its own
                    // portal). Same workaround as DuplicateNetworkFromTemplateModal.
                    setOpen(false)
                    setTimeout(() => {
                      navigate(
                        generatePath(PoolingRoutes.EditMyMaterialStep, {
                          slug,
                          step: MaterialFormSteps.Informations,
                        })
                      )
                    }, 150)
                  }
                },
                onError: (error) => {
                  captureEvent('material_fork_error', {
                    material_id: material.id,
                    material_name: material.name,
                    material_slug: material.slug,
                    material_brand: material.brand,
                    material_model: material.model,
                    error_message: error.message,
                  })
                },
              })
            }}
            colorPalette={'brand'}
          >
            {t('pooling.duplicate.confirm')}
          </Button>
        </DialogFooter>
        <DialogCloseTrigger />
      </DialogContent>
    </DialogRoot>
  )
}
