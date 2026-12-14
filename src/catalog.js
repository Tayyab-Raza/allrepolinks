/** Pure queries. Array order is the collection's insertion order. */
export const DEFAULT_STATE = Object.freeze({ query: '', category: 'all', tag: 'all', sort: 'name', page: 1, pageSize: 12 });
const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
const string = (value) => typeof value === 'string' ? value : '';
const clean = (value) => string(value).toWellFormed().trim();
const fold = (value) => string(value).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const compare = (a, b) => collator.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0);

function positiveInteger(value, fallback) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^[1-9]\d*$/.test(value.trim()))) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function normalizeState(input = {}, categories, repositoryCount) {
  const source = input && typeof input === 'object' ? input : {};
  let category = clean(source.category) || 'all';
  if (categories && category !== 'all' && !categories.some((entry) => entry.id === category)) category = 'all';
  const size = positiveInteger(source.pageSize, 12);
  const pageSize = [12, 24, 48].includes(size) ? size : 12;
  let page = positiveInteger(source.page, 1);
  if (Number.isFinite(repositoryCount) && repositoryCount >= 0) page = Math.min(page, Math.max(1, Math.ceil(repositoryCount / pageSize)));
  return {
    query: clean(source.query).replace(/\s+/gu, ' ').slice(0, 500).toWellFormed(),
    category,
    tag: clean(source.tag) || 'all',
    sort: ['name', 'newest', 'owner'].includes(source.sort) ? source.sort : 'name',
    page,
    pageSize,
  };
}

export function readState(search = '', categories) {
  const params = new URLSearchParams(search);
  return normalizeState({ query: params.get('q'), category: params.get('category'), tag: params.get('tag'), sort: params.get('sort'), page: params.get('page'), pageSize: params.get('pageSize') }, categories);
}

/** Canonical query string without a leading question mark. */
export function writeState(input = {}) {
  const state = normalizeState(input);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(state)) {
    if (value !== DEFAULT_STATE[key]) params.set(key === 'query' ? 'q' : key, String(value));
  }
  return params.toString();
}

export function filterRepositories(repositories, input = {}, categories = []) {
  const state = normalizeState(input);
  const tokens = fold(state.query).split(/\s+/u).filter(Boolean);
  const labels = new Map(categories.map((category) => [category.id, category.name]));
  return repositories.map((repository, index) => ({ repository, index }))
    .filter(({ repository: repo }) => {
      if (state.category !== 'all' && !repo.categories.includes(state.category)) return false;
      if (state.tag !== 'all' && !repo.tags.includes(state.tag)) return false;
      const text = fold([repo.id, repo.name, repo.description, ...repo.categories, ...repo.categories.map((id) => labels.get(id) || ''), ...repo.tags].join(' '));
      return tokens.every((token) => text.includes(token));
    })
    .sort((a, b) => {
      if (state.sort === 'newest') return b.index - a.index;
      const ownerOrder = state.sort === 'owner' ? compare(a.repository.id.split('/')[0], b.repository.id.split('/')[0]) : 0;
      return ownerOrder || compare(a.repository.name, b.repository.name) || compare(a.repository.id, b.repository.id) || a.index - b.index;
    }).map(({ repository }) => repository);
}

export function paginateRepositories(repositories, input = {}) {
  const state = normalizeState(input, undefined, repositories.length);
  const offset = (state.page - 1) * state.pageSize;
  const items = repositories.slice(offset, offset + state.pageSize);
  return { items, total: repositories.length, page: state.page, pageSize: state.pageSize, pageCount: Math.max(1, Math.ceil(repositories.length / state.pageSize)), start: repositories.length ? offset + 1 : 0, end: repositories.length ? offset + items.length : 0 };
}

export function categoryCounts(repositories, categories) {
  return Object.fromEntries([['all', repositories.length], ...categories.map(({ id }) => [id, repositories.filter((repo) => repo.categories.includes(id)).length])]);
}

export function getTags(repositories) {
  return [...new Set(repositories.flatMap((repo) => repo.tags))].sort(compare);
}
