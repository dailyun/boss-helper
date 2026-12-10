import { ref, toRaw } from 'vue'

import { counter } from '@/message'
import { jsonClone } from '@/utils/deepmerge'
import { logger } from '@/utils/logger'

import { seededModels } from './seed'
import type { ModelConf, ModelConfData } from './type'

export * from './chatModel'

const toast = useToast()
export const confModelKey = 'conf-model'

/** Only migrate the retired protocol flag; advanced is deliberately left untouched. */
export function migrateModelConfig<T extends ModelConf>(config: T): T {
  if (!config.data) return config
  const data = { ...config.data } as ModelConfData & { responses?: boolean }
  if (!data.protocol) {
    data.protocol = data.responses === true ? 'openai-responses' : 'openai-compatible'
  }
  delete data.responses
  return { ...config, data }
}

export type { ModelConf, ModelConfData, ModelProtocol, ModelAdvanced } from './type'

const modelData = ref<ModelConf[]>([])

export const useModel = () => {
  async function init() {
    let data = await counter.storageGet<ModelConf[]>(confModelKey, [])

    // 首次使用且构建时注入了预置提供商 -> 落盘一份，之后完全由用户在 UI 里管理
    if ((!data || data.length === 0) && seededModels.length > 0) {
      modelData.value = jsonClone(seededModels)
      await counter.storageSet(confModelKey, toRaw(modelData.value))
      logger.debug(
        'ai模型数据: 已注入构建期预置提供商',
        modelData.value.map((m) => `${m.name} (${m.data?.model})`),
      )
      return
    }

    logger.debug('ai模型数据', data)
    modelData.value = data.map(migrateModelConfig)
  }

  async function save(options: { silent?: boolean } = {}) {
    await counter.storageSet(confModelKey, toRaw(modelData.value))
    if (!options.silent) {
      toast.add({
        title: '保存成功',
        color: 'success',
      })
    }
  }

  return {
    initModel: init,
    modelData,
    saveModel: save,
  }
}
