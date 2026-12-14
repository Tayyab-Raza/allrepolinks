/** Shared by the browser, README generator, and data checks. */
export function validateCatalog(repositories, categories) {
  const errors = [];
  const validText = (value) => typeof value === 'string' && value.trim() === value && value.length > 0;
  if (!Array.isArray(repositories) || !repositories.length) errors.push('repositories must be a non-empty array');
  if (!Array.isArray(categories) || !categories.length) errors.push('categories must be a non-empty array');
  if (errors.length) return errors;
  const categoryIds = new Set();
  for (const category of categories) {
    if (!category || typeof category.id !== 'string' || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(category.id) || category.id === 'all') {
      errors.push('Each category needs a unique kebab-case id other than all');
      continue;
    }
    if (categoryIds.has(category.id)) errors.push(`Duplicate category: ${category.id}`);
    categoryIds.add(category.id);
    if (!validText(category.name) || !validText(category.description)) errors.push(`Invalid category metadata: ${category.id}`);
  }
  const repoIds = new Set();
  for (const repo of repositories) {
    if (!repo || !/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\/[A-Za-z0-9_.-]+$/.test(repo.id) || repo.id.endsWith('/.') || repo.id.endsWith('/..')) {
      errors.push('Each repository needs a valid owner/repo id');
      continue;
    }
    const id = repo.id.toLowerCase();
    if (repoIds.has(id)) errors.push(`Duplicate repository: ${repo.id}`);
    repoIds.add(id);
    if (!validText(repo.name) || !validText(repo.description)) errors.push(`Invalid repository metadata: ${repo.id}`);
    if (!Array.isArray(repo.categories) || !repo.categories.length || repo.categories.some((category) => !categoryIds.has(category)) || new Set(repo.categories).size !== repo.categories.length) errors.push(`Invalid categories: ${repo.id}`);
    if (!Array.isArray(repo.tags) || !repo.tags.length || repo.tags.some((tag) => !validText(tag) || tag === 'all') || new Set(repo.tags.map((tag) => String(tag).toLowerCase())).size !== repo.tags.length) errors.push(`Invalid tags: ${repo.id}`);
  }
  return errors;
}
