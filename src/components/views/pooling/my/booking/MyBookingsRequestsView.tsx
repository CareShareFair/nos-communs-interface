import { useAuth } from '@/auth/useAuth'
import {
  inUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'

import { MyBookingsViewBase } from './MyBookingsViewBase'

export const MyBookingsRequestsPage = () => {
  const { user } = useAuth()
  if (!user) {
    return null
  }
  return <MyBookingsViewBase role="applicant" slug={user.slug} />
}

export const MyBookingsRequestsView = inUserSpace(({ user }: WithUserProps) => (
  <MyBookingsViewBase role="applicant" slug={user.slug} />
))
