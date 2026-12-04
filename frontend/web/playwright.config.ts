import { defineConfig } from '@playwright/test'

const port = process.env.FINSPECT_WEB_TEST_PORT ?? '4173'
const url = 'http://127.0.0.1:' + port

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: url,
    launchOptions: { executablePath: process.env.FINSPECT_BROWSER_EXECUTABLE },
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --strictPort --bypass-lock --port ' + port,
    url,
    reuseExistingServer: false,
  },
})
