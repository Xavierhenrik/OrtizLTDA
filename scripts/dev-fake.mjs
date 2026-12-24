/**
 * Sobe o Supabase em memória e o Next apontando para ele: roda o projeto sem conta nem segredo.
 * Aceita outro comando do Next: `node scripts/dev-fake.mjs build`.
 */
import { spawn } from 'node:child_process';

const url = 'http://127.0.0.1:54321';
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'chave-falsa' };

const processes = [
  spawn(process.execPath, ['e2e/support/fake-supabase.mjs'], { stdio: 'inherit', env }),
  spawn(process.execPath, ['node_modules/next/dist/bin/next', process.argv[2] ?? 'dev'], {
    stdio: 'inherit',
    env,
  }),
];

function stop(code = 0) {
  processes.forEach((child) => child.kill());
  process.exit(code);
}

processes.forEach((child) => child.on('exit', (code) => stop(code ?? 0)));
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
