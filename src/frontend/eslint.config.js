import js from '@eslint/js';
import react from '@eslint-react/eslint-plugin';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default [
    {
        files: ['src/**/*.{js,jsx}'],
        languageOptions: {
            globals: globals.browser,
            parserOptions: { ecmaFeatures: { jsx: true } },
        },
        plugins: {
            '@eslint-react': react,
            'react-hooks': hooks,
        },
        rules: {
            ...js.configs.recommended.rules,
            ...react.configs.dom.rules,
            '@eslint-react/no-missing-key': 'error',
            '@eslint-react/no-duplicate-key': 'error',
            'react-hooks/rules-of-hooks': 'error',
            'react-hooks/exhaustive-deps': 'warn',
        },
    },
];
