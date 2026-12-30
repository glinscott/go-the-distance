import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Writes dist/sw.js with a list of everything in the build, so the game can be played offline.
const hash = (b) => createHash('sha256').update(b).digest('hex').slice(0, 12);
const offline = () => ({
  name: 'offline', apply: 'build', closeBundle() {
    const files = {};
    for (const d of readdirSync('dist', { recursive: true, withFileTypes: true })) {
      if (!d.isFile() || d.name.startsWith('.') || d.name === 'sw.js') continue;
      const path = `${d.parentPath}/${d.name}`; files[path.replaceAll('\\', '/').replace(/^dist\//, '')] = hash(readFileSync(path));
    }
    const list = JSON.stringify(files, Object.keys(files).sort());
    writeFileSync('dist/sw.js', readFileSync('tools/sw.js', 'utf8').replace('__FILES__', () => list).replace('__BUILD__', hash(list)));
  },
});
export default defineConfig({ base: './', plugins: [viteSingleFile(), offline()], build: { assetsInlineLimit: 1e8, chunkSizeWarningLimit: 4000 } });
