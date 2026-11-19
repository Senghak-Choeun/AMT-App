// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    settings: {
      'import/resolver': {
        node: { extensions: ['.js', '.jsx', '.ts', '.tsx'] },
        typescript: true,
      },
    },
    rules: {
      'import/no-unresolved': [
        'error',
        {
          ignore: [
            '^@expo/vector-icons$',
            '^@expo-google-fonts/(inter|kantumruy-pro|plus-jakarta-sans)$',
          ],
        },
      ],
    },
  },
]);
