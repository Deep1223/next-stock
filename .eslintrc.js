module.exports = {
    extends: [
        'react-app',
        'react-app/jest'
    ],
    globals: {
        chrome: 'readonly',
        browser: 'readonly'
    },
    env: {
        browser: true,
        webextensions: true,
        es6: true,
        node: true
    },
    rules: {
        'no-undef': 'error',
        'no-unused-vars': 'warn'
    },
    overrides: [
        {
            files: ['src/**/*.js'],
            globals: {
                chrome: 'readonly'
            }
        }
    ]
};
