<template>
  <ElConfigProvider
    size="default"
    :locale="zhCn"
    :z-index="3000"
    :card="{
      shadow: 'never'
    }"
  >
    <RouterView></RouterView>
  </ElConfigProvider>
</template>

<script setup lang="ts">
  import zhCn from 'element-plus/es/locale/lang/zh-cn'
  import { toggleTransition } from './utils/ui/animation'
  import { checkStorageCompatibility } from './utils/storage'
  import { initializeTheme } from './hooks/core/useTheme'
  import { useSiteStore } from './store/modules/site'
  import { setPageTitle } from './utils/router'

  const route = useRoute()
  const siteStore = useSiteStore()

  // 系统名称异步加载完成后刷新当前页面标题
  watch(
    () => siteStore.siteName,
    () => setPageTitle(route)
  )

  onBeforeMount(() => {
    toggleTransition(true)
    initializeTheme()
    void siteStore.loadPublicParams()
  })

  onMounted(() => {
    checkStorageCompatibility()
    toggleTransition(false)
  })
</script>
