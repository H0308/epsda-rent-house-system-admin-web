# AGENTS.md

本文档是 `epsda-java-base-frontend` 前端仓库的 AI 协作与项目级开发规范，基于 Art Design Pro 官方架构约定与本项目前后端联调契约制定，适用于后台管理端（`admin/`）及后续扩展前端应用的新增开发、修改、联调与代码审查。通用 Vue 3、TypeScript 与 CSS 语法基础不再重复。

## 技术栈与操作红线

- **管理端核心栈**（`admin/`）：Vue 3.5（`<script setup lang="ts">`）、TypeScript 5.6、Vite 7、Vue Router 4.5、Pinia 3（配合 `pinia-plugin-persistedstate`）、Element Plus 2.11、Tailwind CSS 4、Axios、Iconify（`@iconify/vue`）、`pnpm`（Node `>= 20.19.0`，pnpm `>= 8.8.0`）。
- **构建、依赖与预览限制**：未经用户明确授权，严禁自行执行 `pnpm install`、`pnpm add`、`pnpm remove`、`pnpm dev`、`pnpm build`、`pnpm serve` 等安装、构建或预览命令；类型检查与本地构建由开发者触发并反馈。
- **自动生成文件与构建产物禁改**：严禁手动修改 `dist/`、`node_modules/` 以及自动生成文件（`src/types/import/auto-imports.d.ts`、`src/types/import/components.d.ts`、`.auto-import.json`）。
- **前后端边界与 Git 限制**：编写或联调前端代码时默认不得擅自修改后端仓库代码，需后端配合时先说明接口改动建议并征得同意；未经明确授权，严禁自行执行 `git commit`、`git push` 或创建/使用 git worktree；删除文件或大范围覆盖前须先确认。
- **文件编码与格式**：统一使用 UTF-8 编码，保留文件原有换行符，避免无关的整文件重写。

## 工程结构与分层职责

前端仓库按应用端拆分一级目录，后台管理端直接平铺于 `admin/`（后续如扩展普通用户端可新建 `portal/` 或 `app/`）。`admin/src/` 严格遵守 Art Design Pro 分层边界：

- `src/api/`：HTTP 接口声明层，按后端微服务与业务域拆分文件（如 `auth.ts`、`system-manage.ts`、`dict.ts`、`oper-log.ts`）。**只做请求路径、方法与类型声明，严禁在 API 层夹带弹窗、路由跳转或业务状态修改**。
- `src/types/api/`：接口入参 DTO 与响应 VO 类型定义，使用全局 `Api` 命名空间或模块化导出，与后端接口文档保持一一对应。
- `src/views/<module>/<page>/`：业务页面视图层，遵循「入口页面 `index.vue` + 同级 `modules/` 子组件目录」结构；页面专属搜索表单、新增/编辑弹窗、抽屉等子组件一律收敛至当前页面的 `modules/` 下，不向上污染全局组件目录。
- `src/components/core/`：框架底层通用组件（布局、表格、表单、搜索栏、图标、异常页）。原则上保持通用性与稳定，**严禁在 `core/` 组件中混入特定业务逻辑**。
- `src/components/business/`：项目内跨多个业务页面复用的业务组件统一沉淀于此。
- `src/hooks/`：可复用组合式函数，核心通用 Hook 位于 `hooks/core/`（如 `useTable`、`useAuth`、`useTheme`），业务 Hook 放于 `hooks/business/`。
- `src/store/modules/`：Pinia 全局状态管理，仅存放跨页共享且有明确生命周期的状态（认证态、用户信息、动态菜单、全局界面设置、工作标签页、表格密度配置）。
- `src/router/`：静态路由（`routes/staticRoutes.ts`）、动态路由核心处理器（`core/*`）与全局导航守卫（`guards/*`）。
- `src/constants/`：集中收敛权限标识等业务常量（如 `authPermissions.ts`、`dictPermissions.ts`、`operLogPermissions.ts`）。
- `src/config/`、`src/enums/`、`src/utils/`：全局配置、业务枚举常量与纯工具函数。

## 编码风格与工程工具链规范

项目已集成 ESLint 9、Prettier 3、Stylelint 16、Husky、lint-staged 与 Commitlint，所有新增与修改代码必须严格匹配工具链配置：

- **格式约定**：单引号、省略末尾分号、2 空格缩进、单行宽度 100 字符、无尾随逗号、`.vue` 文件中 `<script>` 与 `<style>` 顶层内容缩进 2 空格（`vueIndentScriptAndStyle: true`）。
- **TypeScript 约束**：使用 `const` / `let` 禁止 `var`；虽然 ESLint 放宽了 `@typescript-eslint/no-explicit-any`，但业务层的接口参数、响应结果、表单模型、组件 `Props` 与 `Emits` **必须声明清晰类型**，仅在与第三方复杂内部结构交互且无法标注时才允许局部使用 `any` 并注明原因。
- **组件声明与缓存一致**：所有路由页面组件及可复用组件必须显式声明 `defineOptions({ name: 'Xxx' })`；**页面组件的 `name` 必须与路由配置中的 `name` 完全一致**，否则 `KeepAlive` 多标签页缓存不会生效。后端菜单节点不携带路由 `name`，动态路由的 `name` 由 `router/core/adaptPermissionMenus.ts` 按组件路径查 `pageNamesByComponent` 映射得到；新增业务页面必须在该映射中登记（如 `['/system/param', 'SystemParam']`），未登记的页面会使用 `AuthPermissionNode-<id>` 作为路由名并关闭缓存。
- **自动导入约定**：项目通过 `unplugin-auto-import` 自动导入 `vue`、`vue-router`、`pinia`、`@vueuse/core` 与 Element Plus API，通过 `unplugin-vue-components` 自动注册 Element Plus 组件与 `src/components/` 下的全局组件。直接复用自动导入能力即可，但涉及纯类型导入（如 `type FormInstance`、`type FormRules`）或独立 `.ts` 工具文件时应显式 `import`。
- **样式规范**：优先使用 Tailwind CSS 4 原子类与框架既有主题变量（如 `text-g-800`、`art-card-sm`、`var(--default-bg-color)`），兼容亮色与暗黑模式，禁止硬编码在暗黑模式下失真的纯白/纯黑背景与文字色；局部复杂样式写在 `<style lang="scss" scoped>` 中，属性顺序遵循 `stylelint-config-recess-order`。
- **图标与文案**：全站图标统一使用 `ArtSvgIcon` 配合 Iconify（优先 `ri:` 图标集），不混杂引入多套图标库。管理端已关闭多语言切换并固定为简体中文，新增业务页面直接使用清晰中文文案，无需维护英文语言包。

## HTTP 请求、前后端契约与文件上传规范

所有接口调用必须经由 `@/utils/http` 发起，严禁在页面或组件中直接使用裸 `axios` 或 `fetch`。

### 路径与统一响应对齐

- **路径前缀**：所有接口路径统一以 `/api` 开头，并与后端分域约定一致：公开免登录接口为 `/api/auth/**`，公开只读配置接口为 `/api/public/<biz>/**`（如 `store/modules/site.ts` 启动时读取的系统名称），管理员端业务接口为 `/api/admin/<biz>/**`。
- **鉴权请求头**：请求拦截器自动从 `useUserStore().accessToken` 读取令牌并写入 `Authorization: Bearer <JWT>`，业务层无需手动拼接认证头。
- **统一响应解包**：后端统一返回 `ResultWrapper<T>` 结构 `{ code: string, message: string, data: T }`，成功码固定为 `'00000'`。请求封装层在校验成功码后自动解包返回 `data`，调用方拿到的直接是业务数据 `T`。
- **错误与成功提示**：非 `'00000'` 响应或非 2xx HTTP 状态统一由拦截器转译为 `HttpError`（保留 HTTP 状态码 `code` 与 7 位业务错误码 `bizCode`）并默认弹出后端返回的 `message`；仅当业务需要静默处理或自定义提示时才传 `showErrorMessage: false`。写操作成功提示通过 `showSuccessMessage: true` 或在页面层给出明确反馈，按钮提交必须配合 `loading` 防止重复提交。
- **401 会话过期**：响应体解析出 `401` 或 HTTP 状态码为 `401` 时，由拦截器防抖触发登出并跳转登录页，业务代码无需重复处理登录失效跳转。

### 数据类型、分页与文件上传边界

- **64 位雪花 ID 规范**：后端所有雪花主键 ID 及关联外键 ID 均以字符串形式返回，前端接口类型与表单状态中的所有 ID 字段一律声明为 `string`，禁止使用 `number` 承接，避免精度丢失。
- **统一分页契约**：对齐后端 `PageResult<T>`，全局 [tableConfig.ts](file:///e:/epsda-java-base/epsda-java-base-frontend/admin/src/utils/table/tableConfig.ts) 已将分页请求参数固定为 `pageNum` 与 `pageSize`，分页响应结构固定为 `{ pageNum, pageSize, total, records }`。
- **文件上传**：头像、附件等上传场景统一使用 `FormData`（字段名与后端 `@RequestPart("file")` 对齐）调用后端上传接口；前端提交前需做非空、文件体积上限及扩展名/MIME 预校验，严禁直接拼接外部图片 URL 绕过后端上传校验。

## 路由、菜单与权限规范

- **权限模式**：管理端固定采用后端动态菜单模式（`.env` 中 `VITE_ACCESS_MODE = backend`），登录后在全局前置守卫 [beforeEach.ts](file:///e:/epsda-java-base/epsda-java-base-frontend/admin/src/router/guards/beforeEach.ts) 中依次获取当前管理员信息与后端菜单树并动态注册路由。
- **静态路由边界**：`src/router/routes/staticRoutes.ts` 仅存放登录页（`/auth/login`）、异常兜底页（`/403`、`/:pathMatch(.*)*`、`/500`）以及 `Outside/Iframe` 容器，严禁将业务页面或公开注册/找回密码页随意塞入静态路由，也不要把异常页注册进业务导航菜单。
- **后端菜单节点契约**：后端返回的菜单树需符合 `AppRouteRecord` 结构，二级及以下子路由的 `path` 必须使用相对路径（不以 `/` 开头），目录级路由 `component` 为 `/index/index`，叶子页面 `component` 对应 `src/views` 下组件路径（如 `/system/role`），按钮权限放在节点 `meta.authList` 中（`{ title, authMark }`）。
- **按钮级权限控制**：页面内操作按钮与敏感区块统一使用 `v-auth="'xxx'"` 指令或 `useAuth().hasAuth('xxx')` 控制显隐；权限标识统一收敛在业务常量或枚举中，严禁在模板里散落硬编码魔法字符串。前端权限仅用于界面展示控制，最终防越权由后端网关与微服务注解兜底。

## 业务页面开发范式（Art Design Pro）

### 列表与表格页标准范式

参考保留范本 [views/system/auth/role/index.vue](file:///e:/epsda-java-base/epsda-java-base-frontend/admin/src/views/system/auth/role/index.vue)（也可参考 [views/system/dict/index.vue](file:///e:/epsda-java-base/epsda-java-base-frontend/admin/src/views/system/dict/index.vue) 与 [views/system/oper-log/index.vue](file:///e:/epsda-java-base/epsda-java-base-frontend/admin/src/views/system/oper-log/index.vue)），所有管理端分页列表页统一采用「`ArtSearchBar` + `ArtTableHeader` + `ArtTable` + `useTable`」组合开发：

- 根容器使用 `art-full-height`，配合 `ElCard.art-table-card` 自动计算表格滚动高度，避免整页双滚动条。
- 列表数据加载、分页、搜索防抖、刷新与列显隐配置统一交由 `useTable` 托管，初始分页参数使用 `{ pageNum: 1, pageSize: 20 }`，需要前端拆解的辅助字段（如日期区间 `daterange`）通过 `excludeParams` 排除，避免脏字段发往后端。
- 列渲染中的状态标签与行内操作按钮使用 `columnsFactory` 配合 `h()` 与 `ArtButtonTable` / `ArtButtonMore` 统一输出，确保列顺序与列显隐受 `ArtTableHeader` 统一管理。
- 新增、编辑、详情、分配权限等弹窗拆分为同级 `modules/<biz>-dialog.vue`，通过 `v-model` 绑定显隐状态，提交前必须执行 `formRef.value.validate()`，成功后 `emit('success')` 通知父页调用 `refreshData()` / `refreshCreate()` / `refreshUpdate()` / `refreshRemove()`。

### 业务组件与 Hook 复用约定

- 涉及数据字典下拉选择与状态标签展示时，统一复用 `hooks/business/useDict.ts` 以及 `components/business/dict/` 下的 `DictSelect`、`DictTag` 组件，避免在业务页面重复发起字典查询请求或硬编码状态文案。
- 涉及人机行为滑块验证等认证通用交互时，优先复用 `components/business/auth/` 下已沉淀的 `SliderCaptchaDialog` 等业务组件。

### 状态管理与零魔法值

- Pinia 统一使用 Setup Store 写法，不混用 Options Store；单页筛选条件、弹窗显隐、临时表单状态留在组件或局部 Composable 内，不放入全局 Store。
- 业务状态码、启停状态、字典映射、标签颜色与本地存储键一律收敛到 `src/enums/` 或模块常量文件，严禁在多个组件间复制硬编码字面量。
- 仅在业务确实需要图表、富文本、Excel 导出或音视频能力时再按需引入对应依赖（如 `echarts`、`xlsx`），避免在空架子阶段堆砌未使用的重型依赖。

## 环境配置、安全与 Git 协作

- **环境分层**：通用配置写 `.env`，开发代理配置写 `.env.development`，生产默认配置写 `.env.production`；个人本地调试覆盖写入 `.env.development.local`（已被 `.gitignore` 忽略），严禁将真实生产地址、内网 IP、账号密码或密钥硬编码进源码或提交到仓库。
- **Git 分支与提交**：分支约定与后端仓库保持一致（新功能 `feature/<模块名>`、缺陷修复 `bug/<简述>`）；提交信息遵循 `commitlint.config.cjs` 规范，使用 `feat: 中文简述`、`fix: 中文简述`、`docs: 中文简述`、`refactor: 中文简述`、`style: 中文简述`、`chore: 中文简述`。
