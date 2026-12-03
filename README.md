# epsda-java-base-frontend

配套 `epsda-java-base-backend` 的前端工程仓库，按应用端划分一级目录。当前内置基于精简版 Art Design Pro 3 的后台管理端（`admin/`），后续可扩展普通用户端（如 `portal/` 或 `app/`）。

## 核心特性

- **后端动态菜单与权限体系**：管理端固定采用后端动态路由模式（`VITE_ACCESS_MODE = backend`），登录后在全局前置守卫自动拉取管理员资料与后端菜单树并动态注册路由，配合 `v-auth` 指令与 `useAuth().hasAuth()` 实现按钮级权限控制。
- **开箱即用的管理端模块**：内置登录页（支持行为滑块验证码联调）、工作台、管理员管理、普通用户管理、角色管理（含菜单与按钮权限分配）、权限菜单管理、数据字典管理（字典类型与字典项抽屉）、全站操作日志查询与清理，以及 403、404、500 异常页。
- **标准化前后端联调契约**：所有请求经由 `admin/src/utils/http` 发起，自动注入 `Authorization: Bearer <JWT>`、校验并解包后端 `ResultWrapper<T>`（成功码 `'00000'`）、统一转译 7 位业务错误码与 401 防抖登出；全站统一使用 `string` 承接后端 64 位雪花 ID，分页请求与响应结构固定对齐 `pageNum`、`pageSize` 与 `{ pageNum, pageSize, total, records }`。
- **一致的页面范式与工程规范**：分页列表页统一采用 `ArtSearchBar` + `ArtTableHeader` + `ArtTable` + `useTable` 组合开发，支持亮色与暗黑模式及多标签页 `KeepAlive` 缓存；内置 ESLint 9、Prettier 3、Stylelint 16、Husky、lint-staged 与 Commitlint。

## 技术栈

| 类别 | 技术选型 | 说明 |
| :--- | :--- | :--- |
| 核心框架 | Vue 3.5 + TypeScript 5.6 | 统一使用 `<script setup lang="ts">` |
| 构建工具 | Vite 7 | 集成自动导入、按需组件解析与 Gzip 压缩 |
| 路由与状态 | Vue Router 4.5 + Pinia 3 | 配合 `pinia-plugin-persistedstate` 持久化认证与偏好 |
| UI 与样式 | Element Plus 2.11 + Tailwind CSS 4 + Sass | 图标统一使用 `ArtSvgIcon` 与 `@iconify/vue` |
| 网络与工具 | Axios + `@vueuse/core` | 统一请求拦截、错误转译与组合式工具 |
| 工程质量 | ESLint 9 + Prettier 3 + Stylelint 16 | 配合 Husky 9、lint-staged、Commitlint 19 与 `cz-git` |
| 运行环境 | Node `>= 20.19.0`，pnpm `>= 8.8.0` | 推荐使用 `pnpm` 管理依赖 |

## 目录结构

```text
epsda-java-base-frontend/
├── AGENTS.md                        # 前端工程与联调规范
├── LICENSE                          # MIT 开源协议
├── README.md                        # 仓库说明文档
├── docs/
│   └── new-business-guide.md        # 新业务开发接入指南
└── admin/                           # 后台管理端（Art Design Pro 3 精简版）
    ├── .env                         # 通用环境变量
    ├── .env.development             # 开发环境变量（含 Vite 代理配置）
    ├── .env.production              # 生产环境变量
    ├── package.json                 # 依赖与脚本声明
    ├── vite.config.ts               # Vite 构建与代理配置
    └── src/
        ├── api/                     # HTTP 接口声明层
        ├── components/
        │   ├── core/                # 框架通用基础组件
        │   └── business/            # 跨页面复用的业务组件
        ├── config/                  # 全局应用配置
        ├── constants/               # 常量定义
        ├── enums/                   # 业务枚举与映射
        ├── hooks/                   # 通用与业务组合式函数
        ├── router/                  # 静态路由、动态路由处理器与守卫
        ├── store/modules/           # Pinia 全局状态模块
        ├── types/api/               # 接口入参 DTO 与响应 VO 类型
        ├── utils/                   # HTTP 封装、表格配置与工具函数
        └── views/                   # 业务页面视图
```

当前已内置核心页面目录包括 `views/auth/login`、`views/dashboard/console`、`views/system/auth/{admin,user,role,permission}`、`views/system/dict`、`views/system/oper-log` 与 `views/exception/{403,404,500}`。

## 快速开始

### 安装与启动

进入 `admin/` 目录安装依赖并启动开发服务器：

```bash
cd admin
pnpm install
pnpm dev
```

开发服务器默认监听 `3006` 端口（`VITE_PORT = 3006`），Vite 会自动将 `/api` 前缀请求代理至 `VITE_API_PROXY_URL`（默认 `http://localhost:8081`，指向后端 `epsda-gateway`）。

### 环境配置分层

| 文件 | 适用范围 | 核心配置说明 |
| :--- | :--- | :--- |
| `.env` | 所有环境 | 通用配置，包含 `VITE_VERSION`、`VITE_PORT`、`VITE_BASE_URL`、`VITE_ACCESS_MODE` 等 |
| `.env.development` | 开发环境 | 配置 `VITE_API_URL = /` 与默认后端网关代理地址 `VITE_API_PROXY_URL = http://localhost:8081` |
| `.env.production` | 生产环境 | 配置生产部署路径、`VITE_API_URL` 与 `VITE_DROP_CONSOLE = true` |
| `.env.development.local` | 本地个人覆盖 | 个人开发机覆盖配置（如修改本地网关端口），已被 `.gitignore` 忽略 |

### 常用脚本命令

以下脚本均在 `admin/` 目录下执行：

| 命令 | 说明 |
| :--- | :--- |
| `pnpm dev` | 启动本地开发服务器并自动打开浏览器 |
| `pnpm build` | 执行 `vue-tsc --noEmit` 类型检查并构建生产产物至 `dist/` |
| `pnpm serve` | 本地预览生产构建产物 |
| `pnpm lint` / `pnpm fix` | 运行 ESLint 代码检查与自动修复 |
| `pnpm lint:prettier` | 使用 Prettier 统一格式化项目文件 |
| `pnpm lint:stylelint` | 使用 Stylelint 检查并自动修复样式文件 |
| `pnpm commit` | 交互式生成符合 Conventional Commits 规范的提交信息 |

## 作为 GitHub 模板创建新项目

在 GitHub 仓库页面点击 **Use this template** -> **Create a new repository**（或在新建仓库页的 **Start with a template** 下拉框中选择本仓库），保持 **Include all branches** 为关闭，基于默认分支 `main` 生成干净的新仓库后再切出业务项目的 `develop` 分支。

新项目初始化时建议按以下方式调整与扩展：

- 根据新业务修改 `admin/package.json` 名称、系统标题与图标等基础信息。
- 本地联调不同后端网关地址时，在 `admin/.env.development.local` 中覆盖 `VITE_API_PROXY_URL`。
- 新增业务页面时遵循 `src/api/`、`src/types/api/` 与 `src/views/<module>/<page>/` 分层规范，并确保页面组件的 `defineOptions({ name: 'Xxx' })` 与后端菜单树下发的路由 `name` 完全一致，以保证 `KeepAlive` 多标签页缓存正常生效。

## 开发规范与开源协议

新增管理端业务页面的完整落地步骤请参考 [新业务开发接入指南](./docs/new-business-guide.md)；编码风格、页面开发范式、HTTP 契约与样式规范请查阅仓库根目录的 [AGENTS.md](./AGENTS.md)。本项目基于 [MIT License](./LICENSE) 开源。
