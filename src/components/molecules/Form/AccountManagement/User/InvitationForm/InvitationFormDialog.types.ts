export type InvitationFormValues = {
  email: string
  firstname: string
  lastname: string
  message: string
  permission: 'Member' | 'Administrator' | 'Owner'
  communityRoleSelect: string
  communityRoleCustom: string
}
