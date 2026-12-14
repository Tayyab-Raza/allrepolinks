import { DEFAULT_STATE, normalizeState, readState, writeState, filterRepositories, paginateRepositories, categoryCounts, getTags } from './catalog.js';
import { hydrateIcons } from './icons.js';
import { element, renderCategories, renderRepositories, renderActiveFilters, renderPagination } from './views.js';
import { validateCatalog } from './schema.js';

const $ = (selector) => document.querySelector(selector);
const ui = {
  search: $('#search'), tags: $('#tag-select'), sort: $('#sort-select'), category: $('#category-select'),
  categoryList: $('#category-list'), list: $('#repository-list'), results: $('#result-count'),
  filters: $('#active-filters'), clear: $('#clear-filters'), empty: $('#empty-state'),
  error: $('#error-state'), pages: $('#pagination'), heading: $('#directory-title'),
};
let repositories = [];
let categories = [];
let tags = [];
let state = { ...DEFAULT_STATE };
let ready = false;
let searchTimer;

hydrateIcons();

function updateURL(mode) {
  const query = writeState(state);
  const nextURL = `${location.pathname}${query ? `?${query}` : ''}${location.hash}`;
  if (nextURL !== `${location.pathname}${location.search}${location.hash}`) history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', nextURL);
}

function render(mode = 'replace', { syncSearch = true } = {}) {
  const focusedCategory = ui.categoryList.contains(document.activeElement) ? document.activeElement.dataset.category : null;
  state = normalizeState(state, categories);
  if (state.tag !== 'all' && !tags.includes(state.tag)) state.tag = 'all';
  const matches = filterRepositories(repositories, state, categories);
  const pagination = paginateRepositories(matches, state);
  state.page = pagination.page;
  updateURL(mode);
  if (syncSearch) ui.search.value = state.query;
  ui.tags.value = state.tag;
  ui.sort.value = state.sort;
  ui.heading.textContent = state.category === 'all' ? 'All repositories' : categories.find(({ id }) => id === state.category).name;
  renderCategories(ui.categoryList, ui.category, categories, categoryCounts(repositories, categories), state);
  if (focusedCategory) [...ui.categoryList.querySelectorAll('button')].find((button) => button.dataset.category === focusedCategory)?.focus({ preventScroll: true });
  renderRepositories(ui.list, pagination.items, categories);
  renderActiveFilters(ui.filters, state, categories);
  renderPagination(ui.pages, pagination);
  ui.list.setAttribute('aria-busy', 'false');
  ui.empty.hidden = pagination.total !== 0;
  ui.clear.hidden = !state.query && state.category === 'all' && state.tag === 'all';
  const count = element('strong', '', String(pagination.total));
  ui.results.replaceChildren();
  if (pagination.total) ui.results.append(`Showing ${pagination.start}–${pagination.end} of `, count, ` ${pagination.total === 1 ? 'repository' : 'repositories'}`);
  else ui.results.append(count, ' repositories found');
}

function change(patch, { focus = false } = {}) {
  if (!ready) return;
  clearTimeout(searchTimer);
  // Flush pending typing into the current entry before a discrete filter change.
  if (state.query !== ui.search.value) {
    state = normalizeState({ ...state, query: ui.search.value, page: 1 }, categories);
    updateURL('replace');
  }
  state = { ...state, ...patch };
  render('push');
  if (focus) ui.search.focus();
}

function reset() {
  change({ query: '', category: 'all', tag: 'all', page: 1 }, { focus: true });
}

async function loadCatalog() {
  ui.error.hidden = true;
  ui.results.textContent = 'Loading the collection…';
  ui.list.setAttribute('aria-busy', 'true');
  try {
    const responses = await Promise.all(['repositories', 'categories'].map((name) => fetch(new URL(`../data/${name}.json`, import.meta.url))));
    if (responses.some((response) => !response.ok)) throw new Error('Catalog request failed');
    [repositories, categories] = await Promise.all(responses.map((response) => response.json()));
    const errors = validateCatalog(repositories, categories);
    if (errors.length) throw new Error(errors.join('; '));
    tags = getTags(repositories);
    ui.tags.replaceChildren(element('option', '', 'All topics'), ...tags.map((tag) => {
      const option = element('option', '', tag);
      option.value = tag;
      return option;
    }));
    ui.tags.firstElementChild.value = 'all';
    $('#repo-count').textContent = repositories.length;
    $('#niche-count').textContent = categories.length;
    state = readState(location.search, categories);
    ready = true;
    [ui.search, ui.category, ui.tags, ui.sort].forEach((control) => { control.disabled = false; });
    render();
  } catch (error) {
    ready = false;
    ui.error.hidden = false;
    ui.results.textContent = 'Collection unavailable';
    ui.list.setAttribute('aria-busy', 'false');
    console.error('Unable to load repository catalog:', error);
  }
}

ui.search.addEventListener('input', (event) => {
  if (event.isComposing) return;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state = { ...state, query: ui.search.value, page: 1 };
    // Keep spaces and the caret while typing; canonical state can stay trimmed.
    render('replace', { syncSearch: false });
  }, 140);
});
$('#search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  change({ query: ui.search.value, page: 1 });
});
ui.tags.addEventListener('change', () => change({ tag: ui.tags.value, page: 1 }));
ui.sort.addEventListener('change', () => change({ sort: ui.sort.value, page: 1 }));
ui.category.addEventListener('change', () => change({ category: ui.category.value, page: 1 }));
document.addEventListener('click', (event) => {
  const categoryButton = event.target.closest('button[data-category]');
  if (categoryButton) change({ category: categoryButton.dataset.category, page: 1 });
  const filterButton = event.target.closest('button[data-remove-filter]');
  if (filterButton) {
    const key = filterButton.dataset.removeFilter;
    change({ [key]: DEFAULT_STATE[key], page: 1 }, { focus: true });
  }
  const pageButton = event.target.closest('button[data-page]');
  if (pageButton && !pageButton.disabled) {
    change({ page: Number(pageButton.dataset.page) });
    ui.heading.tabIndex = -1;
    ui.heading.focus({ preventScroll: true });
    $('#directory').scrollIntoView({ behavior: 'instant', block: 'start' });
  }
});
ui.clear.addEventListener('click', reset);
$('#empty-reset').addEventListener('click', reset);
$('#retry-load').addEventListener('click', loadCatalog);
window.addEventListener('popstate', () => {
  if (!ready) return;
  clearTimeout(searchTimer);
  state = readState(location.search, categories);
  render();
});

function setView(view) {
  const isList = view === 'list';
  ui.list.classList.toggle('is-list', isList);
  $('#grid-view').setAttribute('aria-pressed', String(!isList));
  $('#list-view').setAttribute('aria-pressed', String(isList));
  try { localStorage.setItem('dev-universe-view', isList ? 'list' : 'grid'); } catch { /* Storage can be unavailable in private or embedded contexts. */ }
}
$('#grid-view').addEventListener('click', () => setView('grid'));
$('#list-view').addEventListener('click', () => setView('list'));
try { setView(localStorage.getItem('dev-universe-view')); } catch { setView('grid'); }

document.addEventListener('keydown', (event) => {
  const editing = event.target.matches('input, textarea, select, [contenteditable="true"]');
  if (((event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !editing) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) && ready) {
    event.preventDefault();
    ui.search.focus();
  }
  if (event.key === 'Escape' && event.target === ui.search) change({ query: '', page: 1 }, { focus: true });
});

loadCatalog();
