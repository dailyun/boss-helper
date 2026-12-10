import type { ModelAdvanced, ModelConf, ModelProtocol } from './type'

export interface AiSeedModel {
  /** 服务商侧的模型 ID，例如 qwen3.8-flash */
  id: string
  /**
   * 本地唯一标识，用于区分「同一个模型 ID 的不同参数配置」。
   * 缺省用 id。ModelConf.key = `${seed.key}--${slug}`。
   */
  slug?: string
  /** 在扩展模型列表里显示的名称 */
  name?: string
  color?: string
  /**
   * 按模型覆盖的请求参数，会 deep-merge 进请求体。
   * 千问这类推理模型可用 { "body": { "enable_thinking": false } } 关闭思考：
   * 实测筛选任务总 token 从 2912 降到 1367（-53%），评分质量无可见下降。
   * 但招呼语这类自由文本任务关掉思考后指令遵循会变差（超长、用禁用词），
   * 因此两者应分别配置。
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
  /** 下面四项填的是 model 的 slug（缺省 id），用于按功能分配不同参数配置 */
  defaultModel?: string
  greetingModel?: string
  filteringModel?: string
  replyModel?: string
  /** 是否默认打开「AI 招呼语」 */
  enableAiGreeting?: boolean
  /** 是否默认打开「AI 筛选」 */
  enableAiFiltering?: boolean
  /** 是否默认打开「AI 自动回复」（上游 v0.5.6 未接线，配了也不生效） */
  enableAiReply?: boolean
}

const rawSeed: AiSeed | null = typeof __AI_SEED__ !== 'undefined' ? __AI_SEED__ : null

/** 只有 baseUrl + apiKey + models 齐全才认为预置有效 */
export const aiSeed: AiSeed | null =
  rawSeed && rawSeed.baseUrl && rawSeed.apiKey && rawSeed.models?.length ? rawSeed : null

/** model 的本地唯一标识 */
export function seedSlug(m: AiSeedModel): string {
  return m.slug || m.id
}

/** ModelConf.key 必须与 formData.aiXxx.model 对应，做成稳定可预测的形式 */
export function seedModelKey(slug: string): string {
  return `${aiSeed!.key}--${slug}`
}

export const seededModels: ModelConf[] = aiSeed
  ? aiSeed.models.map((m) => ({
      key: seedModelKey(seedSlug(m)),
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

/** 把功能级 slug 解析成 ModelConf.key；未指定或不存在时回落到 defaultModel，再回落到 models[0] */
function resolveKey(slug?: string): string | undefined {
  if (!aiSeed) return undefined
  const known = (s?: string) => s && aiSeed.models.some((m) => seedSlug(m) === s)
  const fallback = aiSeed.models[0]!
  const target = known(slug)
    ? slug!
    : known(aiSeed.defaultModel)
      ? aiSeed.defaultModel!
      : seedSlug(fallback)
  return seedModelKey(target)
}

/** formData.aiGreeting / aiFiltering / aiReply 的 model 默认值 */
export const defaultSeedModelKey: string | undefined = resolveKey()
export const greetingSeedModelKey: string | undefined = resolveKey(aiSeed?.greetingModel)
export const filteringSeedModelKey: string | undefined = resolveKey(aiSeed?.filteringModel)
export const replySeedModelKey: string | undefined = resolveKey(aiSeed?.replyModel)

export const seedEnableAiGreeting: boolean = aiSeed?.enableAiGreeting ?? false
export const seedEnableAiFiltering: boolean = aiSeed?.enableAiFiltering ?? false
export const seedEnableAiReply: boolean = aiSeed?.enableAiReply ?? false
