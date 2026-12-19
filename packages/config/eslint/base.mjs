import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

const APP_PACKAGES = ['@cm/web', '@cm/api', '@cm/worker'];

/**
 * Shared flat ESLint config.
 * Enforces the workspace dependency rules:
 *  - apps must not import other apps
 *  - packages must not import apps
 *
 * @param {{ self?: string, type?: 'app' | 'package' | 'config', ignores?: string[] }} [options]
 */
export function createConfig({ self, type = 'package', ignores = [] } = {}) {
  const restricted = [];

  if (type === 'package') {
    restricted.push({
      group: [
        ...APP_PACKAGES.flatMap((pkg) => [pkg, `${pkg}/*`]),
        '../../apps/*',
        '../../../apps/*',
      ],
      message: 'Packages must not import applications.',
    });
  }

  if (type === 'app' && self) {
    const others = APP_PACKAGES.filter((pkg) => pkg !== self);
    restricted.push({
      group: others.flatMap((pkg) => [pkg, `${pkg}/*`]),
      message: 'Applications must not import other applications.',
    });
  }

  return [
    {
      ignores: [
        'dist/**',
        '.next/**',
        'node_modules/**',
        'coverage/**',
        '.turbo/**',
        'next-env.d.ts',
        ...ignores,
      ],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
      languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        globals: { ...globals.node, ...globals.browser },
      },
      rules: {
        '@typescript-eslint/no-unused-vars': [
          'error',
          { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
        ],
        '@typescript-eslint/no-explicit-any': 'warn',
        'no-restricted-imports':
          restricted.length > 0 ? ['error', { patterns: restricted }] : 'off',
      },
    },
    {
      files: ['**/*.cjs', '**/*.js'],
      languageOptions: { sourceType: 'commonjs' },
      rules: { '@typescript-eslint/no-require-imports': 'off' },
    },
    {
      files: ['prisma/seed.ts'],
      rules: { 'no-console': 'off' },
    },
  ];
}

export default createConfig;
