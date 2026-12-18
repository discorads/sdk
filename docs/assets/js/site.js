const root = document.documentElement;
const text = window.DOCS_TEXT ?? { copy: 'Copy', copied: 'Copied' };

const RESULT_CASES = {
  ad: {
    success: true,
    data: { id: 'ad_8f2c', sandbox: false, message: { embeds: ['…'], components: ['…'] } },
  },
  cooldown: {
    success: false,
    error: {
      code: 'COOLDOWN_ACTIVE',
      message: 'An ad was shown on this server recently.',
      retryAfterSeconds: 42,
    },
  },
  nofill: {
    success: false,
    error: {
      code: 'NO_FILL',
      message: 'No ad is available for this server right now.',
      retryAfterSeconds: 15,
    },
  },
  disabled: {
    success: false,
    error: {
      code: 'GUILD_NOT_ENABLED',
      message: 'An administrator turned sponsored messages off on this server.',
    },
  },
  sandbox: {
    success: true,
    data: { id: 'ad_test', sandbox: true, message: { embeds: ['…'], components: ['…'] } },
  },
  down: {
    success: false,
    error: { code: 'TIMEOUT', message: 'The DiscorAds API did not answer in time.' },
  },
};

function remember(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    return;
  }
}

function recall(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function setUpThemeToggle() {
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    remember('discorads-docs-theme', next);
  });
}

function collapseMenuOnSmallScreens() {
  const side = document.getElementById('side');
  if (!side || !window.matchMedia('(max-width: 59.99rem)').matches) {
    return;
  }
  side.removeAttribute('open');
  document.addEventListener('click', (event) => {
    if (side.open && event.target instanceof Node && !side.contains(event.target)) {
      side.removeAttribute('open');
    }
  });
}

const WINDOW_FILES = {
  ts: 'bot.ts',
  js: 'bot.js',
  json: 'response.json',
  http: 'request.http',
  bash: 'terminal',
  sh: 'terminal',
};

function element(name, className, content) {
  const node = document.createElement(name);
  node.className = className;
  if (content !== undefined) {
    node.textContent = content;
  }
  return node;
}

function copyButton(readText) {
  const button = element('button', 'copy', text.copy);
  button.type = 'button';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(readText());
    } catch {
      return;
    }
    button.textContent = text.copied;
    button.dataset.done = '';
    setTimeout(() => {
      button.textContent = text.copy;
      delete button.dataset.done;
    }, 1500);
  });
  return button;
}

function windowDots() {
  const dots = element('span', 'window-dots');
  dots.setAttribute('aria-hidden', 'true');
  dots.append(element('i', ''), element('i', ''), element('i', ''));
  return dots;
}

function lineNumbers(code) {
  const count = code.textContent.replace(/\n$/, '').split('\n').length;
  const gutter = element(
    'div',
    'window-gutter',
    Array.from({ length: count }, (_, index) => index + 1).join('\n'),
  );
  gutter.setAttribute('aria-hidden', 'true');
  return gutter;
}

function wrapInEditorWindow(block, language) {
  const code = block.querySelector('code');
  const shell = element('div', 'window editor');
  const bar = element('div', 'window-bar');
  const body = element('div', 'window-body');
  bar.append(windowDots(), element('span', 'window-file', WINDOW_FILES[language] ?? 'snippet'));
  if (language) {
    bar.append(element('span', 'window-lang', language));
  }
  bar.append(copyButton(() => code.textContent));
  block.replaceWith(shell);
  if (code.textContent.trim() !== '') {
    body.append(lineNumbers(code));
  }
  body.append(block);
  shell.append(bar, body);
}

function buildCodeWindows() {
  for (const block of document.querySelectorAll('.prose div.highlighter-rouge')) {
    const language = [...block.classList]
      .find((name) => name.startsWith('language-'))
      ?.slice('language-'.length);
    wrapInEditorWindow(block, language);
  }
  for (const pre of document.querySelectorAll('.widget pre')) {
    wrapInEditorWindow(pre, 'json');
  }
  for (const terminal of document.querySelectorAll('.window.terminal')) {
    terminal
      .querySelector('.window-bar')
      .append(copyButton(() => terminal.querySelector('pre:not([hidden]) code').textContent));
  }
}

function selectTab(group, name) {
  for (const tab of group.querySelectorAll('[data-tab]')) {
    tab.setAttribute('aria-selected', String(tab.dataset.tab === name));
  }
  for (const panel of group.querySelectorAll('[data-panel]')) {
    panel.hidden = panel.dataset.panel !== name;
  }
}

function setUpTabs() {
  for (const group of document.querySelectorAll('[data-tabs]')) {
    const key = `discorads-docs-${group.dataset.tabs}`;
    const saved = recall(key);
    if (saved && group.querySelector(`[data-tab="${saved}"]`)) {
      selectTab(group, saved);
    }
    for (const tab of group.querySelectorAll('[data-tab]')) {
      tab.addEventListener('click', () => {
        selectTab(group, tab.dataset.tab);
        remember(key, tab.dataset.tab);
      });
    }
  }
}

function buildTableOfContents() {
  const toc = document.getElementById('toc');
  if (!toc) {
    return;
  }
  const pairs = [...document.querySelectorAll('.prose h2[id]')].map((heading) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = `#${heading.id}`;
    link.textContent = heading.textContent;
    item.appendChild(link);
    toc.appendChild(item);
    return { heading, link };
  });
  if (pairs.length === 0) {
    toc.parentElement.hidden = true;
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries.filter((candidate) => candidate.isIntersecting)) {
        for (const pair of pairs) {
          pair.link.classList.toggle('active', pair.heading === entry.target);
        }
      }
    },
    { rootMargin: '-80px 0px -70% 0px' },
  );
  for (const pair of pairs) {
    observer.observe(pair.heading);
  }
}

function showResultCase(explorer, name) {
  for (const tab of explorer.querySelectorAll('[data-case]')) {
    tab.setAttribute('aria-selected', String(tab.dataset.case === name));
  }
  const note = document.getElementById('explorer-text');
  document.getElementById('explorer-code').textContent = JSON.stringify(
    RESULT_CASES[name],
    null,
    2,
  );
  note.textContent = note.dataset[name];
}

function setUpResultExplorer() {
  const explorer = document.getElementById('result-explorer');
  if (!explorer) {
    return;
  }
  for (const tab of explorer.querySelectorAll('[data-case]')) {
    tab.addEventListener('click', () => showResultCase(explorer, tab.dataset.case));
  }
  showResultCase(explorer, 'ad');
}

const SEARCH_LIMIT = 12;
const SNIPPET_BEFORE = 40;
const SNIPPET_LENGTH = 150;

function fold(value) {
  return [...value]
    .map((character) => {
      const plain = character.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
      return plain.length === 1 ? plain : character;
    })
    .join('');
}

function sectionsOf(page, html) {
  const article = new DOMParser().parseFromString(html, 'text/html').querySelector('.prose');
  if (!article) {
    return [];
  }
  const sections = [];
  let current = { ...page, heading: page.title, anchor: '', parts: [] };
  for (const node of article.children) {
    if (node.tagName === 'H1') {
      continue;
    }
    if ((node.tagName === 'H2' || node.tagName === 'H3') && node.id) {
      sections.push(current);
      current = { ...page, heading: node.textContent.trim(), anchor: node.id, parts: [] };
      continue;
    }
    current.parts.push(node.textContent);
  }
  sections.push(current);
  return sections.map(({ parts, ...section }) => {
    const text = parts.join(' ').replace(/\s+/g, ' ').trim();
    return {
      ...section,
      text,
      foldedText: fold(text),
      foldedHeading: fold(section.heading),
      foldedTitle: fold(section.title),
    };
  });
}

async function loadSearchIndex() {
  const pages = JSON.parse(document.getElementById('search-pages')?.textContent ?? '[]');
  const indexed = await Promise.all(
    pages.map(async (page) => {
      const response = await fetch(page.url);
      if (!response.ok) {
        throw new Error(`${response.status} ${page.url}`);
      }
      return sectionsOf(page, await response.text());
    }),
  );
  return indexed.flat();
}

function scoreSection(section, terms, phrase) {
  let score = 0;
  for (const term of terms) {
    const inHeading = section.foldedHeading.includes(term);
    const inTitle = section.foldedTitle.includes(term);
    const inText = section.foldedText.includes(term);
    if (!inHeading && !inTitle && !inText) {
      return 0;
    }
    score += (inHeading ? 10 : 0) + (inTitle ? 4 : 0) + (inText ? 1 : 0);
  }
  if (section.foldedHeading.startsWith(phrase)) {
    score += 20;
  }
  if (section.foldedText.includes(phrase)) {
    score += 3;
  }
  return section.anchor === '' ? score + 1 : score;
}

function searchSections(sections, query) {
  const phrase = fold(query.trim());
  const terms = phrase.split(/\s+/).filter(Boolean);
  if (terms.length === 0) {
    return { terms, hits: [] };
  }
  const hits = sections
    .map((section) => ({ section, score: scoreSection(section, terms, phrase) }))
    .filter((hit) => hit.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, SEARCH_LIMIT)
    .map((hit) => hit.section);
  return { terms, hits };
}

function highlighted(text, foldedText, terms) {
  const fragment = document.createDocumentFragment();
  let cursor = 0;
  while (cursor < text.length) {
    let next = -1;
    let length = 0;
    for (const term of terms) {
      const index = foldedText.indexOf(term, cursor);
      if (index !== -1 && (next === -1 || index < next)) {
        next = index;
        length = term.length;
      }
    }
    if (next === -1) {
      fragment.append(text.slice(cursor));
      break;
    }
    fragment.append(text.slice(cursor, next), element('mark', '', text.slice(next, next + length)));
    cursor = next + length;
  }
  return fragment;
}

function snippetOf(section, terms) {
  const first = Math.min(
    ...terms.map((term) => section.foldedText.indexOf(term)).filter((index) => index !== -1),
  );
  const start = Number.isFinite(first) ? Math.max(0, first - SNIPPET_BEFORE) : 0;
  const end = Math.min(section.text.length, start + SNIPPET_LENGTH);
  const text = `${start > 0 ? '…' : ''}${section.text.slice(start, end)}${end < section.text.length ? '…' : ''}`;
  return highlighted(text, fold(text), terms);
}

function resultItem(section, terms, index) {
  const item = element('li', 'search-result');
  const link = element('a', '');
  item.id = `search-result-${index}`;
  item.setAttribute('role', 'option');
  item.setAttribute('aria-selected', 'false');
  link.href = section.anchor ? `${section.url}#${section.anchor}` : section.url;
  link.tabIndex = -1;
  const crumb = section.anchor ? `${section.group} · ${section.title}` : section.group;
  const heading = element('strong', 'search-result-heading');
  heading.append(highlighted(section.heading, section.foldedHeading, terms));
  link.append(element('span', 'search-result-crumb', crumb), heading);
  if (section.text) {
    const snippet = element('span', 'search-result-text');
    snippet.append(snippetOf(section, terms));
    link.append(snippet);
  }
  item.append(link);
  return item;
}

function isMac() {
  return /mac|iphone|ipad/i.test(navigator.userAgentData?.platform ?? navigator.platform ?? '');
}

function isTyping(target) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

function setUpSearch() {
  const dialog = document.getElementById('search');
  const input = document.getElementById('search-input');
  const list = document.getElementById('search-results');
  const status = document.getElementById('search-status');
  if (!dialog || !input || !list || !status) {
    return;
  }
  let index = null;
  let loading = null;
  let active = -1;

  const items = () => [...list.children];

  const setActive = (next) => {
    const all = items();
    if (all.length === 0) {
      active = -1;
      input.removeAttribute('aria-activedescendant');
      return;
    }
    active = (next + all.length) % all.length;
    for (const [position, item] of all.entries()) {
      item.setAttribute('aria-selected', String(position === active));
    }
    input.setAttribute('aria-activedescendant', all[active].id);
    all[active].scrollIntoView({ block: 'nearest' });
  };

  const render = () => {
    list.replaceChildren();
    const query = input.value;
    if (query.trim() === '') {
      status.textContent = '';
      input.setAttribute('aria-expanded', 'false');
      setActive(-1);
      return;
    }
    if (!index) {
      status.textContent = text.searchLoading;
      return;
    }
    const { terms, hits } = searchSections(index, query);
    list.append(...hits.map((section, position) => resultItem(section, terms, position)));
    input.setAttribute('aria-expanded', String(hits.length > 0));
    status.textContent =
      hits.length === 0 ? text.searchEmpty : text.searchCount.replace('{n}', String(hits.length));
    setActive(0);
  };

  const load = () => {
    loading ??= loadSearchIndex()
      .then((sections) => {
        index = sections;
        render();
      })
      .catch(() => {
        loading = null;
        status.textContent = text.searchFailed;
      });
    return loading;
  };

  const open = () => {
    if (dialog.open) {
      input.select();
      return;
    }
    dialog.showModal();
    input.select();
    load();
    render();
  };

  document.getElementById('search-key').textContent = isMac() ? '⌘ K' : 'Ctrl K';
  document.getElementById('search-open')?.addEventListener('click', open);
  document.getElementById('search-close')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
  list.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) {
      dialog.close();
    }
  });
  input.addEventListener('input', render);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive(active + (event.key === 'ArrowDown' ? 1 : -1));
    }
    if (event.key === 'Enter' && active !== -1) {
      event.preventDefault();
      items()[active].querySelector('a').click();
    }
  });
  document.addEventListener('keydown', (event) => {
    const shortcut = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey);
    if (shortcut || (event.key === '/' && !isTyping(event.target))) {
      event.preventDefault();
      open();
    }
  });
}

setUpThemeToggle();
collapseMenuOnSmallScreens();
buildCodeWindows();
setUpTabs();
buildTableOfContents();
setUpResultExplorer();
setUpSearch();
