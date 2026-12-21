import { useMutation, useQuery } from '@apollo/client/react'
import { Box, Flex, Heading, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaChevronRight } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import {
  EditUserListForm,
  UserListFormValues,
} from '@/components/molecules/Form/AccountManagement/UserList/EditUserListForm'
import { inUserSpace } from '@/components/templates/AccountManagement/inUserSpace'
import {
  MyListEditViewDocument,
  UpdateUserListDocument,
} from '@/graphql/api/generated'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useNavigate, useParams } from '@/routing'

const MyListEdit = () => {
  const { slug } = useParams<{ slug: string }>()
  const { t } = useTranslation()
  const variables = {
    id: `/user_lists/${slug}`,
  }
  const { data, loading } = useQuery(MyListEditViewDocument, {
    variables,
  })
  const [updateUserList] = useMutation(UpdateUserListDocument)
  const navigate = useNavigate()
  if (loading) {
    return <FullScreenLoader />
  }

  const handleSubmit = (value: UserListFormValues) => {
    updateUserList({
      variables: {
        input: {
          id: `/user_lists/${slug}`,
          name: value.name,
        },
      },
    }).then((r) => {
      if (r.data?.updateUserList?.userList) {
        toast.success(t('toasts:pooling.my_lists.edit.success'))
      } else {
        toast.error(t('toasts:pooling.my_lists.edit.error'))
      }
      if (
        r.data?.updateUserList?.userList?.slug &&
        slug !== r.data?.updateUserList?.userList?.slug
      ) {
        navigate(
          generatePath(UserRoutes.EditMyList, {
            slug: r.data?.updateUserList?.userList?.slug,
          })
        )
      }
    })
  }

  if (data?.userList) {
    return (
      <>
        <Meta title={t('pooling.my_lists.edit.meta.title')} />

        <Box textAlign="center" fontSize="xl" w="100%">
          <Heading my={4}>
            <Flex alignItems="center" gap={3}>
              <Link to={UserRoutes.MyLists}>
                {t('pooling.my_lists.index.title')}
              </Link>
              <FaChevronRight />
              <Text color="brand.fg">{data.userList.name}</Text>
            </Flex>
          </Heading>

          <EditUserListForm
            userList={data.userList}
            variables={variables}
            onSubmit={(value) => handleSubmit(value)}
          />
        </Box>
      </>
    )
  }
  return <FullScreenLoader />
}

export const MyListEditView = inUserSpace(MyListEdit)
