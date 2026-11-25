/**
 * One command to try Share & Play (forms, polls, landing pages, games...) on this computer with no Supabase account:
 *
 *   pnpm dev:cloud
 *
 * It starts the local backend (a real Postgres in memory with every migration, scripts/cloud-dev-server.mjs) and the
 * web app pointed at it. Open the address it prints, choose "Create an account" with any email and password, and use
 * the features. Everything is kept in memory and is gone when you stop it. This is for trying things out only.
 */
import { spawn } from 'node:child_process';
import { startDevBackend } from './cloud-dev-server.mjs';

const BACKEND_PORT = Number(process.env.CLOUD_DEV_PORT || 54330);
const APP_PORT = Number(process.env.CLOUD_APP_PORT || 3400);

const backend = await startDevBackend({ port: BACKEND_PORT, quiet: true, admin: false });
const url = `http://127.0.0.1:${backend.port}`;

const app = spawn('pnpm', ['--filter', '@banao/web', 'exec', 'next', 'dev', '-p', String(APP_PORT)], {
  stdio: 'inherit',
  shell: true,
  env: {
    ...process.env,
    // Its own build folder, so it never overwrites the one a normal `next start` preview is serving.
    NEXT_DIST_DIR: '.next-dev',
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'local-dev-anon-key-not-a-secret-0123456789',
    NEXT_PUBLIC_APP_URL: `http://localhost:${APP_PORT}`
  }
});

console.log(`\nShare & Play on this computer, with a local backend at ${url} (kept in memory).\nOpen http://localhost:${APP_PORT}/share and create an account with any email and password.\nPress Ctrl+C to stop; everything you made is then gone.\n`);

const stop = async () => {
  app.kill();
  await backend.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
app.on('exit', stop);
