import type { FormData } from '@/types/formData'
import deepmerge, { jsonClone } from '@/utils/deepmerge'

import { defaultFormData } from './info'

/**
 * 构建期预置配置，由 wxt.config.ts 从仓库根目录 conf-seed.local.json 注入。
 * 该文件是个人求职偏好，已被 .gitignore 排除。
 */
const rawConfSeed: Partial<FormData> | null =
  typeof __CONF_SEED__ !== 'undefined' ? __CONF_SEED__ : null

export const hasConfSeed = Boolean(rawConfSeed && Object.keys(rawConfSeed).length > 0)

/**
 * 生效优先级：**用户已保存的配置 > 预置配置 > 上游默认值**。
 *
 * conf/index.ts 里所有原本以 defaultFormData 为基准的合并、重载、导出、
 * 推荐配置、清空配置，一律改用 baseFormData，因此：
 * - 首次使用时直接得到预置好的筛选规则、提示词、延迟与投递上限
 * - 用户在 UI 里的任何修改都会存进 storage，下次加载覆盖预置值，不会被回滚
 */
export const baseFormData: FormData =
  rawConfSeed && hasConfSeed
    ? deepmerge<FormData>(defaultFormData, jsonClone(rawConfSeed))
    : defaultFormData
