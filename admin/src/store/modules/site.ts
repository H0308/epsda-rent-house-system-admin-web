/**
 * 站点配置状态管理模块
 *
 * 启动时从后端免登录公开接口读取系统名称等站点配置，并持久化到 localStorage：
 * 首次访问在接口返回前显示 AppConfig 中的静态默认值，之后访问直接显示上次缓存的值；
 * 接口失败或参数为空时保留当前值。
 *
 * @module store/modules/site
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import AppConfig from '@/config'
import { fetchPublicParams } from '@/api/param'
import { publicParamKeys } from '@/enums/paramEnum'

export const useSiteStore = defineStore(
  'siteStore',
  () => {
    const siteName = ref<string>(AppConfig.systemInfo.name)
    let loadingTask: Promise<void> | undefined

    /** 读取公开站点配置，同一次页面会话内只请求一次 */
    function loadPublicParams(): Promise<void> {
      loadingTask ??= fetchPublicParams()
        .then((params) => {
          const name = params[publicParamKeys.siteName]?.trim()
          if (name) siteName.value = name
        })
        .catch(() => {
          // 读取失败时保留当前名称。
        })
      return loadingTask
    }

    return { siteName, loadPublicParams }
  },
  {
    persist: {
      key: 'site',
      storage: localStorage
    }
  }
)
