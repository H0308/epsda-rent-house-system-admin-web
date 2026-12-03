import request from '@/utils/http'
import type { AccountType, EnableStatus } from '@/enums/authEnum'

const base = '/api/admin/auth'
const admins = `${base}/admins`
const users = `${base}/users`
const roles = `${base}/roles`
const permissions = `${base}/permissions`

export function fetchAdminPage(params: Api.SystemManage.AccountPageQuery) {
  return request.get<Api.Common.PaginatedResponse<Api.SystemManage.AdminAccountVO>>({
    url: `${admins}/page`,
    params
  })
}

export function fetchUserPage(params: Api.SystemManage.AccountPageQuery) {
  return request.get<Api.Common.PaginatedResponse<Api.SystemManage.UserAccountVO>>({
    url: `${users}/page`,
    params
  })
}

export function createAdmin(data: Api.SystemManage.AdminCreateRequest) {
  return request.post<string>({ url: `${admins}/create`, data, showSuccessMessage: true })
}

export function updateAdmin(id: string, data: Api.SystemManage.AdminUpdateRequest) {
  return request.put<void>({ url: `${admins}/${id}`, data, showSuccessMessage: true })
}

export function accountActions(accountType: AccountType) {
  const url = accountType === 'ADMIN' ? admins : users

  return {
    resetAvatar(id: string) {
      return request.put<string>({ url: `${url}/${id}/avatar/reset`, showSuccessMessage: true })
    },
    resetPassword(id: string) {
      return request.put<void>({ url: `${url}/${id}/password/reset` })
    },
    updateStatus(id: string, status: EnableStatus) {
      return request.put<void>({
        url: `${url}/${id}/status`,
        data: { status },
        showSuccessMessage: true
      })
    },
    remove(id: string) {
      return request.del<void>({ url: `${url}/${id}`, showSuccessMessage: true })
    },
    assignRoles(id: string, data: Api.SystemManage.AssignRolesRequest) {
      return request.put<void>({ url: `${url}/${id}/roles`, data, showSuccessMessage: true })
    }
  }
}

export function fetchGetRoleList(accountType?: AccountType) {
  return request.get<Api.SystemManage.RoleVO[]>({ url: `${roles}/list`, params: { accountType } })
}

export function createRole(data: Api.SystemManage.RoleSaveRequest) {
  return request.post<string>({ url: `${roles}/create`, data, showSuccessMessage: true })
}

export function updateRole(id: string, data: Api.SystemManage.RoleSaveRequest) {
  return request.put<void>({ url: `${roles}/${id}`, data, showSuccessMessage: true })
}

export function deleteRole(id: string) {
  return request.del<void>({ url: `${roles}/${id}`, showSuccessMessage: true })
}

export function assignPermissions(id: string, data: Api.SystemManage.AssignPermissionsRequest) {
  return request.put<void>({
    url: `${roles}/${id}/permissions`,
    data,
    showSuccessMessage: true
  })
}

export function fetchPermissionTree(accountType?: AccountType) {
  return request.get<Api.SystemManage.PermissionTreeVO[]>({
    url: `${permissions}/tree`,
    params: { accountType }
  })
}

export function createPermission(data: Api.SystemManage.PermissionSaveRequest) {
  return request.post<string>({ url: `${permissions}/create`, data, showSuccessMessage: true })
}

export function updatePermission(id: string, data: Api.SystemManage.PermissionSaveRequest) {
  return request.put<void>({ url: `${permissions}/${id}`, data, showSuccessMessage: true })
}

export function deletePermission(id: string) {
  return request.del<void>({ url: `${permissions}/${id}`, showSuccessMessage: true })
}
