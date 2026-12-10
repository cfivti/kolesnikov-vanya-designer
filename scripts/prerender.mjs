import { readFile, writeFile } from 'node:fs/promises';
import { render } from '../.prerender/entry-server.js';

const page = new URL('../dist/index.html', import.meta.url);
const template = await readFile(page, 'utf8');
if (!template.includes('<!--app-html-->')) throw new Error('Missing prerender marker');
await writeFile(page, template.replace('<!--app-html-->', () => render()));
