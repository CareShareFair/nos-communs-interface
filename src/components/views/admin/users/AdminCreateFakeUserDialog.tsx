import { useLazyQuery, useMutation } from '@apollo/client/react'
import {
  Button,
  Field,
  Flex,
  IconButton,
  Image,
  Input,
  NativeSelect,
  Stack,
} from '@chakra-ui/react'
import React, { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuRefreshCw } from 'react-icons/lu'
import { toast } from 'react-toastify'

import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import {
  AdminCreateFakeUserDocument,
  AdminCreateFakeUserMutation,
  AdminCreateFakeUserSuggestionDocument,
} from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCompleted?: () => void
}

export const AdminCreateFakeUserDialog = React.memo(
  ({ open, onOpenChange, onCompleted }: Props) => {
    type FakeGender = 'male' | 'female' | 'other'
    const { t } = useTranslation()
    const [firstname, setFirstname] = useState('')
    const [lastname, setLastname] = useState('')
    const [gender, setGender] = useState<FakeGender>('other')
    const [birthDate, setBirthDate] = useState('')
    const [avatarFilename, setAvatarFilename] = useState('')
    const [avatarDataUri, setAvatarDataUri] = useState('')

    const canSubmit = true

    const getRandomGender = useCallback((): FakeGender => {
      const roll = Math.random()
      if (roll < 0.475) return 'female'
      if (roll < 0.95) return 'male'
      return 'other'
    }, [])

    const [loadSuggestion, { loading: loadingSuggestion }] = useLazyQuery(
      AdminCreateFakeUserSuggestionDocument,
      {
        fetchPolicy: 'no-cache',
      }
    )

    const applySuggestion = useCallback(
      (options?: {
        gender?: FakeGender
        avatarFilename?: string
        onlyFirstnameAndAvatar?: boolean
        onlyAvatar?: boolean
      }) => {
        void loadSuggestion({
          variables: {
            gender: options?.gender,
            avatarFilename: options?.avatarFilename,
          },
        }).then((result) => {
          const suggestion = result.data?.fakeUserSuggestion
          if (!suggestion) {
            return
          }
          if (options?.onlyAvatar) {
            setAvatarFilename(suggestion.avatarFilename ?? '')
            setAvatarDataUri(suggestion.avatarDataUri ?? '')
            return
          }
          if (options?.onlyFirstnameAndAvatar) {
            setFirstname(suggestion.firstname ?? '')
            setAvatarFilename(suggestion.avatarFilename ?? '')
            setAvatarDataUri(suggestion.avatarDataUri ?? '')
            return
          }
          setFirstname(suggestion.firstname ?? '')
          setLastname(suggestion.lastname ?? '')
          setBirthDate(suggestion.birthDate ?? '')
          setGender((suggestion.gender as FakeGender) ?? 'other')
          setAvatarFilename(suggestion.avatarFilename ?? '')
          setAvatarDataUri(suggestion.avatarDataUri ?? '')
        })
      },
      [loadSuggestion]
    )

    useEffect(() => {
      if (!open) {
        return
      }

      const selectedGender = getRandomGender()
      applySuggestion({ gender: selectedGender })
    }, [applySuggestion, getRandomGender, open])

    const handleClose = useCallback(() => {
      onOpenChange(false)
    }, [onOpenChange])

    const resetForm = useCallback(() => {
      setFirstname('')
      setLastname('')
      setGender('other')
      setBirthDate('')
      setAvatarFilename('')
      setAvatarDataUri('')
    }, [])

    const [createFakeUser, { loading }] = useMutation(
      AdminCreateFakeUserDocument,
      {
        onCompleted: (data: AdminCreateFakeUserMutation) => {
          const userSlug = data.createFakeUser?.user?.slug
          if (userSlug) {
            toast.success(
              <span>
                {t('admin:accountManagement.users.actions.createFake.success')}{' '}
                <Link
                  to={generatePath(AdminRoutes.UserEdit, { slug: userSlug })}
                  style={{ textDecoration: 'underline' }}
                >
                  {t(
                    'admin:accountManagement.users.actions.createFake.viewProfile'
                  )}
                </Link>
              </span>
            )
          } else {
            toast.success(
              t('admin:accountManagement.users.actions.createFake.success')
            )
          }
          onCompleted?.()
          resetForm()
          handleClose()
        },
        onError: (error) => {
          toast.error(
            t('admin:accountManagement.users.actions.createFake.error', {
              error: error.message,
            })
          )
        },
      }
    )

    const handleSubmit = useCallback(async () => {
      if (!canSubmit) {
        return
      }

      try {
        await createFakeUser({
          variables: {
            firstname: firstname.trim() !== '' ? firstname.trim() : undefined,
            lastname: lastname.trim() !== '' ? lastname.trim() : undefined,
            gender,
            avatarFilename: avatarFilename !== '' ? avatarFilename : undefined,
            birthDate: birthDate.trim() !== '' ? birthDate : undefined,
          },
        })
      } catch {
        // Error handled by onError
      }
    }, [
      avatarFilename,
      birthDate,
      canSubmit,
      createFakeUser,
      firstname,
      gender,
      lastname,
    ])

    return (
      <DialogRoot
        open={open}
        placement="center"
        closeOnEscape
        closeOnInteractOutside
        onOpenChange={(event: { open: boolean }) => {
          if (!event.open) {
            resetForm()
            handleClose()
          }
        }}
      >
        <DialogContent>
          <DialogCloseTrigger />
          <DialogHeader>
            {t('admin:accountManagement.users.actions.createFake.title')}
          </DialogHeader>
          <DialogBody>
            <Stack gap="4">
              <Field.Root required>
                <Field.Label>
                  {t('admin:accountManagement.users.table.gender')}
                </Field.Label>
                <NativeSelect.Root>
                  <NativeSelect.Field
                    value={gender}
                    onChange={(event) => {
                      const selectedGender = event.target.value as FakeGender
                      setGender(selectedGender)
                      applySuggestion({
                        gender: selectedGender,
                        onlyFirstnameAndAvatar: true,
                      })
                    }}
                  >
                    <option value="male">
                      {t(
                        'admin:accountManagement.users.actions.createFake.genderMale'
                      )}
                    </option>
                    <option value="female">
                      {t(
                        'admin:accountManagement.users.actions.createFake.genderFemale'
                      )}
                    </option>
                    <option value="other">
                      {t(
                        'admin:accountManagement.users.actions.createFake.genderNonBinary'
                      )}
                    </option>
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Field.Root>

              <Field.Root required>
                <Field.Label>
                  {t('admin:accountManagement.users.table.firstname')}
                </Field.Label>
                <Input
                  value={firstname}
                  onChange={(event) => setFirstname(event.target.value)}
                  placeholder={t(
                    'admin:accountManagement.users.actions.createFake.firstnamePlaceholder'
                  )}
                />
              </Field.Root>

              <Field.Root required>
                <Field.Label>
                  {t('admin:accountManagement.users.table.lastname')}
                </Field.Label>
                <Input
                  value={lastname}
                  onChange={(event) => setLastname(event.target.value)}
                  placeholder={t(
                    'admin:accountManagement.users.actions.createFake.lastnamePlaceholder'
                  )}
                />
              </Field.Root>

              <Field.Root>
                <Field.Label>
                  {t('admin:accountManagement.users.table.avatar')}
                </Field.Label>
                <Stack gap="2">
                  {avatarDataUri !== '' ? (
                    <Image
                      src={avatarDataUri}
                      alt="Suggested avatar"
                      boxSize="80px"
                      borderRadius="full"
                      objectFit="cover"
                    />
                  ) : null}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={loadingSuggestion}
                    onClick={() => {
                      applySuggestion({ gender, onlyAvatar: true })
                    }}
                  >
                    {t(
                      'admin:accountManagement.users.actions.createFake.regenerateAvatar'
                    )}
                  </Button>
                </Stack>
              </Field.Root>

              <Field.Root>
                <Field.Label>
                  {t(
                    'admin:accountManagement.users.actions.createFake.birthDate'
                  )}
                </Field.Label>
                <Input
                  type="date"
                  value={birthDate}
                  onChange={(event) => setBirthDate(event.target.value)}
                />
              </Field.Root>
            </Stack>
          </DialogBody>
          <DialogFooter>
            <Flex justify="space-between" align="center" width="100%" gap="3">
              <IconButton
                variant="outline"
                aria-label={t(
                  'admin:accountManagement.users.actions.createFake.regenerateAll'
                )}
                title={t(
                  'admin:accountManagement.users.actions.createFake.regenerateAll'
                )}
                onClick={() => {
                  applySuggestion()
                }}
                disabled={loadingSuggestion}
              >
                <LuRefreshCw />
              </IconButton>

              <Flex gap="3">
                <Button
                  variant="outline"
                  onClick={() => {
                    resetForm()
                    handleClose()
                  }}
                >
                  {t('global:cancel')}
                </Button>
                <Button
                  colorPalette="blue"
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                  loading={loading || loadingSuggestion}
                >
                  {t(
                    'admin:accountManagement.users.actions.createFake.confirm'
                  )}
                </Button>
              </Flex>
            </Flex>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    )
  }
)
