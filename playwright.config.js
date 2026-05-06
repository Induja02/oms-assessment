const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
    testDir: './tests',
    timeout: 30000,
    retries: 0,
    workers: 1,
    fullyParallel: false,

    reporter: [
        ['list'],
        ['html', { outputFolder: 'playwright-report', open: 'never' }],
        ['json', { outputFile: 'test-results/results.json' }]
    ],

    use: {
        baseURL: 'http://localhost:3001',
        extraHTTPHeaders: {
            'Content-Type': 'application/json'
        }
    },

    projects: [
        {
            name: 'api-tests',
            testDir: './tests'
        }
    ],

    // Start mock server before tests
    webServer: {
        command: 'node mock-server/server.js',
        port: 3001,
        reuseExistingServer: true,
        timeout: 10000
    }
});
