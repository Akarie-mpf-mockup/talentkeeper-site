import fs from 'node:fs';

// Published column sources live here; private scheduled drafts are not in this directory.
export const columnSlugs = fs.readdirSync(new URL('../content/column/', import.meta.url), { withFileTypes: true })
  .filter(entry => entry.isDirectory() && /^seo-\d{3}$/.test(entry.name))
  .map(entry => entry.name)
  .sort();
if (!columnSlugs.length) throw new Error('No published column sources found');
