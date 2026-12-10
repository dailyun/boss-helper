interface Window {
  ChatWebsocket?: {
    send: (e: { toArrayBuffer: () => ArrayBuffer }) => void
  }
  EventBus?: {
    publish: (e: string, ...data: any[]) => void
    subscribe: (e: string, t: (...data: any[]) => void) => void
  }
  _PAGE: {
    isGeekChat: boolean
    // zp_token: string; 7.18 寄！
    userId: number
    identity: number
    encryptUserId: string
    name: string
    showName: string
    tinyAvatar: string
    largeAvatar: string
    token: string
    isHunter: boolean
    clientIP: string
    email: any
    phone: any
    brandName: any
    doubleIdentity: boolean
    recruit: boolean
    agentRecruit: boolean
    industryCostTag: number
    gender: number
    trueMan: boolean
    studentFlag: boolean
    completeDayStatus: boolean
    complete: boolean
    multiExpect: boolean
    uid: number
  }
  Cookie: {
    get: (key: string) => string
  }
  [key: string]: any
}

declare const __APP_VERSION__: string

/**
 * 构建期由 wxt.config.ts 从仓库根目录的 ai-seed.local.json 注入。
 * 该文件含 API Key，已被 .gitignore 排除，不会进入版本库。
 * 未提供时为 null，扩展行为与上游完全一致（需在 UI 手动配置模型）。
 */
declare const __AI_SEED__: import('@/composables/useModel/seed').AiSeed | null

/**
 * 构建期由 wxt.config.ts 从仓库根目录的 conf-seed.local.json 注入。
 * 生效优先级：用户已保存配置 > 本预置 > 上游 defaultFormData。
 */
declare const __CONF_SEED__: import('@/types/formData').FormData | null
