/**
 * 全局事件总线模块
 *
 * @module utils/sys/mittBus
 */
import mitt, { type Emitter } from 'mitt'

type Events = {
  // 打开设置面板事件 - 无参数
  openSetting: void
  // 打开搜索对话框事件 - 无参数
  openSearchDialog: void
}

const mittBus: Emitter<Events> = mitt<Events>()

export default mittBus
