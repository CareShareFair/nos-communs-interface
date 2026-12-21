import {
  inUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'

import { MyBookingsViewBase } from './MyBookingsViewBase'

export const MyBookingsAsOwnerPage = () => <MyBookingsViewBase role="owner" />

export const MyBookingsAsOwnerView = inUserSpace((_props: WithUserProps) => (
  <MyBookingsAsOwnerPage />
))
