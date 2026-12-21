import { useMutation } from '@apollo/client/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import ReactMarkdown from 'react-markdown'
import { toast } from 'react-toastify'
import rehypeRaw from 'rehype-raw'

import { DangerButton } from '@/components/atoms/Button'
import { H3 } from '@/components/atoms/Heading'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTrigger,
} from '@/components/ui/dialog'
import { env } from '@/config/env'
import { DeleteCircleDocument } from '@/graphql/api/generated'
import { useNavigate } from '@/routing'

export const DeleteCircleForm = ({
  id,
  name,
}: {
  id: string
  name: string
}) => {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [deleteCircle] = useMutation(DeleteCircleDocument)
  const [open, setOpen] = React.useState(false)
  const onDelete = () => {
    deleteCircle({
      variables: {
        input: {
          id,
        },
      },
    })
    toast.success(t('toasts:communities.form.delete.success'))
    // Close the modal first, then defer navigation: navigating while the
    // Ark/Chakra modal is still open (or mid-cleanup) silently cancels the
    // router.push. Same workaround as DuplicateNetworkFromTemplateModal.
    setOpen(false)
    setTimeout(() => {
      navigate('/')
    }, 150)
  }

  return (
    <>
      <DialogRoot
        placement={'center'}
        open={open}
        onOpenChange={(e) => setOpen(e.open)}
      >
        <DialogBackdrop />
        <DialogTrigger asChild>
          <DangerButton fontFamily="heading">{t('global:delete')}</DangerButton>
        </DialogTrigger>
        <DialogContent bg={useColorModeValue('red.300', 'red.800')}>
          <DialogHeader>
            <H3>{t('communities.delete.modal.noRegret')}</H3>
          </DialogHeader>
          <DialogCloseTrigger />
          <DialogBody>
            <EmphasisText color="red.400">
              {t('communities.delete.modal.warning', {
                circleName: name,
              })}
            </EmphasisText>
            <br />
            <br />
            <ReactMarkdown rehypePlugins={[rehypeRaw]}>
              {t('communities.delete.modal.pleaseFeedback', {
                email: env.CONTACT_EMAIL,
              })}
            </ReactMarkdown>
          </DialogBody>
          <DialogFooter>
            <DangerButton onClick={() => onDelete()}>
              {t('communities.delete.modal.confirm')}
            </DangerButton>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  )
}
