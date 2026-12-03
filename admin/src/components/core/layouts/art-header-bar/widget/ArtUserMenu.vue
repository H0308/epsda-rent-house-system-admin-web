<template>
  <ElPopover
    v-model:visible="visible"
    placement="bottom-end"
    :width="240"
    :offset="10"
    trigger="click"
    :show-arrow="false"
    popper-class="user-menu-popover"
  >
    <template #reference>
      <button type="button" class="mr-5 cursor-pointer rounded-full" aria-label="管理员菜单">
        <img class="size-8.5 rounded-full max-sm:size-6.5" :src="userAvatar" alt="" />
      </button>
    </template>
    <div class="flex items-center gap-3 border-b border-g-300/80 pb-3">
      <img class="size-10 rounded-full" :src="userAvatar" alt="" />
      <div class="min-w-0">
        <span class="block truncate text-sm font-medium text-g-800">
          {{ userInfo.nickname || userInfo.username || '管理员' }}
        </span>
        <span v-if="userInfo.email" class="block truncate text-xs text-g-500">
          {{ userInfo.email }}
        </span>
      </div>
    </div>
    <AdminSessionActions @close-menu="visible = false" />
  </ElPopover>
</template>

<script setup lang="ts">
  import AdminSessionActions from '@/components/business/auth/AdminSessionActions.vue'
  import { useUserStore } from '@/store/modules/user'
  import defaultAvatar from '@imgs/user/avatar.webp'

  defineOptions({ name: 'ArtUserMenu' })

  const userStore = useUserStore()
  const { getUserInfo: userInfo } = storeToRefs(userStore)
  const visible = ref(false)
  const userAvatar = computed(() => userInfo.value.avatar || defaultAvatar)
</script>
