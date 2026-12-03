export const dictPermissions = {
  type: {
    list: 'system:dict:type:list',
    create: 'system:dict:type:create',
    update: 'system:dict:type:update',
    status: 'system:dict:type:status',
    delete: 'system:dict:type:delete'
  },
  item: {
    list: 'system:dict:item:list',
    create: 'system:dict:item:create',
    update: 'system:dict:item:update',
    status: 'system:dict:item:status',
    delete: 'system:dict:item:delete'
  },
  cache: {
    refresh: 'system:dict:cache:refresh'
  }
} as const
