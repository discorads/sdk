const root = document.documentElement;
const text = window.DOCS_TEXT ?? { copy: 'Copy', copied: 'Copied' };
const SVG_NS = 'http://www.w3.org/2000/svg';
const COOLDOWN_SECONDS = 60;
const WINDOW_MINUTES = 10;
const CHART_LABEL_MINUTES = 2;
const CHART_LEFT = 20;
const CHART_WIDTH = 680;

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
  if (side && window.matchMedia('(max-width: 59.99rem)').matches) {
    side.removeAttribute('open');
  }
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

function animateCounters() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  for (const node of document.querySelectorAll('[data-count]')) {
    const target = Number(node.dataset.count);
    if (target === 0) {
      continue;
    }
    const start = performance.now();
    const frame = (now) => {
      const progress = Math.min((now - start) / 900, 1);
      node.textContent = String(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) {
        requestAnimationFrame(frame);
      }
    };
    node.textContent = '0';
    requestAnimationFrame(frame);
  }
}

function svgShape(name, attributes) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    node.setAttribute(key, value);
  }
  return node;
}

function chartX(minute) {
  return CHART_LEFT + (minute / WINDOW_MINUTES) * CHART_WIDTH;
}

function drawCooldownChart(rate, chart) {
  const perMinute = Number(rate.value);
  let shown = 0;
  let skipped = 0;
  let lastAd = Number.NEGATIVE_INFINITY;
  chart.textContent = '';
  chart.appendChild(
    svgShape('line', {
      x1: CHART_LEFT,
      y1: 48,
      x2: CHART_LEFT + CHART_WIDTH,
      y2: 48,
      stroke: 'currentColor',
      'stroke-opacity': 0.35,
    }),
  );
  for (let minute = 0; minute <= WINDOW_MINUTES; minute += CHART_LABEL_MINUTES) {
    const x = chartX(minute);
    chart.appendChild(
      svgShape('line', {
        x1: x,
        y1: 40,
        x2: x,
        y2: 56,
        stroke: 'currentColor',
        'stroke-opacity': 0.5,
      }),
    );
    const label = svgShape('text', {
      x,
      y: 84,
      'text-anchor': 'middle',
      'font-size': 12,
      fill: 'currentColor',
    });
    label.textContent = `${minute} min`;
    chart.appendChild(label);
  }
  for (let reply = 0; reply < perMinute * WINDOW_MINUTES; reply += 1) {
    const second = (reply * 60) / perMinute;
    const isAd = second - lastAd >= COOLDOWN_SECONDS;
    if (isAd) {
      lastAd = second;
      shown += 1;
    } else {
      skipped += 1;
    }
    chart.appendChild(
      svgShape('circle', {
        cx: chartX(second / 60),
        cy: isAd ? 26 : 48,
        r: isAd ? 7 : 3,
        fill: isAd ? 'var(--brand)' : 'var(--muted-fg)',
        'fill-opacity': isAd ? 1 : 0.5,
      }),
    );
  }
  document.getElementById('lab-rate-value').textContent = String(perMinute);
  document.getElementById('lab-shown').textContent = String(shown);
  document.getElementById('lab-skipped').textContent = String(skipped);
}

function setUpCooldownLab() {
  const rate = document.getElementById('lab-rate');
  const chart = document.getElementById('lab-chart');
  if (!rate || !chart) {
    return;
  }
  rate.addEventListener('input', () => drawCooldownChart(rate, chart));
  drawCooldownChart(rate, chart);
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

setUpThemeToggle();
collapseMenuOnSmallScreens();
buildCodeWindows();
setUpTabs();
buildTableOfContents();
animateCounters();
setUpCooldownLab();
setUpResultExplorer();
