import { useMutation } from '@apollo/client/react'
import { Input } from '@chakra-ui/react'
import { yupResolver } from '@hookform/resolvers/yup'
import { randomTrans } from '@utils/random'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { PrimaryButton } from '@/components/atoms/Button'
import { RequiredAsterisk } from '@/components/atoms/Form/RequiredAsterisk'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import {
  schema,
  UserListFormValues,
} from '@/components/molecules/Form/AccountManagement/UserList/EditUserListForm'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  DialogActionTrigger,
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import {
  ConditionMaterialForm_UserListDocument,
  CreateUserListPayload,
  NewUserListModalDocument,
} from '@/graphql/api/generated'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'

type NewUserListModalProps = {
  afterSubmit?: (item: CreateUserListPayload['userList']) => void
  label?: string
}

export const NewUserListModal = ({
  afterSubmit,
  label,
}: NewUserListModalProps) => {
  const [createUserListMutation] = useMutation(NewUserListModalDocument)
  const { t } = useTranslation()

  const {
    handleSubmit,
    register,
    formState: { isSubmitting, errors },
  } = useForm<UserListFormValues>({
    resolver: yupResolver(schema),
  })
  const auth = useAuth()
  const navigate = useNavigate()

  const onSubmit = (values: UserListFormValues) => {
    createUserListMutation({
      variables: {
        input: {
          name: values.name,
        },
      },
      refetchQueries: [{ query: ConditionMaterialForm_UserListDocument }],
    }).then((r) => {
      if (r.data?.createUserList?.userList) {
        if (afterSubmit) {
          afterSubmit(r.data?.createUserList?.userList)
          return
        }
        toast.success(
          randomTrans(t, 'pooling.my_lists.form.new.toast.success', 3)
        )
        navigate(
          generatePath(UserRoutes.EditMyList, {
            slug: r.data.createUserList.userList.slug,
          })
        )
      }
    })
  }
  return (
    <DialogRoot placement="center">
      <DialogBackdrop />
      <DialogTrigger asChild>
        <Button variant="ghost">
          {label || t('pooling.form.userList.createNew')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>{t('pooling.my_lists.index.actions.new')}</DialogHeader>
        <DialogCloseTrigger />
        <DialogBody p={25} display={'flex'} flexDir={'column'} gap={5}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <Field
              id="name"
              invalid={errors.name !== undefined}
              label={
                <>
                  {t('pooling.my_lists.form.name.label')} <RequiredAsterisk />
                </>
              }
            >
              <Input
                type="text"
                placeholder={t('pooling.my_lists.form.name.placeholder')}
                required={true}
                {...register('name', {
                  required: t('form.required').toString(),
                })}
              />
            </Field>
          </form>
          <Alert status="info">
            <EmphasisText color="brand.fg" mb={5}>
              {t('pooling.my_lists.form.new.content', {
                context: auth.user?.gender,
              })}
            </EmphasisText>
          </Alert>
        </DialogBody>

        <DialogFooter>
          <DialogActionTrigger asChild>
            <PrimaryButton
              fontFamily="heading"
              w={'full'}
              disabled={isSubmitting}
              type="button"
              onClick={handleSubmit(onSubmit)}
            >
              {t('global:create')}
            </PrimaryButton>
          </DialogActionTrigger>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
