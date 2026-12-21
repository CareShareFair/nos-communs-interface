import 'react-phone-number-input/style.css'
import 'yup-phone'

import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useMutation } from '@apollo/client/react'
import { Box, Flex, IconButton, Input, useDisclosure } from '@chakra-ui/react'
import { yupResolver } from '@hookform/resolvers/yup'
import { motion } from 'framer-motion'
import React from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaPlus, FaUserPlus } from 'react-icons/fa'
import { toast } from 'react-toastify'
import * as yup from 'yup'

import { H2 } from '@/components/atoms/Heading'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { AddUserToListByEmail } from '@/components/molecules/Form/AccountManagement/UserList/AddUserToListByEmail'
import { UserListAvatars } from '@/components/molecules/Form/AccountManagement/UserList/UserListAvatars'
import {
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import {
  AddUserToUserListInput,
  MyListEdit_AddFromListDocument,
  MyListEditViewDocument,
  MyListEditViewQuery,
  MyListEditViewQueryVariables,
  UserListAvatarsDocument,
} from '@/graphql/api/generated'

import { PrimaryButton } from '../../../../atoms/Button'
import { RequiredAsterisk } from '../../../../atoms/Form/RequiredAsterisk'

export type UserListFormValues = {
  name: string
}

export const schema = yup.object().shape({
  name: yup.string().required(),
})

export const EditUserListForm = ({
  onSubmit,
  userList,
  variables,
}: {
  onSubmit: (values: UserListFormValues) => void
  userList?: MyListEditViewQuery['userList']
  variables: MyListEditViewQueryVariables
}) => {
  const { t } = useTranslation()
  const {
    handleSubmit,
    register,
    formState: { isSubmitting, errors },
  } = useForm<UserListFormValues>({
    resolver: yupResolver(schema),
  })
  const { onOpen, onClose, open: isOpen } = useDisclosure()
  const [addUserToList] = useMutation(MyListEdit_AddFromListDocument)
  const onAdd = (input: AddUserToUserListInput) => {
    addUserToList({
      variables: {
        input,
      },
      refetchQueries: [
        {
          query: MyListEditViewDocument,
          variables,
        },
        {
          query: UserListAvatarsDocument,
          variables,
        },
      ],
      onCompleted: () => {
        onClose()
        toast.success(t('toasts:pooling.my_lists.form.newUser.success'))
      },
      onError: (apolloError) => {
        if (!CombinedGraphQLErrors.is(apolloError)) {
          return
        }
        for (const error of apolloError.errors) {
          if (!error?.extensions?.status) {
            continue
          }
          if (error.extensions.status === 404) {
            toast.error(error.message)
            continue
          }
          toast.info(error.message)
        }
      },
    })
  }

  return (
    <Flex gap={10} direction={'column'} alignItems={'center'}>
      <Box>
        <form onSubmit={handleSubmit(onSubmit)}>
          <Box>
            <Flex gap={5}>
              <Field
                id="name"
                invalid={errors.name !== undefined}
                label={
                  <>
                    {t('pooling.my_lists.form.name.label')} <RequiredAsterisk />
                  </>
                }
                errorText={errors.name?.message}
              >
                <Input
                  type="text"
                  placeholder={t('pooling.my_lists.form.name.placeholder')}
                  w={300}
                  required
                  {...register('name', {
                    value: userList?.name ?? '',
                    required: t('form.required').toString(),
                  })}
                />
              </Field>
              <Field alignContent={'start'} textAlign="left">
                <PrimaryButton
                  fontFamily="heading"
                  mt={8}
                  disabled={isSubmitting}
                  type="submit"
                >
                  {(userList && t('global:save')) || t('global:new')}
                </PrimaryButton>
              </Field>
            </Flex>
          </Box>
        </form>
      </Box>

      <Box>
        <H2 my={10}>
          {t('pooling.my_lists.form.users.title', {
            count: userList?.users?.totalCount,
          })}
        </H2>
        {userList?.id && (
          <>
            {((userList?.users?.totalCount ?? 0) > 0 && (
              <>
                <UserListAvatars id={userList?.id} />
                <IconButton aria-label={t('global:add')} onClick={onOpen}>
                  <FaPlus />
                </IconButton>
              </>
            )) || (
              <motion.a
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5 }}
              >
                <Flex
                  p={5}
                  bgColor="blue.400"
                  color="white"
                  w={'500px'}
                  m={'0 auto'}
                  rounded={'xl'}
                  boxShadow={'xl'}
                  alignItems="center"
                  justifyContent="center"
                  gap={10}
                  onClick={onOpen}
                  cursor="pointer"
                >
                  <FaUserPlus size={'40'} />
                  <EmphasisText color="brand.fg">
                    {t('pooling.my_lists.form.users.empty')}
                  </EmphasisText>
                </Flex>
              </motion.a>
            )}

            <DialogRoot
              lazyMount
              open={isOpen}
              onOpenChange={() => onClose()}
              placement={'center'}
            >
              <DialogBackdrop />
              <DialogContent>
                <DialogHeader>
                  {t('pooling.my_lists.form.newUser.modal.title')}
                </DialogHeader>
                <DialogCloseTrigger />
                <DialogBody>
                  <Flex>
                    <AddUserToListByEmail
                      userListId={userList.id}
                      onSubmit={onAdd}
                    />
                  </Flex>
                </DialogBody>
              </DialogContent>
            </DialogRoot>
          </>
        )}
      </Box>
    </Flex>
  )
}
