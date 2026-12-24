import { execSync } from 'node:child_process';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

/** Shown on the title screen, so anyone can tell which version, and exactly which commit, they are playing. */
function version(): string {
  try { return `${pkg.version} (${execSync('git log -1 --format=%h', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()})`; } catch { return pkg.version; }
}

export default defineConfig({
  // Relative paths work at any address, including https://<owner>.github.io/cybermine/
  base: './',
  define: { __BUILD__: JSON.stringify(version()) },
  plugins: [react()],
  server: { port: 5173 },
  build: {
    // The licences of Phaser, React and the fonts ask for their notices to travel with every copy of the game.
    license: { fileName: 'THIRD-PARTY-LICENSES.md' },
    chunkSizeWarningLimit: 1600, // Phaser is one large library
  },
});
