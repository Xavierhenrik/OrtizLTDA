import { defineConfig, devices } from '@playwright/test';

const APP_URL = 'http://127.0.0.1:3100';
const SUPABASE_URL = 'http://127.0.0.1:54321';

export default defineConfig({
  testDir: './e2e',
  // Os testes compartilham o mesmo Supabase em memória.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { ...devices['Desktop Chrome'], baseURL: APP_URL, trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'node e2e/support/fake-supabase.mjs',
      url: `${SUPABASE_URL}/__test/state`,
      reuseExistingServer: false,
    },
    {
      command: 'npx next build --no-lint && npm run start -- -p 3100',
      url: APP_URL,
      timeout: 180_000,
      reuseExistingServer: false,
      env: { NEXT_PUBLIC_SUPABASE_URL: SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'chave-falsa' },
    },
  ],
});
