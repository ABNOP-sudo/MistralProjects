export class Colony {
  constructor() {
    this.residents = [];
  }

  newDay(game) {
    const farms = game.structures.farms().length;
    if (farms > 0) {
      const produced = farms * 2;
      game.res.food += produced;
      game.ui.toast(`Грядки дали +${produced} еды 🌱`);
    }

    for (const r of this.residents) {
      const roll = Math.random();
      if (roll < 0.4) { game.res.scrap += 1; game.ui.toast(`${r.name} притащил(а) металлолом 🔧`); }
      else if (roll < 0.8) { game.res.wood += 2; game.ui.toast(`${r.name} принёс(ла) дерево 🪵`); }
    }

    const eaters = this.residents.length;
    if (eaters > 0) {
      if (game.res.food >= eaters) {
        game.res.food -= eaters;
        game.ui.toast(`Колония съела ${eaters} ед. еды 🍲`);
      } else {
        game.res.food = 0;
        const leaver = this.residents[Math.floor(Math.random() * this.residents.length)];
        this.kick(leaver, game);
        game.ui.toast(`${leaver.name} ушёл(ла) — не хватило еды! 💔`);
      }
    }
  }

  kick(survivor, game) {
    this.residents = this.residents.filter((r) => r !== survivor);
    if (survivor.bed) survivor.bed.occupantId = null;
    survivor.bed = null;
    survivor.state = 'waiting';
    survivor.homeX = survivor.x;
    survivor.homeY = survivor.y;
  }

  count() {
    return this.residents.length;
  }
}
