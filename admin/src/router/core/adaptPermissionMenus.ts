import { EnableStatusCode, PermissionTypeCode } from '@/enums/authEnum'
import type { AppRouteRecord } from '@/types/router'
import { dashboardRoutes } from '../modules/dashboard'
import { RoutesAlias } from '../routesAlias'

type PermissionNode = Api.SystemManage.PermissionTreeVO

const pageNamesByComponent = new Map([
  ['/system/auth/admin', 'AuthAdmin'],
  ['/system/auth/user', 'AuthUser'],
  ['/system/auth/role', 'AuthRole'],
  ['/system/auth/permission', 'AuthPermission'],
  ['/system/dict', 'SystemDict'],
  ['/system/param', 'SystemParam'],
  ['/system/oper-log', 'SystemOperLog']
])

const seedIcons: Readonly<Record<string, string>> = {
  shield: 'ri:shield-line',
  'user-cog': 'ri:admin-line',
  users: 'ri:group-line',
  'badge-check': 'ri:verified-badge-line',
  key: 'ri:key-2-line'
}

function normalizeIcon(icon?: string) {
  if (!icon) return undefined
  return icon.includes(':') ? icon : (seedIcons[icon] ?? `lucide:${icon}`)
}

export function adaptPermissionMenus(menus: PermissionNode[]): AppRouteRecord[] {
  const usedNames = new Set(['Dashboard', 'Console'])

  function convert(nodes: PermissionNode[], parentPath = ''): AppRouteRecord[] {
    return nodes.flatMap((node): AppRouteRecord[] => {
      const { DIRECTORY, BUTTON } = PermissionTypeCode
      if (node.permType === BUTTON || node.status !== EnableStatusCode.ENABLED) return []

      const routePath = node.routePath?.trim().replace(/\/$/, '')
      if (!routePath || routePath === '/dashboard' || routePath === '/dashboard/console') return []

      const prefix = parentPath ? `${parentPath}/` : '/'
      if (parentPath && routePath.startsWith('/') && !routePath.startsWith(prefix)) return []

      const path = routePath.startsWith('/') ? routePath.slice(prefix.length) : routePath
      if (!path || path.startsWith('/')) return []
      const fullPath = `${parentPath}/${path}`
      const isDirectory = node.permType === DIRECTORY
      const children = isDirectory ? convert(node.children, fullPath) : undefined
      if (isDirectory && !children?.length) return []

      const rawComponent = node.component?.trim() || ''
      if (!isDirectory && !rawComponent) return []
      const component = isDirectory ? RoutesAlias.Layout : `/${rawComponent.replace(/^\/+/, '')}`
      const pageName = pageNamesByComponent.get(component.replace(/\/index$/, ''))
      const keepAlive = Boolean(pageName && !usedNames.has(pageName))
      const name = pageName && keepAlive ? pageName : `AuthPermissionNode-${node.id}`
      usedNames.add(name)

      return [
        {
          path: parentPath ? path : fullPath,
          name,
          component,
          children,
          meta: {
            title: node.permName,
            icon: normalizeIcon(node.icon),
            keepAlive,
            authList: node.children
              .filter(
                (child) => child.permType === BUTTON && child.status === EnableStatusCode.ENABLED
              )
              .map((child) => ({ title: child.permName, authMark: child.permCode }))
          }
        }
      ]
    })
  }

  return [dashboardRoutes, ...convert(menus)]
}
