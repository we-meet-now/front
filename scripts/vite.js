import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const windows = args.includes('--windows') || process.env.npm_config_windows === 'true';
const viteArgs = args.filter((arg) => arg !== '--windows');
const vite = fileURLToPath(new URL('./bin/vite.js', import.meta.resolve('vite/package.json')));
const child = spawn(process.execPath, [vite, ...viteArgs], {
  stdio: 'inherit',
  env: { ...process.env, ...(windows ? { WEMEET_WINDOWS_ENV: 'true' } : {}) },
});

child.on('error', (error) => {
  console.error(error);
  process.exitCode = 1;
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exitCode = code ?? 1;
  }
});
