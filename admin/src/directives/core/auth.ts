import type { App, Directive, DirectiveBinding } from 'vue'
import { router } from '@/router'
import { useUserStore } from '@/store/modules/user'
import { hasAuthPermission } from '@/hooks/core/useAuth'

export type AuthDirective = Directive<HTMLElement, string | undefined>

function checkAuthPermission(el: HTMLElement, binding: DirectiveBinding<string | undefined>) {
  const { info } = useUserStore()
  const { authList } = router.currentRoute.value.meta
  const allowed = !binding.value || hasAuthPermission(binding.value, info.permissions, authList)
  el.style.display = allowed ? '' : 'none'
}

export function setupAuthDirective(app: App) {
  const authDirective: AuthDirective = {
    mounted: checkAuthPermission,
    updated: checkAuthPermission
  }
  app.directive('auth', authDirective)
}
