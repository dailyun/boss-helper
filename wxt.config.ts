import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'

import ui from '@nuxt/ui/vite'
import vueJsx from '@vitejs/plugin-vue-jsx'
import tailwindShadowDOM from 'vite-plugin-tailwind-shadowdom'
import { defineConfig } from 'wxt'

import { version } from './package.json'

const matches = ['*://zhipin.com/*', '*://*.zhipin.com/*']

/**
 * 本地 AI 预置配置（含 API Key）。
 * 该文件被 .gitignore 排除；不存在时 __AI_SEED__ 注入为 null，扩展行为与上游一致。
 */
const AI_SEED_FILE = resolve(__dirname, 'ai-seed.local.json')
/** 本地个人求职偏好（筛选规则 / 提示词 / 延迟 / 投递上限），同样被 .gitignore 排除 */
const CONF_SEED_FILE = resolve(__dirname, 'conf-seed.local.json')
const aiSeed = existsSync(AI_SEED_FILE)
  ? (JSON.parse(readFileSync(AI_SEED_FILE, 'utf8')) as Record<string, unknown>)
  : null
const confSeed = existsSync(CONF_SEED_FILE)
  ? (JSON.parse(readFileSync(CONF_SEED_FILE, 'utf8')) as Record<string, unknown>)
  : null

/**
 * 上游把官方 manifest `key` 写死在配置里，本地构建会得到与 Chrome 商店版
 * 完全相同的扩展 ID，导致 chrome://extensions 加载失败或互相顶掉。
 * 默认剥离 -> 本地构建获得独立 ID，可与商店版共存（存储互相隔离）。
 * 需要复刻官方 ID 时： WXT_KEEP_EXT_KEY=1 bun run build:chrome
 */
const KEEP_OFFICIAL_EXT_KEY = process.env.WXT_KEEP_EXT_KEY === '1'

if (aiSeed) {
  const models = Array.isArray(aiSeed.models) ? aiSeed.models.length : 0
  console.warn(
    `\x1b[35m[ai-seed]\x1b[0m 已注入 ${models} 个预置模型（密钥仅存在于本地构建产物，勿分享 .output/）`,
  )
}
if (confSeed) {
  console.warn(
    `\x1b[36m[conf-seed]\x1b[0m 已注入 ${Object.keys(confSeed).length} 项预置配置（优先级低于用户已保存配置）`,
  )
}
if (!KEEP_OFFICIAL_EXT_KEY) {
  console.warn('\x1b[33m[ext-key]\x1b[0m 已剥离官方 manifest key，本地构建将使用独立扩展 ID')
}

const extKey = (browser: string) => {
  if (!KEEP_OFFICIAL_EXT_KEY) return {}
  const keys: Record<string, string | undefined> = {
    edge: undefined, //'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAq+hJAUmfZSTB6c7QOXiU6r1JUMLM3C/CDTVolB5pU/DAkO3Y3uVh/YWWaV8m2wIrLSjN7n1CZ+zmRlO+YpUq2vZRILq8WXFePCfHe8EqVY9mjj04BqqRuttHpJqMeXl1aVbKmICKj3cNEprGzJJvaAorz0NJxD82oLXf8CMIW0MHUjvwgmNc9HTD41glvX6CzW1r4qvwl4MSdZRPVf5dmhp+CWoaAcjqEpHbu+EZV5WpfQz9XCsmBXmMAFLyBtn62Xvy86c9PntIRw8xMikqmi8lVyOgT8oSM2U8EFyMsESoT2qCQXgUf0FMtKipoNs7xM7FtdOppNylHa6jJyYdRwIDAQAB',
    chrome:
      'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxCHedeutoVPRmAkHsKoev5NdPRNcre8U1Z7a1MbceU7BQRIkMhiIApkBpvoTW30dcUQ/V3UOB6v4Crvkr40Hjr8u1uygcWynl12/+gIcNriIKgZh+udWCkKCFHs5pFEdoXUaQqym+eEBkJCo5HwgxYkxXA94/a2Vtnd5u7Mk0nWyk40qx1wxATYEi10C5L82U32F6KgvIY7YqhtFaM9N2utW4rlbtMgeEOEANG6fo4IBhEM/+n5kbch5K2KAH70fMKUq9aOj43b3gTM4mT90tF1jfMRgLW26d6zfUhMQBG2SqQSc6AoN25r+Q5D79OcezUE1S8iBkzb1MM2GfkFxJQIDAQAB',
    firefox: '{1b66669d-c871-43f3-8c0c-d8a1c0566071}',
  }
  if (!(browser in keys) || !keys[browser]) {
    return {}
  }
  if (browser === 'firefox') {
    return {
      browser_specific_settings: {
        gecko: {
          id: keys['firefox'],
          strict_min_version: '109.0',
        },
      },
    }
  }
  return { key: keys[browser] }
}

export default defineConfig({
  srcDir: 'src',
  outDirTemplate: '{{browser}}-mv{{manifestVersion}}',
  modules: ['@wxt-dev/module-vue'],
  zip: {
    excludeSources: ['**/.env*'],
  },
  // imports: false,

  vite: () => ({
    resolve: {
      alias: {
        'devlog-ui': resolve(__dirname, 'packages/devlog-ui/src'),
      },
    },
    define: {
      __APP_VERSION__: JSON.stringify(version),
      __AI_SEED__: JSON.stringify(aiSeed),
      __CONF_SEED__: JSON.stringify(confSeed),
    },
    ssr: {
      noExternal: [
        '@webext-core/storage',
        '@webext-core/messaging',
        '@webext-core/proxy-service',
        '@nuxt/ui',
        '@nuxt/icon',
      ],
    },
    plugins: [
      vueJsx(),
      ui({
        // autoImport: false,
        // components: false,
        colorMode: false,
        router: false,
        prose: false,
        ui: {
          colors: {
            primary: 'teal',
            neutral: 'gray',
            warning: 'orange',
            success: 'emerald',
            error: 'rose',
          },
          badge: {
            defaultVariants: {
              color: 'neutral',
              variant: 'subtle',
            },
          },
          alert: {
            slots: {
              root: 'px-4 py-2',
              description: 'text-wrap',
            },
            defaultVariants: {
              orientation: 'horizontal',
            },
          },
          toast: {
            slots: {
              description: 'text-wrap',
            },
          },
          button: {
            slots: {
              base: 'cursor-pointer',
            },
            defaultVariants: {
              variant: 'subtle',
            },
          },
          tabs: {
            slots: {
              trigger: 'cursor-pointer',
            },
          },
          link: {
            base: 'no-underline hover:underline',
          },
          formField: {
            slots: {
              // container: 'flex flex-1',
              // root: 'justify-start items-center',
            },
            defaultVariants: {
              orientation: 'horizontal',
            },
          },
          modal: {
            slots: {
              overlay: 'z-200',
              content: 'z-220',
              footer: 'justify-end',
            },
          },
          chatMessage: {
            variants: {
              side: {
                right: {
                  container: 'flex-row-reverse justify-start',
                },
              },
            },
          },
          slideover: {
            slots: {
              content: 'z-230',
            },
          },
        },
      }),
      tailwindShadowDOM(),
    ],
  }),
  dev: {},
  manifest: ({ browser }) => ({
    ...extKey(browser),
    default_locale: 'zh_CN',
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    permissions: ['storage', 'notifications'],
    web_accessible_resources: [
      {
        resources: ['boss.js'],
        matches,
      },
    ],
    host_permissions: ['http://*/*', 'https://*/*'],
  }),
  webExt: {
    disabled: true,
  },
})
