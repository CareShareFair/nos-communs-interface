import { Grid, Heading, Input, Text, Textarea, VStack } from '@chakra-ui/react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { AddressSearch } from '@/components/atoms/Form/AddressSearch/AddressSearch'
import { AddressChangedEvent } from '@/components/atoms/Form/AddressSearch/types'
import { MapProvider } from '@/components/atoms/Form/MapContext'
import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

import {
  EditMaterialFormFormValues,
  MATERIAL_INSTANCE_STATUSES,
} from '../../types'
import { UnitVariantFields } from './UnitVariantFields'

const toWktPoint = (lat: number, lng: number, altitude = 0): string =>
  `SRID=4326;POINT(${lng} ${lat} ${altitude})`

interface EditInstanceDialogProps {
  open: boolean
  onClose: () => void
  index: number
}

export const EditInstanceDialog = ({
  open,
  onClose,
  index,
}: EditInstanceDialogProps) => {
  const { t } = useTranslation()
  const { register, watch, setValue } =
    useFormContext<EditMaterialFormFormValues>()
  const node = watch(`instancesDraft.${index}`)

  const handleAddressChanged = (event: AddressChangedEvent) => {
    if (event.coordinates) {
      setValue(
        `instancesDraft.${index}.location`,
        toWktPoint(event.coordinates.lat, event.coordinates.lng),
        { shouldDirty: true }
      )
      setValue(`instancesDraft.${index}.latitude`, event.coordinates.lat, {
        shouldDirty: true,
      })
      setValue(`instancesDraft.${index}.longitude`, event.coordinates.lng, {
        shouldDirty: true,
      })
    }
    if (event.address) {
      setValue(`instancesDraft.${index}.address`, event.address, {
        shouldDirty: true,
      })
    }
    if (event.city) {
      setValue(`instancesDraft.${index}.city`, event.city, {
        shouldDirty: true,
      })
    }
    if (event.postalCode) {
      setValue(`instancesDraft.${index}.postalCode`, event.postalCode, {
        shouldDirty: true,
      })
    }
    if (event.country) {
      setValue(`instancesDraft.${index}.country`, event.country, {
        shouldDirty: true,
      })
    }
    if (event.countryCode) {
      setValue(`instancesDraft.${index}.countryCode`, event.countryCode, {
        shouldDirty: true,
      })
    }
  }

  return (
    <DialogRoot
      open={open}
      onOpenChange={(e) => {
        if (!e.open) onClose()
      }}
      size="lg"
      closeOnInteractOutside={false}
      trapFocus={false}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('pooling.form.options.instances.editDialog.title', {
              number: index + 1,
            })}
          </DialogTitle>
          <DialogCloseTrigger />
        </DialogHeader>
        <DialogBody>
          <VStack align="stretch" gap={5}>
            {/* General section */}
            <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={4}>
              <Field label={t('pooling.form.options.instances.serialNumber')}>
                <Input
                  {...register(`instancesDraft.${index}.serialNumber`)}
                  placeholder={t(
                    'pooling.form.options.instances.serialNumberPlaceholder'
                  )}
                />
              </Field>
              <Field label={t('pooling.form.options.instances.status')}>
                <NativeSelectRoot>
                  <NativeSelectField
                    {...register(`instancesDraft.${index}.status`)}
                    items={MATERIAL_INSTANCE_STATUSES.map((status) => ({
                      value: status,
                      label: t(
                        `pooling.form.options.instances.statusLabels.${status}`
                      ),
                    }))}
                  />
                </NativeSelectRoot>
              </Field>
            </Grid>

            <UnitVariantFields index={index} />

            {/* Administrative section */}
            <Heading size="sm" color="fg.muted" mt={2}>
              {t('pooling.form.options.instances.editDialog.adminSection')}
            </Heading>

            <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={4}>
              <Field
                label={t('pooling.form.options.instances.purchasePrice')}
                helperText={t(
                  'pooling.form.options.instances.purchasePriceHelper'
                )}
              >
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  {...register(`instancesDraft.${index}.purchasePrice`)}
                />
              </Field>
              <Field label={t('pooling.form.options.instances.acquiredAt')}>
                <Input
                  type="date"
                  {...register(`instancesDraft.${index}.acquiredAt`)}
                />
              </Field>
            </Grid>

            {/* Location section */}
            <Heading size="sm" color="fg.muted" mt={2}>
              {t('pooling.form.options.instances.editDialog.locationSection')}
            </Heading>

            <Field label={t('pooling.form.options.instances.location')}>
              <MapProvider>
                <AddressSearch
                  mode="light"
                  placeholder={t(
                    'pooling.form.options.instances.locationPlaceholder'
                  )}
                  defaultValue={{
                    address: node?.address || '',
                    latitude:
                      node?.latitude != null ? String(node.latitude) : null,
                    longitude:
                      node?.longitude != null ? String(node.longitude) : null,
                  }}
                  onAddressChanged={handleAddressChanged}
                />
              </MapProvider>
            </Field>

            <input
              type="hidden"
              {...register(`instancesDraft.${index}.address`)}
            />
            <input
              type="hidden"
              {...register(`instancesDraft.${index}.city`)}
            />
            <input
              type="hidden"
              {...register(`instancesDraft.${index}.postalCode`)}
            />
            <input
              type="hidden"
              {...register(`instancesDraft.${index}.country`)}
            />
            <input
              type="hidden"
              {...register(`instancesDraft.${index}.countryCode`)}
            />
            <input
              type="hidden"
              {...register(`instancesDraft.${index}.location`)}
            />
            <input
              type="hidden"
              {...register(`instancesDraft.${index}.latitude`)}
            />
            <input
              type="hidden"
              {...register(`instancesDraft.${index}.longitude`)}
            />

            {node?.address && (
              <Grid
                templateColumns={{ base: '1fr', md: '1fr 1fr 1fr' }}
                gap={3}
              >
                <Text fontSize="xs" color="fg.muted">
                  {node.address}
                </Text>
                <Text fontSize="xs" color="fg.muted">
                  {[node.postalCode, node.city].filter(Boolean).join(' ')}
                </Text>
                <Text fontSize="xs" color="fg.muted">
                  {node.country}
                </Text>
              </Grid>
            )}

            <Field label={t('pooling.form.options.instances.preciseLocation')}>
              <Input
                {...register(`instancesDraft.${index}.preciseLocation`)}
                placeholder={t(
                  'pooling.form.options.instances.preciseLocationPlaceholder'
                )}
              />
            </Field>

            {/* Maintenance section */}
            <Heading size="sm" color="fg.muted" mt={2}>
              {t(
                'pooling.form.options.instances.editDialog.maintenanceSection'
              )}
            </Heading>

            <Field label={t('pooling.form.options.instances.condition')}>
              <NativeSelectRoot>
                <NativeSelectField
                  {...register(`instancesDraft.${index}.condition`)}
                  items={[
                    {
                      value: '',
                      label: t(
                        'pooling.form.options.instances.conditionOptions.unspecified'
                      ),
                    },
                    {
                      value: 'new',
                      label: t(
                        'pooling.form.options.instances.conditionOptions.new'
                      ),
                    },
                    {
                      value: 'excellent',
                      label: t(
                        'pooling.form.options.instances.conditionOptions.excellent'
                      ),
                    },
                    {
                      value: 'good',
                      label: t(
                        'pooling.form.options.instances.conditionOptions.good'
                      ),
                    },
                    {
                      value: 'fair',
                      label: t(
                        'pooling.form.options.instances.conditionOptions.fair'
                      ),
                    },
                    {
                      value: 'worn',
                      label: t(
                        'pooling.form.options.instances.conditionOptions.worn'
                      ),
                    },
                  ]}
                />
              </NativeSelectRoot>
            </Field>

            <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={4}>
              <Field
                label={t('pooling.form.options.instances.lastTechnicalCheck')}
              >
                <Input
                  type="date"
                  {...register(`instancesDraft.${index}.lastTechnicalCheck`)}
                />
              </Field>
              <Field
                label={t('pooling.form.options.instances.nextScheduledCheck')}
              >
                <Input
                  type="date"
                  {...register(`instancesDraft.${index}.nextScheduledCheck`)}
                />
              </Field>
            </Grid>

            <Field label={t('pooling.form.options.instances.maintenanceNotes')}>
              <Textarea
                {...register(`instancesDraft.${index}.maintenanceNotes`)}
                placeholder={t(
                  'pooling.form.options.instances.maintenanceNotesPlaceholder'
                )}
                rows={3}
              />
            </Field>
          </VStack>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('global:close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
