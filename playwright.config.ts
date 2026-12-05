import { defineConfig, devices } from '@playwright/test';

// Smoke test of the real stack: Express API (local Postgres from server/.env) + Vite dev server.
// Dedicated ports so it never reuses another app listening on 3000/5001.
const CLIENT_PORT = 3100;
const API_PORT = 5101; // also API_URL in e2e/helpers.ts

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: 0,
  use: {
    baseURL: `http://localhost:${CLIENT_PORT}`,
    trace: 'retain-on-failure'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: /mobile\.spec\.ts/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /mobile\.spec\.ts/ }
  ],
  webServer: [
    {
      command: 'npm run start --workspace server',
      url: `http://localhost:${API_PORT}/api/scores/leaderboard`,
      env: {
        PORT: String(API_PORT),
        FRONTEND_URLS: `http://localhost:${CLIENT_PORT}`,
        BETTER_AUTH_URL: `http://localhost:${API_PORT}`
      },
      reuseExistingServer: false,
      timeout: 30_000
    },
    {
      command: 'npm run dev --workspace client',
      url: `http://localhost:${CLIENT_PORT}`,
      env: {
        PORT: String(CLIENT_PORT),
        VITE_API_URL: `http://localhost:${API_PORT}`
      },
      reuseExistingServer: false,
      timeout: 120_000
    }
  ]
});
