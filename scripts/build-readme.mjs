import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { validateCatalog } from '../src/schema.js';
import { categoryCounts } from '../src/catalog.js';

const root = new URL('../', import.meta.url);
const start = '<!-- catalog:start -->';
const end = '<!-- catalog:end -->';
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\|/g, '&#124;').replace(/[\r\n]+/g, ' ');

export function renderCatalog(repositories, categories) {
  const errors = validateCatalog(repositories, categories);
  if (errors.length) throw new Error(errors.join('\n'));
  const counts = categoryCounts(repositories, categories);
  const lines = [
    start,
    '',
    '<p align="center">',
    `<img src="https://img.shields.io/badge/Repositories-${repositories.length}-6366f1?style=for-the-badge&logo=github&logoColor=white" alt="${repositories.length} repositories" />`,
    '<img src="https://img.shields.io/badge/Focus-AI%20%26%20Development-06b6d4?style=for-the-badge" alt="AI and development" />',
    '<img src="https://img.shields.io/badge/Learn-Build%20%26%20Practice-22c55e?style=for-the-badge" alt="Learn build and practice" />',
    '</p>',
    '',
    '## Browse by niche',
    '',
    'Use the niche links below or your browser’s **Ctrl/Cmd + F** to find a name or topic in this README. The web catalog adds full-text search, combined niche and topic filters, sorting, grid/list views, and pagination.',
    '',
    '| Niche | Repos | What you’ll find |',
    '| --- | ---: | --- |',
    ...categories.map((category) => `| [${escape(category.name)}](#${category.id}) | ${counts[category.id]} | ${escape(category.description)} |`),
    '',
    '*Counts include secondary niches. Each repository is listed once below, under its primary niche; the web catalog finds it in every matching niche.*',
    '',
  ];
  for (const category of categories) {
    lines.push(`<a id="${category.id}"></a>`, '', `### ${escape(category.name)}`, '', '| Repository | What it does | Topics |', '| --- | --- | --- |');
    for (const repo of repositories.filter((entry) => entry.categories[0] === category.id).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      lines.push(`| [**${escape(repo.name)}**](https://github.com/${repo.id})<br><sub>${escape(repo.id)}</sub> | ${escape(repo.description)} | ${repo.tags.map(escape).join(' · ')} |`);
    }
    lines.push('', '[Back to niches ↑](#browse-by-niche)', '');
  }
  lines.push(end);
  return lines.join('\n');
}

export function replaceCatalog(readme, catalog) {
  const from = readme.indexOf(start);
  const to = readme.indexOf(end);
  if (from === -1 || to < from || readme.indexOf(start, from + start.length) !== -1 || readme.indexOf(end, to + end.length) !== -1) throw new Error('README must contain exactly one catalog marker pair');
  return `${readme.slice(0, from)}${catalog}${readme.slice(to + end.length)}`;
}

async function main() {
  const [repositories, categories, readme] = await Promise.all([
    readFile(new URL('data/repositories.json', root), 'utf8').then(JSON.parse),
    readFile(new URL('data/categories.json', root), 'utf8').then(JSON.parse),
    readFile(new URL('README.md', root), 'utf8'),
  ]);
  const next = replaceCatalog(readme, renderCatalog(repositories, categories));
  if (process.argv.includes('--check')) {
    if (next !== readme) throw new Error('README catalog is out of date. Run npm run docs.');
    console.log(`README and ${repositories.length} repository entries are in sync.`);
  } else {
    await writeFile(new URL('README.md', root), next, 'utf8');
    console.log(`Generated README catalog for ${repositories.length} repositories.`);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
