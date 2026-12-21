import 'react-phone-number-input/style.css'

import {
  Combobox,
  Portal,
  useFilter,
  useListCollection,
} from '@chakra-ui/react'
import React from 'react'
import { Controller } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { UserListFormProps } from '@/components/molecules/Form/Pooling/Material/ConditionsMaterialForm/UserListForm.types'
import { Field } from '@/components/ui/field'

export const UserListForm = ({
  control,
  options,
  ...otherSelectProps
}: UserListFormProps) => {
  const { t } = useTranslation()
  const { contains } = useFilter({ sensitivity: 'base' })
  const { collection, filter } = useListCollection({
    initialItems: options,
    filter: contains,
  })

  return (
    <Controller
      control={control}
      name={'userLists'}
      render={({
        field: { onChange, onBlur, value, name, ref },
        fieldState: { error },
      }) => (
        <Field
          label={t(`pooling.form.userList.label`)}
          errorText={error?.message}
        >
          <Combobox.Root
            name={name}
            disabled={!options}
            ref={ref}
            onValueChange={onChange}
            onBlur={onBlur}
            value={value}
            collection={collection}
            onInputValueChange={(e) => filter(e.inputValue)}
            {...otherSelectProps}
          >
            <Combobox.Control>
              <Combobox.Input
                placeholder={t(`pooling.form.userList.placeholder`)}
              />
              <Combobox.IndicatorGroup>
                <Combobox.ClearTrigger />
                <Combobox.Trigger />
              </Combobox.IndicatorGroup>
            </Combobox.Control>
            <Portal>
              <Combobox.Positioner>
                <Combobox.Content>
                  <Combobox.Empty>No items found</Combobox.Empty>
                  {options.map((item) => (
                    <Combobox.Item item={item} key={item}>
                      {item}
                      <Combobox.ItemIndicator />
                    </Combobox.Item>
                  ))}
                </Combobox.Content>
              </Combobox.Positioner>
            </Portal>
          </Combobox.Root>
        </Field>
      )}
    />
  )
}
