/**
 * API 接口类型定义模块
 *
 * 契约规范：
 * - 所有 64 位雪花主键与关联 ID 统一声明为 string，防止 JS 数值精度丢失
 * - 分页查询参数统一使用 pageNum / pageSize，响应结构对齐后端 PageResult<T>
 *
 * @module types/api/api
 */

declare namespace Api {
  /** 通用类型 */
  namespace Common {
    /** 表格内部分页状态（供 ArtTable / useTable 内部使用） */
    interface PaginationParams {
      /** 当前页码 */
      current: number
      /** 每页条数 */
      size: number
      /** 总条数 */
      total: number
    }

    /** 后端分页请求基础参数 */
    interface CommonSearchParams {
      /** 当前页码，从 1 开始 */
      pageNum: number
      /** 每页条数 */
      pageSize: number
    }

    /** 后端统一分页响应结构（对齐 PageResult<T>） */
    interface PaginatedResponse<T = any> {
      pageNum: number
      pageSize: number
      total: number
      records: T[]
    }
  }

  /** 认证类型 */
  namespace Auth {
    type LoginParams = {
      email: string
      captchaToken?: string
    } & (
      | { loginMethod: 'PASSWORD'; password: string }
      | { loginMethod: 'EMAIL_CODE'; verifyCode: string }
    )

    interface SendEmailCodeRequest {
      email: string
      accountType: import('@/enums/authEnum').AccountType
      scene: import('@/enums/authEnum').VerifyCodeScene
      captchaToken?: string
    }

    interface CaptchaPolicyRequest {
      scene: import('@/enums/authEnum').CaptchaScene
      email?: string
    }

    interface CaptchaPolicyVO {
      required: boolean
      mode: import('@/enums/authEnum').CaptchaMode
      captchaType: import('@/enums/authEnum').CaptchaType
    }

    interface CaptchaChallengeRequest {
      scene: import('@/enums/authEnum').CaptchaScene
    }

    interface CaptchaChallengeVO {
      captchaId: string
      captchaType: import('@/enums/authEnum').CaptchaType
      backgroundImage: string
      templateImage: string
      backgroundImageWidth: number
      backgroundImageHeight: number
      templateImageWidth: number
      templateImageHeight: number
      expireSeconds: number
    }

    interface CaptchaTrackPoint {
      x: number
      y: number
      t: number
      type: import('@/enums/authEnum').CaptchaTrackType
    }

    interface CaptchaVerifyRequest {
      captchaId: string
      scene: import('@/enums/authEnum').CaptchaScene
      bgImageWidth: number
      bgImageHeight: number
      templateImageWidth?: number
      templateImageHeight?: number
      startTime: number
      stopTime: number
      trackList: CaptchaTrackPoint[]
    }

    interface CaptchaVerifyVO {
      captchaToken: string
      expireSeconds: number
    }

    interface ChangePasswordRequest {
      oldPassword: string
      newPassword: string
    }

    interface LoginResponse {
      tokenName: string
      tokenPrefix: string
      tokenValue: string
      tokenTimeout: number
      accountType: import('@/enums/authEnum').AccountCode
      accountId: string
      email: string
      nickname: string
      avatar: string | null
      roles: string[]
      permissions: string[]
    }

    interface AdminProfileVO {
      id: string
      email: string
      username: string
      nickname: string
      avatar: string | null
      lastLoginTime: string | null
      roles: string[]
      permissions: string[]
      menus: SystemManage.PermissionTreeVO[]
    }

    type UserInfo = Omit<AdminProfileVO, 'menus'>
  }

  namespace SystemManage {
    interface AccountPageQuery extends Common.CommonSearchParams {
      keyword?: string
      status?: import('@/enums/authEnum').EnableStatus
    }

    interface UserAccountVO {
      id: string
      email: string
      nickname: string
      avatar: string | null
      status: import('@/enums/authEnum').StatusCode
      lastLoginTime: string | null
      createTime: string
      roleIds: string[]
    }

    interface AdminAccountVO extends UserAccountVO {
      username: string
    }

    interface AdminUpdateRequest {
      nickname?: string
    }

    interface AdminCreateRequest extends AdminUpdateRequest {
      email: string
      username: string
      password: string
      roleIds?: string[]
    }

    interface AssignRolesRequest {
      roleIds: string[]
    }

    interface RoleVO {
      id: string
      accountType: import('@/enums/authEnum').AccountCode
      roleName: string
      roleCode: string
      status: import('@/enums/authEnum').StatusCode
      sort: number
      remark: string
      createTime: string
      permissionIds: string[]
    }

    interface RoleSaveRequest {
      accountType: import('@/enums/authEnum').AccountType
      roleCode: string
      roleName: string
      status?: import('@/enums/authEnum').EnableStatus
      sort?: number
      remark?: string
    }

    interface AssignPermissionsRequest {
      permissionIds: string[]
    }

    interface PermissionTreeVO {
      id: string
      accountType: import('@/enums/authEnum').AccountCode
      parentId: string
      permType: import('@/enums/authEnum').PermissionCode
      permName: string
      permCode: string
      routePath: string
      component: string
      icon: string
      sort: number
      status: import('@/enums/authEnum').StatusCode
      children: PermissionTreeVO[]
    }

    interface PermissionSaveRequest {
      accountType: import('@/enums/authEnum').AccountType
      parentId?: string
      permType: import('@/enums/authEnum').PermissionType
      permName: string
      permCode: string
      routePath?: string
      component?: string
      icon?: string
      sort?: number
      status?: import('@/enums/authEnum').EnableStatus
    }
  }
}
