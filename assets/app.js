const REPO_OWNER = 'ABNOP-sudo';
const REPO_NAME = 'MistralProjects';

const ALWAYS_HIDDEN = new Set(['assets', 'index.html', 'README.md']);

const FALLBACK_PROJECTS = ['bee-valley-modules', 'zombie-survival', 'iron-horizon'];

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const hashHue = (str) => {
  let h = 0;
  for (const ch of str) h = (h * 31 + ch.codePointAt(0)) % 360;
  return h;
};

const findEmoji = (text) => {
  const m = text.match(/\p{Extended_Pictographic}/u);
  return m ? m[0] : '🕹️';
};

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}

async function discoverDirectories() {
  const api = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/`;
  const entries = await fetchJson(api);
  return entries
    .filter((e) => e.type === 'dir' && !e.name.startsWith('.') && !ALWAYS_HIDDEN.has(e.name))
    .map((e) => e.name);
}

async function hasIndex(dir) {
  try {
    const res = await fetch(`${dir}/index.html`, { method: 'HEAD' });
    return res.ok;
  } catch {
    return false;
  }
}

async function readReadme(dir) {
  try {
    const res = await fetch(`${dir}/README.md`);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

function parseReadme(md, fallbackName) {
  let title = fallbackName;
  let description = '';
  if (md) {
    const heading = md.match(/^#\s+(.+)$/m);
    if (heading) title = heading[1].trim();
    const paragraphs = md
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter((p) => p && !p.startsWith('#') && !p.startsWith('|') && !p.startsWith('```'));
    if (paragraphs.length) {
      description = paragraphs[0].replace(/\s+/g, ' ').slice(0, 220);
    }
  }
  const icon = findEmoji(`${title} ${fallbackName}`);
  return { title, description, icon };
}

function renderCard(dir, info) {
  const hue = hashHue(dir);
  const badge = dir.endsWith('-modules') ? 'модульная версия' : 'игра';
  const card = document.createElement('a');
  card.className = 'card';
  card.href = `${dir}/`;
  card.innerHTML = `
    <div class="card-banner" style="background: linear-gradient(135deg, hsl(${hue} 45% 26%), hsl(${(hue + 60) % 360} 50% 16%))">
      ${info.icon}
    </div>
    <div class="card-body">
      <div class="card-title">${escapeHtml(info.title)}</div>
      <div class="card-desc">${escapeHtml(info.description) || '&nbsp;'}</div>
      <div class="card-play">Играть →</div>
    </div>
    <span class="card-tag">${badge}</span>`;
  return card;
}

async function load() {
  const container = document.getElementById('cards');
  let dirs;
  try {
    dirs = await discoverDirectories();
  } catch {
    dirs = FALLBACK_PROJECTS;
  }

  const isGame = await Promise.all(dirs.map(hasIndex));
  const games = dirs.filter((_, i) => isGame[i]);

  const nameSet = new Set(games);
  const deduped = games.filter((name) => !(nameSet.has(`${name}-modules`) && !name.endsWith('-modules')));

  if (!deduped.length) {
    container.innerHTML = '<div class="error">Проекты не найдены 🤷</div>';
    return;
  }

  container.innerHTML = '';
  for (const dir of deduped) {
    const md = await readReadme(dir);
    container.appendChild(renderCard(dir, parseReadme(md, dir)));
  }
}

load();
