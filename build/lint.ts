export const lint = {
  rules: {
    'oxc/no-barrel-file': 'error',
    'import/no-cycle': 'off',
    'no-unused-expressions': 'off',
  },
  plugins: [
    'eslint',
    'typescript',
    'unicorn',
    'import',
    'jsx-a11y',
    'promise',
    'vue',
    'oxc',
  ],
  overrides: [
    {
      files: ['src/constants/**'],
      rules: {
        'oxc/no-barrel-file': 'off',
      },
    },
    {
      files: ['src/utils/**'],
      rules: {
        'oxc/no-barrel-file': 'off',
      },
    },
    {
      files: ['src/errors/**'],
      rules: {
        'oxc/no-barrel-file': 'off',
      },
    },
    {
      files: ['src/hooks/**'],
      rules: {
        'oxc/no-barrel-file': 'off',
      },
    },
    {
      files: ['src/apis/**'],
      rules: {
        'oxc/no-barrel-file': 'off',
      },
    },
    {
      // 低代码内核的公共出口:145 个符号分散在 schema / expression / registry /
      // runtime / ai 五个域,显式列举会与子模块入口重复维护,因此允许聚合导出
      files: ['src/views/template/low-code/core/index.ts'],
      rules: {
        'oxc/no-barrel-file': 'off',
      },
    },
  ],
  ignorePatterns: [
    'node_modules',
    'dist',
    '**/*.mock.ts.*.mjs',
    'src/styles/fonts/fonts.extended.css',
  ],
}
