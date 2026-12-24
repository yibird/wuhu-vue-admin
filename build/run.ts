export const run = {
  tasks: {
    'ts:app': {
      command: 'vue-tsc --noEmit -p tsconfig.app.json --pretty false',
      cache: {
        // 显式声明输入避免 Windows 下追踪 2.5 万+ node_modules 路径探测开销
        input: [
          'tsconfig.app.json',
          'package.json',
          'pnpm-lock.yaml',
          'auto-imports.d.ts',
          'types/*.d.ts',
          'src/**/*.ts',
          'src/**/*.tsx',
          'src/**/*.d.ts',
          'src/**/*.vue',
          'mock/**/*.ts',
          'mock/**/*.d.ts',
        ],
        output: [],
      },
    },
    'ts:node': {
      command: 'tsc -p tsconfig.node.json --pretty false',
      cache: {
        output: [],
      },
    },
    'lint:code': {
      command: 'vp lint',
      cache: {
        input: [
          'vite.config.ts',
          'build/lint.ts',
          'package.json',
          'pnpm-lock.yaml',
          'src/**/*.{js,ts,tsx,vue}',
          'build/**/*.ts',
          'mock/**/*.ts',
          'unocss/**/*.ts',
          'tests/**/*.{js,mjs,ts}',
        ],
        output: [],
      },
    },
    ts: {
      command: [],
      dependsOn: ['ts:app', 'ts:node'],
      cache: false,
    },
    'check:all': {
      command: [],
      dependsOn: ['ts:app', 'ts:node', 'lint:code'],
      cache: false,
    },
  },
}
