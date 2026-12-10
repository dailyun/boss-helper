import type { ModelAdvanced, ModelConf, ModelProtocol } from './type'

export interface AiSeedModel {
  /** 服务商侧的模型 ID，例如 qwen3.8-flash */
  id: string
  /** 在扩展模型列表里显示的名称 */
  name?: string
  color?: string
  /**
   * 按模型覆盖的请求参数，会 deep-merge 进请求体。
   * 千问这类推理模型可用 { "body": { "enable_thinking": false } } 关闭思考：
   * 实测同一筛选提示词下总 token 从 2912 降到 1367（-53%），评分质量无可见下降。
   */
  advanced?: ModelAdvanced
}

export interface AiSeed {
  /** ModelConf.key 的前缀 */
  key: string
  /** 提供商显示名 */
  name: string
  baseUrl: string
  apiKey: string
  protocol?: ModelProtocol
  /** 单次请求超时（毫秒） */
  timeout?: number
  models: AiSeedModel[]
  /** 默认选用的模型 ID，缺省取 models[0] */
  defaultModel?: string
  /** 是否默认打开「AI 招呼语」 */
  enableAiGreeting?: boolean
  /** 是否默认打开「AI 筛选」 */
  enableAiFiltering?: boolean
  /** 是否默认打开「AI 自动回复」（上游作者明确不建议依赖，默认关） */
  enableAiReply?: boolean
}

const rawSeed: AiSeed | null = typeof __AI_SEED__ !== 'undefined' ? __AI_SEED__ : null

/** 只有 baseUrl + apiKey + models 齐全才认为预置有效 */
export const aiSeed: AiSeed | null =
  rawSeed && rawSeed.baseUrl && rawSeed.apiKey && rawSeed.models?.length ? rawSeed : null

/** ModelConf.key 必须与 formData.aiXxx.model 对应，这里做成稳定可预测的形式 */
export function seedModelKey(modelId: string): string {
  return `${aiSeed!.key}--${modelId}`
}

export const seededModels: ModelConf[] = aiSeed
  ? aiSeed.models.map((m) => ({
      key: seedModelKey(m.id),
      name: m.name || `${aiSeed.name} · ${m.id}`,
      color: m.color,
      data: {
        base_url: aiSeed.baseUrl,
        api_key: aiSeed.apiKey,
        model: m.id,
        protocol: aiSeed.protocol ?? 'openai-compatible',
        advanced: m.advanced ?? {},
        other: { timeout: aiSeed.timeout ?? 120000 },
      },
    }))
  : []

const resolvedDefaultId = aiSeed
  ? (aiSeed.defaultModel && aiSeed.models.some((m) => m.id === aiSeed.defaultModel)
      ? aiSeed.defaultModel
      : aiSeed.models[0]!.id)
  : undefined

/** formData.aiGreeting.model / aiFiltering.model 的默认值 */
export const defaultSeedModelKey: string | undefined = aiSeed
  ? seedModelKey(resolvedDefaultId!)
  : undefined

export const seedEnableAiGreeting: boolean = aiSeed?.enableAiGreeting ?? false
export const seedEnableAiFiltering: boolean = aiSeed?.enableAiFiltering ?? false
export const seedEnableAiReply: boolean = aiSeed?.enableAiReply ?? false
