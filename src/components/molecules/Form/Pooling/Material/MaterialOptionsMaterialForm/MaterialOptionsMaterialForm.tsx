import { VStack } from '@chakra-ui/react'

import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { MaterialOptionStockSettingsDialog } from '@/components/molecules/Form/Pooling/Material/MaterialOptionStockSettingsDialog'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogRoot,
} from '@/components/ui/dialog'

import { MaterialOptionDialogAccessorySection } from './dialog/MaterialOptionDialogAccessorySection'
import { MaterialOptionDialogBasicConsumableForm } from './dialog/MaterialOptionDialogBasicConsumableForm'
import { MaterialOptionDialogWizardFooterHints } from './dialog/MaterialOptionDialogWizardFooterHints'
import { MaterialOptionKindWizardStep } from './dialog/MaterialOptionKindWizardStep'
import { useMaterialOptionsMaterialForm } from './hooks/useMaterialOptionsMaterialForm'
import { MaterialOptionsList } from './list/MaterialOptionsList'
import type { MaterialOptionsMaterialFormProps } from './model/materialOptionsModel'

export const MaterialOptionsMaterialForm = (
  props: MaterialOptionsMaterialFormProps
) => {
  const v = useMaterialOptionsMaterialForm(props)

  return (
    <VStack align="stretch" gap={4} maxW="full">
      <MaterialOptionsList
        listMaxH={v.listMaxH}
        loading={v.loading}
        rows={v.rows}
        cardBg={v.cardBg}
        cardBorder={v.cardBorder}
        cardHoverBg={v.cardHoverBg}
        deleting={v.deleting}
        formIsSubmitting={v.isSubmitting}
        activeDisplayForRow={v.activeDisplayForRow}
        onRowClick={v.openEditDialog}
        onStockClick={(r, e) => {
          e.stopPropagation()
          v.setStockSettingsRow(r)
        }}
        onDeleteClick={v.onDeleteRowClick}
        onActiveChange={v.onActiveChange}
        onOpenCreate={v.openCreateDialog}
      />

      <MaterialOptionStockSettingsDialog
        open={v.stockSettingsRow !== null}
        onOpenChange={v.onStockSettingsDialogOpenChange}
        row={v.stockSettingsRow}
        materialSlug={v.materialSlug ?? undefined}
        onSaved={() => void v.refetch()}
      />

      <ConfirmDialog
        title={v.t('global:delete')}
        description={v.t('pooling.form.addons.deleteConfirm')}
        progressText="global:progress"
        onConfirm={v.handleConfirmDelete}
        open={v.deleteTarget !== null}
        setOpen={(open) => {
          if (!open && !v.deleting) {
            v.setDeleteTarget(null)
          }
        }}
        isActive={v.deleting}
        progress={{
          completed: 0,
          total: 1,
          percentage: v.deleting ? 50 : 0,
        }}
      />

      <DialogRoot
        lazyMount
        open={v.dialogOpen}
        onOpenChange={(e: { open: boolean }) => {
          v.setDialogOpen(e.open)
          if (!e.open) v.resetForm()
        }}
        placement="center"
        closeOnEscape
        initialFocusEl={() =>
          !v.editingId && v.createWizardStep === 'pickKind'
            ? v.kindPickerFirstRadioRef.current
            : null
        }
      >
        <DialogContent
          bg={v.dialogBg}
          maxW={
            v.showCreateKindPicker
              ? { base: 'full', sm: 'min(94vw, 48rem)' }
              : {
                  base: 'full',
                  sm: 'min(96vw, 72rem)',
                }
          }
          w="full"
          maxH="90vh"
          display="flex"
          flexDirection="column"
          zIndex={1600}
        >
          <DialogCloseTrigger />
          <DialogBody overflowY="auto" flex="1" minH={0} pt={10} pb={6} px={6}>
            {v.showCreateKindPicker ? (
              <MaterialOptionKindWizardStep
                onWizardPickKeyDown={v.onWizardPickKeyDown}
                pickedKindForCreate={v.pickedKindForCreate}
                onPickedKindChange={v.setPickedKindForCreate}
                kindPickerFirstRadioRef={v.kindPickerFirstRadioRef}
                onGoNext={v.goCreateWizardNext}
                wizardDetailKind={v.wizardDetailKind}
                WizardDetailIco={v.WizardDetailIco}
                wizardDetailPoints={v.wizardDetailPoints}
              />
            ) : v.formIsAccessory ? (
              <MaterialOptionDialogAccessorySection
                optionKindForBanner={v.optionKindForBanner}
                editingId={v.editingId}
                showAccessoryLinkedPicker={v.showAccessoryLinkedPicker}
                accessoryCatalogSearch={v.accessoryCatalogSearch}
                setAccessoryCatalogSearch={v.setAccessoryCatalogSearch}
                accessoryCatalogPickerItems={v.accessoryCatalogPickerItems}
                accessoryCatalogLoading={v.accessoryCatalogLoading}
                debouncedAccessoryCatalogSearch={
                  v.debouncedAccessoryCatalogSearch
                }
                selectedAccessoryCatalogItems={v.selectedAccessoryCatalogItems}
                draft={v.draft}
                setDraft={v.setDraft}
                quantityGroupBorder={v.quantityGroupBorder}
                quantityGroupBg={v.quantityGroupBg}
                accessoryCardLoading={v.accessoryCardLoading}
                accessoryCardError={v.accessoryCardError}
                accessoryPreviewMaterial={v.accessoryPreviewMaterial}
                showMinMaxPerUnitBox={v.showMinMaxPerUnitBox}
                linkedMaterialStockManaged={v.linkedMaterialStockManaged}
                showSimpleInclusionBlock={v.showSimpleInclusionBlock}
                formIsConsumable={v.formIsConsumable}
                saveButtonDisabled={v.saveButtonDisabled}
                creating={v.creating}
                updating={v.updating}
                uploadingOptionImages={v.uploadingOptionImages}
                onSave={v.onSave}
                goCreateWizardBack={v.goCreateWizardBack}
              />
            ) : (
              <MaterialOptionDialogBasicConsumableForm
                editingId={v.editingId}
                optionKindForBanner={v.optionKindForBanner}
                draft={v.draft}
                setDraft={v.setDraft}
                pricingFieldError={v.pricingFieldError}
                setPricingFieldError={v.setPricingFieldError}
                flatFeeInputRef={v.flatFeeInputRef}
                percentInputRef={v.percentInputRef}
                quantityGroupBorder={v.quantityGroupBorder}
                quantityGroupBg={v.quantityGroupBg}
                linkedMaterialStockManaged={v.linkedMaterialStockManaged}
                showQuantitiesHeadSection={v.showQuantitiesHeadSection}
                hasSecondaryOptionFields={v.hasSecondaryOptionFields}
                showStockManagementSwitch={v.showStockManagementSwitch}
                showConsumableStockField={v.showConsumableStockField}
                showMinMaxPerUnitBox={v.showMinMaxPerUnitBox}
                showBasicOptionStockField={v.showBasicOptionStockField}
                showSimpleInclusionBlock={v.showSimpleInclusionBlock}
                formIsConsumable={v.formIsConsumable}
                editingRowImages={v.editingRowImages}
                pendingOptionImages={v.pendingOptionImages}
                setPendingOptionImages={v.setPendingOptionImages}
                onImagesUpdated={() => void v.refetch()}
                saveButtonDisabled={v.saveButtonDisabled}
                creating={v.creating}
                updating={v.updating}
                uploadingOptionImages={v.uploadingOptionImages}
                onSave={v.onSave}
                goCreateWizardBack={v.goCreateWizardBack}
              />
            )}
            {v.showCreateKindPicker ? (
              <MaterialOptionDialogWizardFooterHints
                borderTopColor={v.dialogKeyboardHintBorder}
              />
            ) : null}
          </DialogBody>
        </DialogContent>
      </DialogRoot>
    </VStack>
  )
}
