import type { TFunction } from 'i18next'
import { LuBoxes, LuLayers, LuLink2 } from 'react-icons/lu'

import type { MaterialOptionImageNode } from '@/components/molecules/Form/Pooling/Material/MaterialOptionImagesField'
import {
  type MaterialBookingOptionsListQuery,
  type MaterialOptionConsumable,
  MaterialOptionPricingType,
} from '@/graphql/api/generated'
import {
  materialOptionDisplayDescription,
  materialOptionDisplayTitle,
} from '@/utils/materialOptionDisplay'

import type { Draft, DraftOptionKind } from '../model/materialOptionsModel'

type MaterialBookingOptionsListEdge = NonNullable<
  NonNullable<
    NonNullable<MaterialBookingOptionsListQuery['material']>['materialOptions']
  >['edges']
>[number]

/** Option node from `materialBookingOptionsList` (same shape as `MaterialOptionPolymorphicFields`). */
export type MaterialBookingOptionListNode = NonNullable<
  MaterialBookingOptionsListEdge['node']
>

export type MaterialOptionGqlKind = NonNullable<
  MaterialBookingOptionListNode['__typename']
>

export type MaterialBookingOptionListNodeBasicOrConsumable = Exclude<
  MaterialBookingOptionListNode,
  { __typename: 'MaterialOptionAccessory' }
>

export type MaterialOptionListRowAccessoryLinkedMaterial = Extract<
  MaterialBookingOptionListNode,
  { __typename: 'MaterialOptionAccessory' }
>['linkedMaterial']

/** Loose UUID (v1–v7 hex) for query param; GraphQL `id` may be an IRI containing this segment. */
export const RAW_OPTION_UUID_PARAM =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function materialOptionRowIdMatchesStockParam(
  graphQlId: string,
  param: string
): boolean {
  const p = param.trim()
  if (p === '' || graphQlId === '') {
    return false
  }
  if (graphQlId === p) {
    return true
  }
  return RAW_OPTION_UUID_PARAM.test(p) && graphQlId.includes(p)
}

export function parseOptionFlatFeeCents(decimalInput: string): number | null {
  const normalized = decimalInput.replace(',', '.').trim()
  if (normalized === '') return null
  const n = Number.parseFloat(normalized)
  if (Number.isNaN(n)) return null
  return Math.round(n * 100)
}

export function parseOptionPercentBps(percentStr: string): number | null {
  const n = Number.parseFloat(percentStr.replace(',', '.').trim())
  if (Number.isNaN(n) || n < 0 || n > 100) return null
  return Math.round(n * 100)
}

export function floorForOptionMaxQtyPerUnit(minQuantityDraft: string): number {
  const raw = minQuantityDraft.trim()
  const minQ = raw === '' ? 0 : Number.parseInt(raw, 10)
  if (Number.isNaN(minQ) || minQ < 0) {
    return 1
  }
  return Math.max(1, minQ)
}

export function clampMaxQtyInputToFloor(
  maxDraft: string,
  minQuantityDraft: string
): string {
  const floor = floorForOptionMaxQtyPerUnit(minQuantityDraft)
  const t = maxDraft.trim()
  if (t === '') {
    return ''
  }
  const n = Number.parseInt(t, 10)
  if (Number.isNaN(n)) {
    return maxDraft
  }
  if (n < floor) {
    return String(floor)
  }
  return maxDraft
}

export const emptyDraft = (): Draft => ({
  optionKind: 'consumable',
  linkedMaterialId: null,
  linkedMaterialLabel: null,
  linkedMaterialInstanceManagementEnabled: null,
  title: '',
  description: '',
  consumable: false,
  pricingType: MaterialOptionPricingType.Flat,
  flatFee: '',
  percent: '',
  maxQuantityPerBooking: '',
  stockQuantity: '',
  minQuantityPerBooking: '0',
  hasStockManagement: true,
  refundableIfUnused: true,
})

export function draftAfterChoosingKind(k: DraftOptionKind): Draft {
  const d = emptyDraft()
  return {
    ...d,
    optionKind: k,
    hasStockManagement: k === 'consumable',
    consumable: k === 'consumable',
    linkedMaterialId: k === 'accessory' ? d.linkedMaterialId : null,
    linkedMaterialLabel: k === 'accessory' ? d.linkedMaterialLabel : null,
    linkedMaterialInstanceManagementEnabled:
      k === 'accessory' ? d.linkedMaterialInstanceManagementEnabled : null,
    pricingType:
      k === 'accessory' ? MaterialOptionPricingType.Flat : d.pricingType,
    flatFee: k === 'accessory' ? '' : d.flatFee,
    percent: k === 'accessory' ? '' : d.percent,
  }
}

export function optionKindWizardTitleKey(k: DraftOptionKind): string {
  switch (k) {
    case 'basic':
      return 'pooling.form.addons.wizard.basicCardTitle'
    case 'consumable':
      return 'pooling.form.addons.wizard.consumableCardTitle'
    case 'accessory':
      return 'pooling.form.addons.wizard.accessoryCardTitle'
    default:
      return 'pooling.form.addons.wizard.basicCardTitle'
  }
}

export function optionKindWizardDetailIcon(k: DraftOptionKind) {
  switch (k) {
    case 'basic':
      return LuLayers
    case 'consumable':
      return LuBoxes
    case 'accessory':
      return LuLink2
    default:
      return LuLayers
  }
}

export function optionKindCardBodyKey(k: DraftOptionKind): string {
  switch (k) {
    case 'basic':
      return 'pooling.form.addons.wizard.basicCardBody'
    case 'consumable':
      return 'pooling.form.addons.wizard.consumableCardBody'
    case 'accessory':
      return 'pooling.form.addons.wizard.accessoryCardBody'
    default:
      return 'pooling.form.addons.wizard.basicCardBody'
  }
}

export function optionKindDetailPointsKey(k: DraftOptionKind): string {
  switch (k) {
    case 'basic':
      return 'pooling.form.addons.wizard.basicDetailPoints'
    case 'consumable':
      return 'pooling.form.addons.wizard.consumableDetailPoints'
    case 'accessory':
      return 'pooling.form.addons.wizard.accessoryDetailPoints'
    default:
      return 'pooling.form.addons.wizard.basicDetailPoints'
  }
}

export function gqlTypenameToDraftKind(t: string | undefined): DraftOptionKind {
  if (t === 'MaterialOptionBasic') return 'basic'
  if (t === 'MaterialOptionAccessory') return 'accessory'
  return 'consumable'
}

export function firstMaterialOptionThumbUrl(
  images: MaterialOptionImageNode[]
): string | null {
  for (const img of images) {
    const u = img.originalContentUrl ?? img.contentUrl
    if (u && String(u).trim() !== '') {
      return u
    }
  }
  return null
}

export function materialOptionImagesFromQueryNode(
  n: MaterialBookingOptionListNodeBasicOrConsumable
): MaterialOptionImageNode[] {
  const out: MaterialOptionImageNode[] = []
  const edges = n.images?.edges
  if (!edges) {
    return out
  }
  for (const ie of edges) {
    const node = ie?.node
    if (node?.id) {
      out.push({
        id: node.id,
        contentUrl: node.contentUrl,
        originalContentUrl: node.originalContentUrl,
      })
    }
  }
  return out
}

export function materialOptionImagesFromLinkedMaterial(
  lm: MaterialOptionListRowAccessoryLinkedMaterial | null | undefined
): MaterialOptionImageNode[] {
  const out: MaterialOptionImageNode[] = []
  for (const ie of lm?.images?.edges ?? []) {
    const node = ie?.node
    if (node?.id) {
      out.push({
        id: node.id,
        contentUrl: node.contentUrl,
        originalContentUrl: node.originalContentUrl,
      })
    }
  }
  return out
}

export function formatMaterialOptionPricingLabel(
  row: {
    typename: MaterialOptionGqlKind
    pricingType: MaterialOptionPricingType
    flatFeeCents?: number | null
    percentOfBookingBps?: number | null
  },
  t: TFunction
): string {
  if (row.typename === 'MaterialOptionAccessory') {
    return t('pooling.form.addons.fields.accessoryPricingNote')
  }
  if (
    row.pricingType === MaterialOptionPricingType.Flat &&
    row.flatFeeCents != null
  ) {
    return t('pooling.form.addons.pricingFlat', {
      amount: (row.flatFeeCents / 100).toFixed(2),
    })
  }
  if (
    row.pricingType === MaterialOptionPricingType.PercentOfBooking &&
    row.percentOfBookingBps != null
  ) {
    return t('pooling.form.addons.pricingPercent', {
      percent: (row.percentOfBookingBps / 100).toFixed(2),
    })
  }
  return '—'
}

export function buildMaterialOptionRows(
  data: MaterialBookingOptionsListQuery | null | undefined
) {
  const edges = data?.material?.materialOptions?.edges ?? []
  return edges
    .map((e) => e?.node)
    .filter((n): n is MaterialBookingOptionListNode => n != null)
    .map((n) => {
      const rawTn = n.__typename
      const typename: MaterialOptionGqlKind =
        rawTn === 'MaterialOptionBasic' ||
        rawTn === 'MaterialOptionConsumable' ||
        rawTn === 'MaterialOptionAccessory'
          ? rawTn
          : 'MaterialOptionConsumable'
      const consumable =
        n.__typename === 'MaterialOptionConsumable' ? !!n.consumable : false
      const stockQuantity =
        n.__typename === 'MaterialOptionConsumable' ||
        n.__typename === 'MaterialOptionBasic'
          ? n.stockQuantity
          : undefined
      const stockAlertThreshold =
        n.__typename === 'MaterialOptionConsumable' ||
        n.__typename === 'MaterialOptionBasic'
          ? n.stockAlertThreshold
          : null
      const linkedMaterial =
        n.__typename === 'MaterialOptionAccessory' ? n.linkedMaterial : null
      const allowBookingBeyondProjectedStock =
        n.__typename === 'MaterialOptionConsumable'
          ? (n as MaterialOptionConsumable).allowBookingBeyondProjectedStock
          : undefined
      return {
        id: n.id,
        active: n.active,
        typename,
        title: materialOptionDisplayTitle(n),
        description: materialOptionDisplayDescription(n),
        consumable,
        pricingType:
          n.__typename === 'MaterialOptionAccessory'
            ? MaterialOptionPricingType.Flat
            : (n.pricingType ?? MaterialOptionPricingType.Flat),
        flatFeeCents:
          n.__typename === 'MaterialOptionAccessory' ? 0 : n.flatFeeCents,
        percentOfBookingBps:
          n.__typename === 'MaterialOptionAccessory'
            ? null
            : n.percentOfBookingBps,
        maxQuantityPerBooking: n.maxQuantityPerBooking,
        stockQuantity,
        stockAlertThreshold: stockAlertThreshold ?? null,
        optional: n.optional,
        enabledByDefault: n.enabledByDefault,
        minQuantityPerBooking: n.minQuantityPerBooking,
        hasStockManagement: n.hasStockManagement ?? true,
        refundableIfUnused: n.refundableIfUnused,
        linkedMaterial,
        images:
          n.__typename === 'MaterialOptionAccessory'
            ? materialOptionImagesFromLinkedMaterial(n.linkedMaterial)
            : materialOptionImagesFromQueryNode(n),
        allowBookingBeyondProjectedStock,
      }
    })
}

export type MaterialOptionListRow = ReturnType<
  typeof buildMaterialOptionRows
>[number]
