import { formatIsoDateToDisplay } from '@/utils/date'

/**
 * Badge colour of a licence or billing status. Statuses arrive as GraphQL enum names
 * (`TO_PAY`, `AWAITING_TRANSFER`, …), compared lower-cased.
 */
export const getSubscriptionStatusColor = (status?: string | null) => {
  switch (status?.toLowerCase()) {
    case 'active':
    case 'paid':
      return 'green'
    case 'processing':
      return 'blue'
    case 'trial':
    case 'trialing':
    case 'to_pay':
    case 'awaiting_transfer':
    case 'waiting_payment':
    case 'pending':
      return 'yellow'
    case 'canceled':
    case 'past_due':
    case 'unpaid':
    case 'failed':
    case 'formal_noticed':
    case 'suspended':
    case 'stopped':
    case 'expired':
      return 'red'
    default:
      return 'gray'
  }
}

export const formatPlanLabel = (plan?: {
  name?: string | null
  slug?: string | null
}) => {
  const name = plan?.name?.trim()
  if (name) return name
  const slug = plan?.slug?.trim()
  if (!slug) return null
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export const formatSubscriptionDate = (
  value: string | null | undefined,
  language: string,
  fallback: string
) => {
  if (!value) return fallback
  const formatted = formatIsoDateToDisplay(value, language)
  return formatted || value
}

/** Payment methods the billing service reports, as `NetworkSubscription.paymentMethod`. */
const PAYMENT_METHODS = [
  'credit_card',
  'sepa_direct_debit',
  'bank_transfer',
] as const

/**
 * How the licence is paid, in the reader's language. The billing service sends a code and a
 * language-neutral detail (the masked card or account); an older one sent only a ready-made
 * label, shown as it is.
 */
export const describePaymentMethod = (
  t: (key: string, options?: Record<string, unknown>) => string,
  method?: string | null,
  detail?: string | null
): string | null => {
  if (!method || !(PAYMENT_METHODS as readonly string[]).includes(method)) {
    return detail ?? null
  }
  // A card's detail already names it ("Visa •••• 4242").
  if (method === 'credit_card' && detail) {
    return detail
  }

  return t(`networks.edit.subscription.billing.method.${method}`, {
    context: detail ? 'detail' : undefined,
    detail,
  })
}
