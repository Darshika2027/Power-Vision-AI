const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
    testDir: '.',
    testMatch: 'frontend.spec.js',

    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: 0,
    workers: 1,

    reporter: [
        ['list'],
        ['html', {
            outputFolder: 'results/html-report',
            open: 'never'
        }],
        ['json', {
            outputFile: 'results/test-results.json'
        }],
        ['junit', {
            outputFile: 'results/junit-results.xml'
        }]
    ],

    outputDir: 'results/test-artifacts',

    use: {
        baseURL: 'http://127.0.0.1:4200',
        browserName: 'chromium',
        headless: true,

        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        trace: 'retain-on-failure',

        viewport: {
            width: 1366,
            height: 768
        },

        actionTimeout: 10000,
        navigationTimeout: 30000
    },

    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] }
        }
    ],

    webServer: {
        command: 'cmd /c "cd /d C:\Users\gowry\Desktop\PowerAI\frontend && npx ng serve --host 127.0.0.1 --port 4200"',
        url: 'http://127.0.0.1:4200',
        reuseExistingServer: !process.env.CI,
        timeout: 120000
    }
});
