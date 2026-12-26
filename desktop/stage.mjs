// Gathers the files the app shows: the game's own page, unchanged, in dist/.
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
rmSync(here('dist'), { recursive: true, force: true });
for (const part of ['index.html', 'css', 'js']) cpSync(here(`../${part}`), here(`dist/${part}`), { recursive: true, filter: (f) => !f.endsWith('.DS_Store') });
