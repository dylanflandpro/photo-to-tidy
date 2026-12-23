import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:5173', trace: 'retain-on-failure' },
  // The app is made for phones: touch screen, no hover
  projects: [{ name: 'phone', use: devices['Pixel 7'] }],
  webServer: {
    command: 'pnpm dev --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
})
