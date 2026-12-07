import { FARM, WELL_WATER } from './config.js';

export class Colony {
  constructor() {
    this.residents = [];
  }

  workersFor(game, s, type) {
    return this.residents.filter((r) => r.job && r.job.type === type && r.job.id === s.id);
  }

  farmTick(game, f, hasFarmer) {
    const res = game.res;
    if (f.farmState === 'empty') {
      if (hasFarmer && res.seeds >= 1) {
        res.seeds--;
        f.farmState = 'growing';
        f.growth = 0;
        return 'planted';
      }
    } else if (f.farmState === 'growing') {
      if (res.water >= 1) {
        res.water--;
        f.growth++;
        if (f.growth >= FARM.growDays) f.farmState = 'ready';
        return 'watered';
      }
    } else if (f.farmState === 'ready') {
      if (hasFarmer) {
        res.food += FARM.harvestFood;
        if (Math.random() < FARM.seedReturnChance) res.seeds++;
        f.farmState = 'empty';
        f.growth = 0;
        return 'harvested';
      }
    }
    return null;
  }

  newDay(game) {
    const res = game.res;
    let planted = 0, watered = 0, harvested = 0, waterMade = 0;

    for (const f of game.structures.farms()) {
      const hasFarmer = this.workersFor(game, f, 'farm').length > 0;
      const r = this.farmTick(game, f, hasFarmer);
      if (r === 'planted') planted++;
      else if (r === 'watered') watered++;
      else if (r === 'harvested') harvested++;
    }

    for (const w of game.structures.wells()) {
      waterMade += WELL_WATER + Math.min(this.workersFor(game, w, 'well').length, 2);
    }
    res.water += waterMade;

    if (planted) game.ui.toast(`🌱 Посажено грядок: ${planted}`);
    if (harvested) game.ui.toast(`🌾 Собрано урожая: ${harvested} (+${harvested * FARM.harvestFood} еды)`);
    if (waterMade) game.ui.toast(`💧 Колодцы дали ${waterMade} воды`);

    for (const r of this.residents) {
      if (r.job) continue;
      const roll = Math.random();
      if (roll < 0.4) { res.scrap += 1; game.ui.toast(`${r.name} притащил(а) металлолом 🔧`); }
      else if (roll < 0.8) { res.wood += 2; game.ui.toast(`${r.name} принёс(ла) дерево 🪵`); }
    }

    const eaters = this.residents.length;
    if (eaters > 0) {
      if (res.food >= eaters) {
        res.food -= eaters;
        game.ui.toast(`Колония съела ${eaters} ед. еды 🍲`);
      } else {
        res.food = 0;
        const leaver = this.residents[Math.floor(Math.random() * this.residents.length)];
        this.kick(leaver, game);
        game.ui.toast(`${leaver.name} ушёл(ла) — не хватило еды! 💔`);
      }
    }
  }

  freeJobs(game) {
    const jobs = [null];
    for (const s of game.structures.workplaces()) {
      const type = s.type;
      const capacity = 2;
      const taken = this.workersFor(game, s, type).length;
      if (taken < capacity) jobs.push({ type, id: s.id });
    }
    return jobs;
  }

  assign(game, resident, job) {
    if (job) {
      const s = game.structures.list.find((o) => o.id === job.id);
      if (!s) return;
      const capacity = 2;
      if (this.workersFor(game, s, job.type).length >= capacity) return;
    }
    resident.job = job;
    if (job) {
      const s = game.structures.list.find((o) => o.id === job.id);
      const roles = { farm: 'фермер 🌾', well: 'у колодца 💧', tower: 'страж 🗼', bench: 'ремонтник 🛠️' };
      game.ui.toast(`${resident.name} → ${roles[s.type] || s.type}`);
    } else {
      game.ui.toast(`${resident.name} теперь без работы`);
    }
  }

  cycleJob(game, resident) {
    const jobs = this.freeJobs(game);
    if (resident.job && !jobs.some((j) => j && j.type === resident.job.type && j.id === resident.job.id)) {
      jobs.push(resident.job);
    }
    const cur = jobs.findIndex((j) =>
      j === resident.job || (j && resident.job && j.type === resident.job.type && j.id === resident.job.id));
    const next = jobs[(cur + 1) % jobs.length];
    this.assign(game, resident, next);
  }

  kick(survivor, game) {
    this.residents = this.residents.filter((r) => r !== survivor);
    if (survivor.bed) survivor.bed.occupantId = null;
    survivor.bed = null;
    survivor.job = null;
    survivor.state = 'waiting';
    survivor.homeX = survivor.x;
    survivor.homeY = survivor.y;
  }

  count() {
    return this.residents.length;
  }
}
