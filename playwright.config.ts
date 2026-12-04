import { defineConfig, devices } from '@playwright/test';

// Smoke test of the real stack: Express API (local Postgres from server/.env) + CRA dev server.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run start --workspace server',
      url: 'http://localhost:5001/api/scores/leaderboard',
      reuseExistingServer: !process.env.CI,
      timeout: 30_000
    },
    {
      command: 'npm run start --workspace client',
      url: 'http://localhost:3000',
      env: { BROWSER: 'none', REACT_APP_API_URL: 'http://localhost:5001' },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000
    }
  ]
});
