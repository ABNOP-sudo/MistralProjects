import { STRUCTS } from './structures.js';

export class UI {
  constructor(game) {
    this.game = game;
    this.el = {
      day: document.getElementById('hud-day'),
      phase: document.getElementById('hud-phase'),
      hpFill: document.getElementById('hp-fill'),
      hpText: document.getElementById('hp-text'),
      res: document.getElementById('hud-res'),
      people: document.getElementById('hud-people'),
      buildMenu: document.getElementById('build-menu'),
      buildList: document.getElementById('build-list'),
      buildClose: document.getElementById('build-close'),
      colonyPanel: document.getElementById('colony-panel'),
      colonyBody: document.getElementById('colony-body'),
      colonyClose: document.getElementById('colony-close'),
      savePanel: document.getElementById('save-panel'),
      saveText: document.getElementById('save-text'),
      saveCopy: document.getElementById('save-copy'),
      saveImport: document.getElementById('save-import'),
      saveBrowser: document.getElementById('save-browser'),
      saveClose: document.getElementById('save-close'),
      lootPanel: document.getElementById('loot-panel'),
      lootTitle: document.getElementById('loot-title'),
      lootBody: document.getElementById('loot-body'),
      lootClose: document.getElementById('loot-close'),
      toasts: document.getElementById('toasts'),
      hint: document.getElementById('hint'),
      screen: document.getElementById('screen'),
      vignette: document.getElementById('vignette'),
    };
    this.selectedStruct = null;
    this.renderBuildList();
    this.el.buildClose.addEventListener('click', () => this.closeBuild());
    this.el.colonyClose.addEventListener('click', () => this.toggleColony());
    this.el.saveClose.addEventListener('click', () => this.toggleSave());
    this.el.lootClose.addEventListener('click', () => this.closeLoot());
    this.el.lootBody.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (btn && this.onLootAction) this.onLootAction(btn.dataset);
    });
    this.el.saveCopy.addEventListener('click', () => this.copySave());
    this.el.saveImport.addEventListener('click', () => {
      const text = this.el.saveText.value;
      if (!text.trim()) {
        this.toast('Вставь код сохранения в поле');
        return;
      }
      try {
        this.game.importCode(text);
        this.toggleSave();
      } catch (e) {
        this.toast('❌ ' + e.message);
      }
    });
    this.el.saveBrowser.addEventListener('click', () => {
      this.game.loadFromBrowser();
      this.toggleSave();
    });
  }

  showLoot(title, html) {
    this.el.lootPanel.classList.remove('hidden');
    this.el.lootTitle.textContent = title;
    this.el.lootBody.innerHTML = html;
  }

  closeLoot() {
    this.el.lootPanel.classList.add('hidden');
    this.el.lootBody.innerHTML = '';
    if (this.onLootClosed) this.onLootClosed();
  }

  toggleSave() {
    const opening = this.el.savePanel.classList.contains('hidden');
    this.el.savePanel.classList.toggle('hidden');
    if (opening) {
      this.el.saveText.value = '';
      this.el.saveText.placeholder =
        'Код сохранения появится здесь после «Копировать».\n' +
        'Чтобы перенести игру на другое устройство — скопируй код и вставь его там же в это поле.';
    }
  }

  copySave() {
    const code = this.game.saveCode();
    this.el.saveText.value = code;
    const ok = () => this.toast('📋 Код сохранения в поле — скопируй его');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(ok, () => {
        this.el.saveText.select();
        ok();
      });
    } else {
      this.el.saveText.select();
      ok();
    }
  }

  renderBuildList() {
    const { STRUCTS, BUILD_ORDER } = this.game.buildStatic;
    this.el.buildList.innerHTML = '';
    for (const key of BUILD_ORDER) {
      const def = STRUCTS[key];
      const btn = document.createElement('button');
      btn.className = 'build-btn';
      const cost = Object.entries(def.cost)
        .map(([r, n]) => `${n} ${this.resName(r)}`)
        .join(', ');
      btn.innerHTML = `${def.icon} ${def.name}<br><small>${cost}</small>`;
      btn.title = def.desc;
      btn.addEventListener('click', () => this.selectStruct(key));
      this.el.buildList.appendChild(btn);
    }
  }

  resName(r) {
    return { wood: '🪵', scrap: '🔧', food: '🍖', meds: '💊', ammo: '🔫', seeds: '🌱', water: '💧' }[r] || r;
  }

  selectStruct(key) {
    this.selectedStruct = key;
    for (const btn of this.el.buildList.children) btn.classList.remove('selected');
    if (key) this.el.buildList.children[this.game.buildStatic.BUILD_ORDER.indexOf(key)].classList.add('selected');
  }

  toggleBuild() {
    this.el.buildMenu.classList.toggle('hidden');
    if (this.el.buildMenu.classList.contains('hidden')) {
      this.selectedStruct = null;
      this.selectStruct(null);
    } else if (!this.selectedStruct) {
      this.selectStruct(this.game.buildStatic.BUILD_ORDER[0]);
    }
  }

  closeBuild() {
    this.el.buildMenu.classList.add('hidden');
    this.selectedStruct = null;
    this.selectStruct(null);
  }

  toggleColony() {
    this.el.colonyPanel.classList.toggle('hidden');
    if (!this.el.colonyPanel.classList.contains('hidden')) this.renderColony();
  }

  renderColony() {
    const g = this.game;
    const rows = [];
    for (const s of g.structures.workplaces()) {
      const workers = g.colony.workersFor(g, s, s.type);
      const info = s.type === 'farm' ? g.structures.farmInfo(s) : `${workers.length}/2 работников`;
      rows.push(`<div class="colony-ws"><span>${STRUCTS[s.type].icon} ${STRUCTS[s.type].name} #${s.id}</span><small>${info}</small></div>`);
    }
    if (!rows.length) rows.push('<div class="colony-ws dim">Построек с работами нет — построй ферму 🌾 или колодец 💧</div>');

    const people = g.colony.residents.map((r) => {
      let job = '🍂 без работы';
      if (r.job) {
        const s = g.structures.list.find((o) => o.id === r.job.id);
        job = s ? `${STRUCTS[s.type].icon} ${STRUCTS[s.type].name} #${s.id}` : '🍂 без работы';
      }
      return `<div class="colony-person"><span>${r.name}</span><small>${job}</small><button data-id="${r.id}">Сменить</button></div>`;
    }).join('');

    this.el.colonyBody.innerHTML = `
      <div class="colony-res">
        🍖 ${g.res.food} · 💧 ${g.res.water} · 🌱 ${g.res.seeds} · 🪵 ${g.res.wood} · 🔧 ${g.res.scrap}
      </div>
      <h4>Работы</h4>${rows.join('')}
      <h4>Жители (${g.colony.count()})</h4>
      ${people || '<div class="dim">Пока никого нет</div>'}`;

    for (const btn of this.el.colonyBody.querySelectorAll('button[data-id]')) {
      btn.addEventListener('click', () => {
        const r = g.colony.residents.find((v) => v.id === Number(btn.dataset.id));
        if (r) {
          g.colony.cycleJob(g, r);
          this.renderColony();
        }
      });
    }
  }

  get buildOpen() {
    return !this.el.buildMenu.classList.contains('hidden');
  }

  update() {
    const g = this.game;
    this.el.day.textContent = `День ${g.day}`;
    this.el.phase.textContent = g.night ? '🌙 Ночь' : '☀️ День';
    this.el.phase.className = g.night ? 'night' : 'day';
    const hpPct = Math.max(0, (g.player.hp / g.player.maxHp) * 100);
    this.el.hpFill.style.width = `${hpPct}%`;
    this.el.hpFill.className = hpPct < 30 ? 'low' : '';
    this.el.hpText.textContent = `${Math.max(0, Math.ceil(g.player.hp))}/${g.player.maxHp}`;
    this.el.res.innerHTML =
      `<span>${this.resName('wood')} ${g.res.wood}</span>` +
      `<span>${this.resName('scrap')} ${g.res.scrap}</span>` +
      `<span>${this.resName('food')} ${g.res.food}</span>` +
      `<span>${this.resName('water')} ${g.res.water}</span>` +
      `<span>${this.resName('seeds')} ${g.res.seeds}</span>` +
      `<span>${this.resName('meds')} ${g.res.meds}</span>` +
      `<span>${this.resName('ammo')} ${g.res.ammo}</span>`;
    this.el.people.textContent = `👥 ${g.colony.count()} · 🛏️ ${g.structures.beds().length}`;
  }

  setHint(text) {
    this.el.hint.textContent = text || '';
  }

  flashHp() {
    this.el.vignette.classList.remove('flash');
    void this.el.vignette.offsetWidth;
    this.el.vignette.classList.add('flash');
  }

  toast(msg) {
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = msg;
    this.el.toasts.appendChild(div);
    setTimeout(() => div.classList.add('show'), 10);
    setTimeout(() => {
      div.classList.remove('show');
      setTimeout(() => div.remove(), 400);
    }, 3500);
  }

  showScreen(html, buttonText, onStart, extraButton) {
    this.el.screen.classList.remove('hidden');
    this.el.screen.innerHTML = `
      <div class="screen-box">${html}</div>
      ${extraButton ? `<button id="screen-btn2" class="screen-btn secondary">${extraButton.label}</button>` : ''}
      ${buttonText ? `<button id="screen-btn" class="screen-btn">${buttonText}</button>` : ''}`;
    if (buttonText) {
      document.getElementById('screen-btn').addEventListener('click', onStart);
    }
    if (extraButton) {
      document.getElementById('screen-btn2').addEventListener('click', extraButton.onClick);
    }
  }

  hideScreen() {
    this.el.screen.classList.add('hidden');
  }

  gameOver(day) {
    this.showScreen(
      `<h1>☠️ Вы погибли</h1>
       <p>Вы продержались <b>${day}</b> ${day === 1 ? 'день' : 'дней'}.</p>
       <p class="dim">Зомби апокалипсис не прощает ошибок...</p>`,
      'Начать заново',
      () => this.game.restart(),
    );
  }
}
