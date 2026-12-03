import { useRoute } from 'vue-router'
import { useUserStore } from '@/store/modules/user'
import { allAuthPermission } from '@/constants/authPermissions'

export function hasAuthPermission(
  auth: string,
  permissions: readonly string[] = [],
  authList?: unknown
): boolean {
  return (
    permissions.includes(allAuthPermission) ||
    permissions.includes(auth) ||
    (Array.isArray(authList) && authList.some((item) => item?.authMark === auth))
  )
}

export function useAuth() {
  const route = useRoute()
  const userStore = useUserStore()

  return {
    hasAuth: (auth: string) =>
      hasAuthPermission(auth, userStore.info.permissions, route.meta.authList)
  }
}
