import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE, normalizeState, readState, writeState, filterRepositories, paginateRepositories, categoryCounts, getTags } from '../src/catalog.js';

const categories = [
  { id: 'agents', name: 'AI agents', description: 'Autonomous assistants' },
  { id: 'vision', name: 'Image generation', description: 'Creative tools' },
  { id: 'research', name: 'Research', description: 'Scientific discovery' },
  { id: 'empty', name: 'Empty', description: 'No entries yet' },
];
const repositories = [
  { id: 'ecole/vision-lab', name: 'Café Vision', description: 'Generate images and inspect photographs.', categories: ['vision', 'research'], tags: ['Python', 'Computer vision'] },
  { id: 'zeta/agent-kit', name: 'Agent Kit', description: 'Browser automation for research.', categories: ['agents'], tags: ['Python', 'Browser'] },
  { id: 'alpha/reach', name: 'Reach', description: 'Agent access to the web.', categories: ['agents', 'research'], tags: ['TypeScript', 'Browser'] },
];

test('default and invalid URL states have clean canonical URLs', () => {
  assert.deepEqual(readState('', categories), DEFAULT_STATE);
  assert.equal(writeState(DEFAULT_STATE), '');
  const state = readState('?q=first&q=second&category=missing&sort=evil&page=-3&pageSize=13', categories);
  assert.deepEqual(state, { ...DEFAULT_STATE, query: 'first' });
  for (const page of ['Infinity', 'NaN', '1e3', '1.5', '0', '999999999999999999']) assert.equal(normalizeState({ page }).page, 1);
  assert.equal(normalizeState({ page: ' 3 ' }).page, 3);
});

test('URL state round-trips Unicode, punctuation, filters, sort, and page', () => {
  const state = normalizeState({ query: '  Café   & 画像 ', category: 'vision', tag: 'C++ / Tools', sort: 'newest', page: 42, pageSize: 24 }, categories);
  const encoded = writeState(state);
  assert.equal(encoded.startsWith('?'), false);
  assert.equal(new URLSearchParams(encoded).get('q'), 'Café & 画像');
  assert.deepEqual(readState(encoded, categories), state);
});

test('malformed Unicode, invalid escapes, and overly long queries are safe', () => {
  for (const query of ['\ud800', '\udc00', 'a\ud800b', '画像 😀', '\u0301']) {
    const state = normalizeState({ query });
    assert.doesNotThrow(() => filterRepositories(repositories, state));
    assert.deepEqual(readState(writeState(state)), state);
  }
  assert.doesNotThrow(() => filterRepositories(repositories, readState('?q=%E0%A4%A&page=%FF', categories)));
  assert.equal(normalizeState({ query: 'x'.repeat(10000) }).query.length, 500);
  assert.deepEqual(normalizeState({ query: Symbol('query'), page: Symbol('page') }), DEFAULT_STATE);
});

test('search ignores case and accents and combines words across fields', () => {
  assert.deepEqual(filterRepositories(repositories, { query: 'CAFE python PHOTOGRAPHS' }).map((repo) => repo.id), ['ecole/vision-lab']);
  assert.equal(filterRepositories(repositories, { query: 'photographs TypeScript' }).length, 0);
  assert.deepEqual(filterRepositories(repositories, { query: 'image generation' }, categories).map((repo) => repo.id), ['ecole/vision-lab']);
  assert.equal(filterRepositories(repositories, { query: 'creative' }, categories).length, 0, 'broad niche descriptions must not create unrelated matches');
});

test('category, topic, and query combine; secondary categories match', () => {
  assert.deepEqual(filterRepositories(repositories, { query: 'research', category: 'agents', tag: 'Python' }).map((repo) => repo.id), ['zeta/agent-kit']);
  assert.equal(filterRepositories(repositories, { category: 'research' }).length, 2);
  assert.equal(filterRepositories(repositories, { query: 'research', category: 'vision', tag: 'Browser' }).length, 0);
});

test('all sorts are deterministic without changing source order', () => {
  const ids = repositories.map((repo) => repo.id);
  assert.deepEqual(filterRepositories(repositories).map((repo) => repo.name), ['Agent Kit', 'Café Vision', 'Reach']);
  assert.deepEqual(filterRepositories(repositories, { sort: 'owner' }).map((repo) => repo.id), ['alpha/reach', 'ecole/vision-lab', 'zeta/agent-kit']);
  assert.deepEqual(filterRepositories(repositories, { sort: 'newest' }).map((repo) => repo.id), [...ids].reverse());
  assert.deepEqual(repositories.map((repo) => repo.id), ids);
});

test('1000 repositories can be filtered and paginated without rendering all results', () => {
  const largeCatalog = Array.from({ length: 1000 }, (_, index) => ({
    id: `owner-${index % 10}/repo-${String(index).padStart(4, '0')}`,
    name: `Repository ${String(index).padStart(4, '0')}`,
    description: index % 2 === 0 ? 'Automate browser workflows' : 'Create images',
    categories: [index % 2 === 0 ? 'agents' : 'vision'],
    tags: [index % 5 === 0 ? 'Featured' : 'Community'],
  }));
  const matches = filterRepositories(largeCatalog, { query: 'browser owner-0', category: 'agents', tag: 'Featured' });
  assert.equal(matches.length, 100);
  const page = paginateRepositories(largeCatalog, { page: 999 });
  assert.equal(page.page, 84);
  assert.equal(page.pageCount, 84);
  assert.equal(page.items.length, 4);
  assert.equal(page.start, 997);
  assert.equal(page.end, 1000);
  const filteredPage = paginateRepositories(matches, { page: 999, pageSize: 24 });
  assert.equal(filteredPage.page, 5);
  assert.equal(filteredPage.items.length, 4);
});

test('pagination clamps stale pages after filtering, including zero results', () => {
  assert.equal(normalizeState({ page: 99 }, categories, 13).page, 2);
  assert.deepEqual(paginateRepositories([], { page: 99 }), { items: [], total: 0, page: 1, pageSize: 12, pageCount: 1, start: 0, end: 0 });
  assert.equal(paginateRepositories(repositories, { page: 99 }).page, 1);
});

test('niche counts include empty and secondary categories; topics are unique and sorted', () => {
  assert.deepEqual(categoryCounts(repositories, categories), { all: 3, agents: 2, vision: 1, research: 2, empty: 0 });
  assert.deepEqual(getTags(repositories), ['Browser', 'Computer vision', 'Python', 'TypeScript']);
});
