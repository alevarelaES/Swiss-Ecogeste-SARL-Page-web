import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Règles de correction uniquement : la mise en forme relève de Prettier.
export default tseslint.config(
    { ignores: ['dist', 'dist-infomaniak', 'dist-ssr', 'studio', 'node_modules', 'test-results', 'playwright-report'] },
    {
        files: ['**/*.{ts,tsx}'],
        extends: [js.configs.recommended, ...tseslint.configs.recommended],
        languageOptions: {
            ecmaVersion: 2022,
            globals: { ...globals.browser, ...globals.node },
        },
        plugins: { 'react-hooks': reactHooks },
        rules: {
            'react-hooks/rules-of-hooks': 'error',
            'react-hooks/exhaustive-deps': 'warn',
            // Dette existante dans src/ et scripts/ : signalée sans bloquer la CI.
            '@typescript-eslint/no-explicit-any': 'warn',
            'no-useless-escape': 'warn',
        },
    },
    {
        // Scripts ponctuels de migration Sanity et pré-rendu.
        files: ['scripts/**/*.ts'],
        rules: {
            '@typescript-eslint/no-unused-vars': 'warn',
            'no-irregular-whitespace': 'warn',
        },
    },
);
