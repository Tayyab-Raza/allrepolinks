import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateCatalog } from '../src/schema.js';
import { renderCatalog, replaceCatalog } from '../scripts/build-readme.mjs';

const repositories = JSON.parse(await readFile(new URL('../data/repositories.json', import.meta.url), 'utf8'));
const categories = JSON.parse(await readFile(new URL('../data/categories.json', import.meta.url), 'utf8'));
const originalIds = ['ethanplusai/harvey', 'Jakeschincariol/day-trader-skill', 'latent-spaces/brag', 'public-apis/public-apis', 'Upendhar10/DSA-Javascript', 'Upendhar10/LogicBuilding101', 'Tayyab-Raza/marketpilot-core', 'ethanplusai/jarvis', 'ai-job-search-dev/ai-job-search', 'Moh4696/open-3d-skills', 'NousResearch/hermes-agent', 'heydamir/unslop', 'wquguru/cicada'];
const requestedIds = ['wquguru/cicada', 'Panniantong/Agent-Reach', 'Tencent/BrowserSkill', 'synvia-corp/Open-Higgsfield', 'buildingopen/opengtm'];

test('the collection has valid metadata and retains every original and requested repo once', () => {
  assert.deepEqual(validateCatalog(repositories, categories), []);
  for (const id of new Set([...originalIds, ...requestedIds])) assert.equal(repositories.filter((repo) => repo.id.toLowerCase() === id.toLowerCase()).length, 1, id);
});

test('validation rejects case-insensitive duplicates and unknown category references', () => {
  assert.ok(validateCatalog([...repositories, { ...repositories[0], id: repositories[0].id.toUpperCase() }], categories).some((error) => error.includes('Duplicate repository')));
  assert.ok(validateCatalog([{ ...repositories[0], categories: ['unknown'] }], categories).some((error) => error.includes('Invalid categories')));
  assert.ok(validateCatalog(repositories, [...categories, { name: 'Missing ID', description: 'Test' }]).length);
  assert.ok(validateCatalog([{ ...repositories[0], id: 'owner/repo?redirect=bad' }], categories).length);
  assert.ok(validateCatalog([{ ...repositories[0], tags: ['Python', 'python'] }], categories).length);
});

test('the README is synchronized, has accurate badges, and lists every repo exactly once', async () => {
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  const catalog = renderCatalog(repositories, categories);
  assert.equal(replaceCatalog(readme, catalog), readme);
  assert.ok(catalog.includes(`Repositories-${repositories.length}-`));
  for (const repo of repositories) assert.equal(catalog.split(`](https://github.com/${repo.id})`).length - 1, 1, repo.id);
  assert.ok(readme.includes('My%20Dev%20Universe'));
  assert.ok(readme.includes('Keep Learning. Keep Building.'));
});

test('generated tables escape characters that would break Markdown or HTML', () => {
  const catalog = renderCatalog([{ ...repositories[0], name: 'Safe | <repo>', description: 'One\nTwo | Three <four>' }], categories);
  assert.ok(catalog.includes('Safe &#124; &lt;repo&gt;'));
  assert.ok(catalog.includes('One Two &#124; Three &lt;four&gt;'));
});

test('the generator refuses missing or duplicated marker pairs', () => {
  assert.throws(() => replaceCatalog('No markers', ''), /marker/);
  assert.throws(() => replaceCatalog('<!-- catalog:start --><!-- catalog:start --><!-- catalog:end -->', ''), /marker/);
});
