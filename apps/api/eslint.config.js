import boundaries from 'eslint-plugin-boundaries';

import { config } from '@ecopark-hub/eslint-config/base';

export default [
  ...config,
  { ignores: ['src/generated/**'] },
  {
    files: ['src/**/*.ts'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
        },
      },
      'boundaries/files': [{ category: 'app', pattern: 'src/*.ts' }],
      'boundaries/elements': [
        { type: 'config', pattern: 'src/config' },
        { type: 'generated', pattern: 'src/generated' },
        { type: 'infrastructure', pattern: 'src/infrastructure' },
        { type: 'shared', pattern: 'src/shared' },
        {
          type: 'module',
          pattern: 'src/modules/*',
          capture: ['moduleName'],
        },
      ],
      'boundaries/ignore': ['src/generated/**'],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          checkUnknownLocals: true,
          policies: [
            {
              from: { file: { categories: 'app' } },
              allow: {
                to: [
                  { file: { categories: 'app' } },
                  { element: { type: ['config', 'infrastructure', 'shared'] } },
                  { element: { type: 'module', fileInternalPath: 'index.ts' } },
                ],
              },
            },
            {
              from: { element: { type: 'config' } },
              allow: { to: { element: { type: 'config' } } },
            },
            {
              from: { element: { type: 'generated' } },
              allow: { to: { element: { type: 'generated' } } },
            },
            {
              from: { element: { type: 'infrastructure' } },
              allow: {
                to: {
                  element: {
                    type: ['config', 'generated', 'infrastructure', 'shared'],
                  },
                },
              },
            },
            {
              from: { element: { type: 'shared' } },
              allow: {
                to: [
                  { element: { type: 'shared' } },
                  {
                    module: {
                      origin: 'local',
                    },
                  },
                ],
              },
            },
            {
              from: { element: { type: 'module' } },
              allow: {
                to: [
                  { element: { type: 'shared' } },
                  { element: { type: 'infrastructure' } },
                  {
                    element: {
                      type: 'module',
                      captured: {
                        moduleName: '{{ from.element.captured.moduleName }}',
                      },
                    },
                  },
                  {
                    element: {
                      type: 'module',
                      fileInternalPath: 'index.ts',
                    },
                  },
                  {
                    module: {
                      origin: 'local',
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    },
  },
];
