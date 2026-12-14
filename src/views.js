import { icon, categoryIcons } from './icons.js';

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function externalLink(url, className, label) {
  const link = element('a', className, label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

export function renderCategories(container, select, categories, counts, state) {
  const entries = [{ id: 'all', name: 'All repositories' }, ...categories];
  container.replaceChildren(...entries.map(({ id, name }) => {
    const button = element('button', 'category-button');
    button.type = 'button';
    button.dataset.category = id;
    button.setAttribute('aria-pressed', String(id === state.category));
    button.append(icon(categoryIcons[id]), element('span', '', name), element('span', 'category-count', String(counts[id])));
    return button;
  }));
  select.replaceChildren(...entries.map(({ id, name }) => {
    const option = element('option', '', `${name} (${counts[id]})`);
    option.value = id;
    return option;
  }));
  select.value = state.category;
}

export function renderRepositories(container, repositories, categories) {
  const categoryMap = new Map(categories.map((category) => [category.id, category]));
  const cards = repositories.map((repo) => {
    const url = `https://github.com/${repo.id}`;
    const card = element('article', 'repo-card');
    card.dataset.category = repo.categories[0];
    const heading = element('div', 'repo-card-heading');
    const initials = repo.name.split(/[\s-]+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
    const avatar = element('span', 'repo-avatar', initials);
    avatar.setAttribute('aria-hidden', 'true');
    const titleBlock = element('div', 'repo-title-block');
    const title = element('h3', 'repo-title');
    const titleLink = externalLink(url, '', repo.name);
    titleLink.setAttribute('aria-label', `${repo.name} on GitHub (opens in a new tab)`);
    title.append(titleLink);
    titleBlock.append(title, element('p', 'repo-owner', repo.id.split('/')[0]));
    const open = externalLink(url, 'repo-open');
    open.setAttribute('aria-label', `Open ${repo.id} on GitHub (new tab)`);
    open.append(icon('arrow-up-right'));
    // The title is the primary keyboard link. The corner arrow is a visual shortcut.
    open.tabIndex = -1;
    heading.append(avatar, titleBlock, open);
    const tags = element('ul', 'repo-tags');
    tags.setAttribute('aria-label', 'Topics');
    tags.append(...repo.tags.slice(0, 3).map((tag) => {
      const item = element('li');
      item.append(element('span', 'repo-tag', tag));
      return item;
    }));
    const footer = element('div', 'repo-card-footer');
    const category = categoryMap.get(repo.categories[0]);
    const categoryButton = element('button', 'repo-category');
    categoryButton.type = 'button';
    categoryButton.dataset.category = category.id;
    categoryButton.setAttribute('aria-label', `Filter by ${category.name}`);
    categoryButton.append(icon(categoryIcons[category.id]), document.createTextNode(category.name));
    const link = externalLink(url, 'github-link', 'View repo');
    link.setAttribute('aria-label', `View ${repo.name} repository on GitHub (new tab)`);
    link.append(icon('arrow-up-right'));
    footer.append(categoryButton, link);
    card.append(heading, element('p', 'repo-description', repo.description), tags, footer);
    return card;
  });
  container.replaceChildren(...cards);
}

export function renderActiveFilters(container, state, categories) {
  const filters = [
    state.query && { key: 'query', label: `Search: ${state.query}` },
    state.category !== 'all' && { key: 'category', label: categories.find(({ id }) => id === state.category)?.name },
    state.tag !== 'all' && { key: 'tag', label: `Topic: ${state.tag}` },
  ].filter(Boolean);
  container.replaceChildren(...filters.map(({ key, label }) => {
    const button = element('button', 'filter-chip', label);
    button.type = 'button';
    button.dataset.removeFilter = key;
    button.setAttribute('aria-label', `Remove ${label} filter`);
    button.append(icon('x'));
    return button;
  }));
  container.hidden = !filters.length;
}

export function renderPagination(container, pagination) {
  container.hidden = pagination.pageCount <= 1;
  if (container.hidden) { container.replaceChildren(); return; }
  const summary = element('span', 'page-summary', `Page ${pagination.page} of ${pagination.pageCount}`);
  const buttons = element('div', 'page-buttons');
  const pageButton = (page, label, name, iconName) => {
    const button = element('button', 'page-button', label);
    button.type = 'button';
    button.dataset.page = page;
    button.setAttribute('aria-label', name);
    if (iconName) button.prepend(icon(iconName));
    return button;
  };
  const previous = pageButton(pagination.page - 1, 'Prev', 'Previous page', 'arrow-left');
  previous.disabled = pagination.page === 1;
  buttons.append(previous);
  const pages = [...new Set([1, pagination.page - 1, pagination.page, pagination.page + 1, pagination.pageCount])].filter((page) => page > 0 && page <= pagination.pageCount).sort((a, b) => a - b);
  pages.forEach((page, index) => {
    if (index && page - pages[index - 1] > 1) buttons.append(element('span', 'page-ellipsis', '…'));
    const button = pageButton(page, String(page), `Page ${page}`);
    if (page === pagination.page) button.setAttribute('aria-current', 'page');
    buttons.append(button);
  });
  const next = pageButton(pagination.page + 1, 'Next', 'Next page', 'arrow-right');
  next.disabled = pagination.page === pagination.pageCount;
  buttons.append(next);
  container.replaceChildren(summary, buttons);
}
