import { useMutation } from '@apollo/client/react'
import { FieldLabel, FieldRoot, Flex, Input, Textarea } from '@chakra-ui/react'
import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { Button } from '@/components/ui/button'
import { ClipboardButton, ClipboardRoot } from '@/components/ui/clipboard'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ResendCircleInvitationDocument,
  ResendCircleInvitationMutation,
  ResendCircleInvitationMutationVariables,
} from '@/graphql/api/generated'

type ResendInvitationFormValues = {
  email: string
  firstname?: string
  lastname?: string
  message: string
}

type Props = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  invitation: {
    id: string
    email: string
    firstname?: string | null
    lastname?: string | null
    inviteLink?: string | null
  } | null
  communityName?: string
}

export const ResendInvitationDialog = ({
  isOpen,
  onOpenChange,
  invitation,
  communityName,
}: Props) => {
  const { t } = useTranslation()
  const [resendInvitation, { loading }] = useMutation<
    ResendCircleInvitationMutation,
    ResendCircleInvitationMutationVariables
  >(ResendCircleInvitationDocument)

  const defaultMessage = useMemo(() => {
    if (!invitation) return ''
    return t('accountManagement.invite.form.message.defaultText', {
      communityName,
      inviteLink: invitation.inviteLink ?? '',
      userFirstname: invitation.firstname ?? '',
    })
  }, [communityName, invitation, t])

  const { register, handleSubmit, setValue, reset } =
    useForm<ResendInvitationFormValues>({
      defaultValues: {
        email: invitation?.email ?? '',
        firstname: invitation?.firstname ?? '',
        lastname: invitation?.lastname ?? '',
        message: defaultMessage,
      },
    })

  useEffect(() => {
    reset({
      email: invitation?.email ?? '',
      firstname: invitation?.firstname ?? '',
      lastname: invitation?.lastname ?? '',
      message: defaultMessage,
    })
  }, [invitation, defaultMessage, reset])

  const onSubmit = (data: ResendInvitationFormValues) => {
    if (!invitation) return
    resendInvitation({
      variables: {
        input: {
          id: invitation.id,
          message: data.message,
        },
      },
      onCompleted: () => {
        toast.success(t('toasts:accountManagement.invite.resendSuccess'))
        onOpenChange(false)
      },
      onError: () => {
        toast.error(t('toasts:accountManagement.invite.resendError'))
      },
    })
  }

  return (
    <DialogRoot
      lazyMount
      open={isOpen}
      onOpenChange={(e: { open: boolean }) => onOpenChange(e.open)}
      placement="center"
    >
      <DialogContent minWidth={{ base: 'auto', md: '3xl' }}>
        <DialogCloseTrigger />
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>
              {t('communities.members.resendInvitation.title')}
            </DialogTitle>
          </DialogHeader>
          <DialogBody px="6" display="flex" flexDirection="column" gap={3}>
            <FieldRoot>
              <FieldLabel>
                {t('accountManagement.invite.form.email.label')}
              </FieldLabel>
              <Input {...register('email')} readOnly />
            </FieldRoot>
            <Flex gap={3}>
              <FieldRoot>
                <FieldLabel>
                  {t('accountManagement.invite.form.firstname.label')}
                </FieldLabel>
                <Input {...register('firstname')} readOnly />
              </FieldRoot>
              <FieldRoot>
                <FieldLabel>
                  {t('accountManagement.invite.form.lastname.label')}
                </FieldLabel>
                <Input {...register('lastname')} readOnly />
              </FieldRoot>
            </Flex>
            <FieldRoot>
              <FieldLabel>
                {t('accountManagement.invite.form.message.label')}
              </FieldLabel>
              <Textarea {...register('message')} minH="160px" />
            </FieldRoot>
            {invitation?.inviteLink && (
              <FieldRoot>
                <FieldLabel>
                  {t('communities.members.resendInvitation.inviteLink')}
                </FieldLabel>
                <ClipboardRoot value={invitation.inviteLink} cursor="copy">
                  <ClipboardButton
                    w="full"
                    variant="solid"
                    colorPalette="brand"
                  />
                </ClipboardRoot>
              </FieldRoot>
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              type="submit"
              colorPalette="brand"
              loading={loading}
              disabled={!invitation}
            >
              {t('communities.members.resendInvitation.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </DialogRoot>
  )
}
