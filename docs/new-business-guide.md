# 新业务开发接入指南

本指南面向在后台管理端（`admin/`）新增一个完整业务页面模块的标准流程。开发前建议配合仓库根目录的 [AGENTS.md](../AGENTS.md) 与 [README.md](../README.md) 一并查阅。

## 前后端契约对齐

新增业务接口联调前，先确认以下四项基础契约：

- **接口路径分域**：管理端接口统一以 `/api/admin/<biz>/**` 开头，登录前即需读取的只读配置接口以 `/api/public/<biz>/**` 开头，所有请求必须经由 `@/utils/http` 发起（自动写入 `Authorization: Bearer <JWT>`、校验 `'00000'` 并解包返回 `data`）。
- **64 位雪花 ID 类型**：所有主键 ID、关联外键 ID 在前端接口类型与表单状态中统一声明为 `string`，禁止使用 `number`。
- **统一分页格式**：请求参数使用 `pageNum` 与 `pageSize`，分页响应类型统一使用 `Api.Common.PaginatedResponse<T>`（结构为 `{ pageNum, pageSize, total, records }`）。
- **错误与成功提示**：拦截器默认弹出非 `'00000'` 响应的错误提示；新增、编辑、删除等写操作建议在请求配置传入 `showSuccessMessage: true`，提交按钮必须配合 `loading` 防止重复提交。

## 声明类型、API 与权限常量

### 定义接口类型

在 `admin/src/types/api/` 下新建 `<biz>.d.ts`，在全局 `Api` 命名空间下按模块声明分页查询入参、请求 DTO 与响应 VO（所有 ID 字段使用 `string`）。

### 声明 HTTP 接口

在 `admin/src/api/` 下新建 `<biz>.ts`，仅声明请求路径、方法与类型，不夹带弹窗、路由跳转或业务状态修改：

```ts
import request from '@/utils/http'

const base = '/api/admin/<biz>'

export function fetchExamplePage(params: Api.Example.PageQuery) {
  return request.get<Api.Common.PaginatedResponse<Api.Example.VO>>({
    url: `${base}/page`,
    params
  })
}

export function createExample(data: Api.Example.CreateRequest) {
  return request.post<string>({ url: `${base}/create`, data, showSuccessMessage: true })
}

export function updateExample(id: string, data: Api.Example.UpdateRequest) {
  return request.put<void>({ url: `${base}/${id}`, data, showSuccessMessage: true })
}

export function deleteExample(id: string) {
  return request.del<void>({ url: `${base}/${id}`, showSuccessMessage: true })
}
```

### 收敛权限标识常量

在 `admin/src/constants/` 下新建 `<biz>Permissions.ts`，使用 `as const` 集中导出按钮权限标识，并与后端 `@SaAdminCheckPermission` 及菜单权限码保持一一对应：

```ts
export const examplePermissions = {
  list: '<biz>:example:list',
  create: '<biz>:example:create',
  update: '<biz>:example:update',
  delete: '<biz>:example:delete'
} as const
```

## 搭建列表页与局部子组件

在 `admin/src/views/<module>/<page>/` 下创建入口页面 `index.vue` 与同级 `modules/` 子组件目录（放置 `<biz>-search.vue`、`<biz>-dialog.vue` 或详情抽屉等页面专属子组件）。

### 标准列表页骨架

管理端分页列表页统一采用 `ArtSearchBar` + `ArtTableHeader` + `ArtTable` + `useTable` 组合开发，根容器使用 `art-full-height` 配合 `ElCard.art-table-card` 自动计算表格高度：

```vue
<template>
  <div class="art-full-height">
    <ExampleSearch v-show="showSearchBar" v-model="searchForm" @search="search" @reset="search" />
    <ElCard class="art-table-card" :class="{ 'mt-3': showSearchBar }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:show-search-bar="showSearchBar"
        :loading="loading"
        @refresh="refreshData"
      >
        <template #left>
          <ElButton v-auth="examplePermissions.create" type="primary" @click="openEditor()">
            新增记录
          </ElButton>
        </template>
      </ArtTableHeader>
      <ArtTable
        :loading="loading"
        :data="data"
        :columns="columns"
        :pagination="pagination"
        row-key="id"
        @pagination:size-change="handleSizeChange"
        @pagination:current-change="handleCurrentChange"
      />
    </ElCard>

    <ExampleDialog v-model="editorVisible" :row="editorRow" @success="refreshCreate" />
  </div>
</template>

<script setup lang="ts">
  import { fetchExamplePage } from '@/api/<biz>'
  import { examplePermissions } from '@/constants/<biz>Permissions'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useTable } from '@/hooks/core/useTable'

  // 组件 name 必须与 adaptPermissionMenus.ts 中 pageNamesByComponent 登记的路由 name 完全一致，否则 KeepAlive 缓存不生效
  defineOptions({ name: 'ExamplePage' })

  const { hasAuth } = useAuth()
  const showSearchBar = ref(true)
  const searchForm = ref<Api.Example.SearchParams>({})
  const editorVisible = ref(false)
  const editorRow = ref<Api.Example.VO>()

  const {
    columns,
    columnChecks,
    data,
    loading,
    pagination,
    replaceSearchParams,
    getDataDebounced,
    handleSizeChange,
    handleCurrentChange,
    refreshData,
    refreshCreate
  } = useTable({
    core: {
      apiFn: fetchExamplePage,
      apiParams: { pageNum: 1, pageSize: 20 },
      immediate: hasAuth(examplePermissions.list),
      excludeParams: ['daterange'],
      columnsFactory: () => [
        // 使用 h() 配合 ArtButtonTable / ArtButtonMore 渲染行内操作列
      ]
    }
  })

  function search() {
    replaceSearchParams(searchForm.value)
    getDataDebounced()
  }

  function openEditor(row?: Api.Example.VO) {
    editorRow.value = row
    editorVisible.value = true
  }
</script>
```

### 弹窗子组件规范

新增与编辑弹窗放入 `modules/` 下，通过 `v-model` 绑定显隐状态；提交前必须调用 `formRef.value.validate()`，保存成功后 `emit('success')` 通知父页按场景调用 `refreshCreate()`、`refreshUpdate()` 或 `refreshRemove()`。

## 复用已沉淀的业务组件与 Hook

### 数据字典消费

涉及后端数据字典的下拉框与状态标签展示时，禁止在业务页面重复发请求或硬编码状态文案，统一复用以下组件与 Hook：

- **表单或搜索下拉选择**：直接使用 `DictSelect`（自动全局注册，支持 `clearable` 与 `select-default` 自动选中默认项）：

```vue
<DictSelect v-model="form.status" dict-code="common_enable_status" clearable select-default />
```

- **列表状态标签渲染**：在模板中使用 `<DictTag dict-code="common_enable_status" :value="row.status" />`，或在 `columnsFactory` 中按需使用 `useDict`（`admin/src/hooks/business/useDict.ts`）获取共享缓存的选项、文案与标签样式：

```ts
const { options, loading, getLabel, getTagType } = useDict('common_enable_status')
```

### 通用认证与交互组件

涉及人机行为滑块验证等认证通用交互时，优先复用 `admin/src/components/business/auth/` 下已沉淀的 `SliderCaptchaDialog.vue` 等组件。

### 系统名称等站点配置

页面需要展示系统名称时，读取 `useSiteStore().siteName`（`admin/src/store/modules/site.ts`），不要直接使用 `AppConfig.systemInfo.name`。该 store 在应用启动时从免登录接口 `/api/public/system/params` 读取后台配置的系统参数并持久化，`AppConfig` 中的值仅作为首次加载前的默认值。

## 配置动态菜单与联调验证

管理端采用后端动态路由模式（`VITE_ACCESS_MODE = backend`）。页面编写完成后，在管理端「权限菜单管理」中按以下规则录入菜单节点：

- **目录节点**：`component` 固定填写 `/index/index`。
- **叶子页面节点**：二级及以下子路由的 `path` 填写相对路径（不以 `/` 开头）；`component` 对应 `src/views` 下的组件目录路径（例如 `/<module>/<page>`）。
- **按钮权限节点**：挂载在对应页面节点下，权限标识（`authMark`）与 `<biz>Permissions.ts` 中的常量保持一致。
- **菜单图标**：填写 Remix Icon 完整名称（如 `ri:equalizer-line`），与现有菜单保持一致；未带前缀的短名称只能识别 `adaptPermissionMenus.ts` 中 `seedIcons` 映射过的几项，其余会被补成 `lucide:` 前缀。

后端菜单节点不携带路由 `name`，前端在 `admin/src/router/core/adaptPermissionMenus.ts` 中按组件路径查 `pageNamesByComponent` 映射得到路由 `name`。新增页面需要在该映射中登记一行（如 `['/<module>/<page>', 'ExamplePage']`），值与页面组件的 `defineOptions({ name: 'ExamplePage' })` 完全一致；未登记的页面会使用 `AuthPermissionNode-<id>` 作为路由名，并且不启用 `KeepAlive` 标签页缓存。

配置完成后为对应角色勾选新菜单与按钮权限，重新登录或刷新菜单即可联调。若本地需要连接非默认端口的后端网关，在 `admin/.env.development.local` 中覆写 `VITE_API_PROXY_URL`（勿修改公共 `.env.development`）。

## 提交前自检清单

- **禁止手改自动生成文件**：不要修改 `src/types/import/auto-imports.d.ts`、`src/types/import/components.d.ts` 与 `.auto-import.json`。
- **亮暗主题兼容**：优先使用 Tailwind CSS 4 原子类与主题 CSS 变量，避免硬编码纯白或纯黑背景与文字色。
- **类型与代码规范检查**：在 `admin/` 目录下执行 `pnpm build`（含 `vue-tsc --noEmit`）确认无类型报错，执行 `pnpm lint` 与 `pnpm lint:stylelint` 检查格式。
- **提交信息规范**：使用 `pnpm commit` 生成符合 Conventional Commits 的提交记录。
