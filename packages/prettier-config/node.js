const base = require('./base.js');

/**
 * Prettier configuration for Node.js / NestJS applications.
 *
 * @see https://prettier.io/docs/configuration
 * @type {import("prettier").Config}
 */
module.exports = {
  ...base,
  importOrder: [
    '^(node:.*)$',
    '^@nestjs/(.*)$',
    '<THIRD_PARTY_MODULES>',
    '^@ecopark-hub/(.*)$',
    '^@(config|infrastructure|modules|shared|generated)/(.*)$',
    '^@/(.*)$',
    '^[./]',
  ],
  importOrderSeparation: true,
  importOrderSortSpecifiers: true,
  importOrderParserPlugins: ['typescript', 'decorators-legacy'],
};
