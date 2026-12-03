export const allAuthPermission = '*:*:*'

export const authPermissions = {
  admin: {
    list: 'auth:admin:list',
    create: 'auth:admin:create',
    update: 'auth:admin:update',
    resetPassword: 'auth:admin:reset-password',
    delete: 'auth:admin:delete',
    status: 'auth:admin:status',
    role: 'auth:admin:role'
  },
  user: {
    list: 'auth:user:list',
    update: 'auth:user:update',
    resetPassword: 'auth:user:reset-password',
    status: 'auth:user:status',
    delete: 'auth:user:delete',
    role: 'auth:user:role'
  },
  role: {
    list: 'auth:role:list',
    create: 'auth:role:create',
    update: 'auth:role:update',
    delete: 'auth:role:delete',
    perm: 'auth:role:perm'
  },
  permission: {
    list: 'auth:perm:list',
    create: 'auth:perm:create',
    update: 'auth:perm:update',
    delete: 'auth:perm:delete'
  }
} as const
