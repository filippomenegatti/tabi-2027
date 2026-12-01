const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.cjs',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', {open:'never'}]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {name:'desktop-chromium',use:{...devices['Desktop Chrome']}},
    {name:'mobile-android',use:{...devices['Pixel 7']}},
    {name:'mobile-ios',use:{...devices['iPhone 13'],serviceWorkers:'block'}},
  ],
  webServer: {
    command: 'python3 -m http.server 4173 --bind 127.0.0.1',
    url:'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
  },
});
