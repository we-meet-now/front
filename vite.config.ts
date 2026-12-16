import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import react from '@vitejs/plugin-react';
import { parse } from 'dotenv';
import { expand } from 'dotenv-expand';
import { readFileSync } from 'node:fs';
import path from 'path';
import { defineConfig } from 'vite';
import svgr from 'vite-plugin-svgr';

const useWindowsEnv = process.env.WEMEET_WINDOWS_ENV === 'true';

if (useWindowsEnv) {
  const parsed = parse(readFileSync(path.resolve(__dirname, '.env.windows')));
  const processEnv = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  );
  expand({ parsed, processEnv });

  for (const [key, value] of Object.entries(parsed)) {
    if (key.startsWith('VITE_') && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

export default defineConfig({
  envDir: useWindowsEnv ? false : undefined,
  plugins: [react(), vanillaExtractPlugin(), svgr()],
  define: {
    global: 'globalThis',
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
