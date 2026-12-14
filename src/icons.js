const paths = {
  search: '<circle cx="10.8" cy="10.8" r="7.3"/><path d="m16 16 4.5 4.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M9 5h12M9 12h12M9 19h12M3 5h.01M3 12h.01M3 19h.01"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  'arrow-up-right': '<path d="M7 17 17 7M7 7h10v10"/>',
  'arrow-right': '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H4m6 6-6-6 6-6"/>',
  'book-open': '<path d="M12 6v15m0-15C8 2 3 3 2 4v15c3-2 7-1 10 2m0-15c4-4 9-3 10-2v15c-3-2-7-1-10 2"/>',
  'git-branch': '<circle cx="6" cy="4" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="20" r="2"/><path d="M6 6v12m12-10c0 5-12 3-12 8"/>',
  github: '<path d="M9 19c-4 1-4-2-6-2m12 5v-4c0-1-.2-1.6-.7-2.1 3-.4 6-1.5 6-6.9 0-1.5-.5-2.7-1.5-3.7.2-.5.7-2.2-.2-4.1 0 0-1.2-.4-4.1 1.5a14 14 0 0 0-7 0C4.6.8 3.4 1.2 3.4 1.2c-.9 1.9-.4 3.6-.2 4.1-1 1-1.5 2.2-1.5 3.7 0 5.4 3 6.5 6 6.9-.5.5-.7 1.1-.7 2.1v4" transform="translate(1 0) scale(.95)"/>',
  bot: '<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4M8 12h.01M16 12h.01M9 16h6M1 11v5m22-5v5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12a20 20 0 0 0 18 0M12 11v4"/>',
  chart: '<path d="M3 3v18h18M7 14l4-5 4 3 6-7"/>',
  code: '<path d="m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 1.4-3.4A2 2 0 0 1 17 14h1a4 4 0 0 0 4-4c0-4-5-7-10-7Z"/><path d="M7 9h.01M12 6h.01M17 8h.01M6 14h.01"/>',
  message: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4ZM7 8h10M7 13h7"/>',
};

export const categoryIcons = { all: 'layers', 'ai-agents': 'bot', 'sales-marketing': 'briefcase', 'trading-finance': 'chart', 'developer-tools': 'code', 'creative-tools': 'palette', communication: 'message', learning: 'book-open' };

export function icon(name) {
  const template = document.createElement('template');
  // Markup comes exclusively from the static icon registry above.
  template.innerHTML = `<svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.code}</svg>`;
  return template.content.firstElementChild;
}

export function hydrateIcons() {
  document.querySelectorAll('[data-icon]').forEach((element) => element.replaceChildren(icon(element.dataset.icon)));
}
