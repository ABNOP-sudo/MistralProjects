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
      toasts: document.getElementById('toasts'),
      hint: document.getElementById('hint'),
      screen: document.getElementById('screen'),
      vignette: document.getElementById('vignette'),
    };
    this.selectedStruct = null;
    this.renderBuildList();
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
    return { wood: '🪵', scrap: '🔧', food: '🍖', meds: '💊', ammo: '🔫' }[r] || r;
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

  showScreen(html, buttonText, onStart) {
    this.el.screen.classList.remove('hidden');
    this.el.screen.innerHTML = `
      <div class="screen-box">${html}</div>
      ${buttonText ? `<button id="screen-btn" class="screen-btn">${buttonText}</button>` : ''}`;
    if (buttonText) {
      document.getElementById('screen-btn').addEventListener('click', onStart);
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
