/* What the shell every page shares needs from the installed library: the
 * palettes the header's palette menu offers, and the component categories the
 * Components rail lists, each with its components. Written to
 * src/data/shell.json, which the site's own modules import, so the header and
 * the rail are drawn from the library the site installed and nothing else.
 *
 * The build runs it first (tools/build.mjs). The file is committed, so CI
 * fails a build whose library changed without it.
 *
 *   node tools/shell-data.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => JSON.parse(readFileSync(resolve(ROOT, 'node_modules/@prismata/core', path), 'utf8'));
const tokens = read('tokens/prismata.json');
const catalogue = read('tokens/catalogue.json');

/* A category's one line: the first sentence of the catalogue's description. */
const first = (text) => text.split(/(?<=\.)\s/, 1)[0];

const shell = {
  palettes: Object.entries(tokens.palettes).map(([key, p]) => ({
    key, name: p.name, light: p.modes.light.primary, dark: p.modes.dark.primary,
  })),
  categories: catalogue.categories.map((category) => ({
    id: category.id, name: category.name, line: first(category.description),
    components: category.components.map(({ id, name }) => ({ id, name })),
  })),
};

writeFileSync(resolve(ROOT, 'src/data/shell.json'), `${JSON.stringify(shell, null, 1)}\n`);
