<!-- 工作台页面 -->
<template>
  <div class="p-1">
    <ElCard shadow="never" class="art-card-sm">
      <div class="py-6 px-2">
        <h2 class="text-xl font-medium text-g-900">
          欢迎使用 {{ systemName }}
          <span v-if="userInfo.nickname || userInfo.username" class="text-theme ml-1">
            {{ userInfo.nickname || userInfo.username }}
          </span>
        </h2>
        <p class="mt-2 text-sm text-g-600">
          当前为精简后的后台管理基础脚手架，权限菜单采用后端动态下发模式（backend），可在该工作台上按业务需求扩展统计与快捷入口。
        </p>
      </div>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { useSiteStore } from '@/store/modules/site'
  import { useUserStore } from '@/store/modules/user'

  defineOptions({ name: 'Console' })

  const { siteName: systemName } = storeToRefs(useSiteStore())
  const userStore = useUserStore()
  const { getUserInfo: userInfo } = storeToRefs(userStore)
</script>
