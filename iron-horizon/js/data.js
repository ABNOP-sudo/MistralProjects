// Original game data. Vehicle names identify historical subjects; all models and UI are procedural.
export const NATIONS = {
  USA: { id: 'USA', name: 'USA', short: 'USA', color: 0x69a7ff, css: '#69a7ff', enemy: 'Germany' },
  USSR: { id: 'USSR', name: 'USSR / Russia', short: 'USSR', color: 0xff7b62, css: '#ff7b62', enemy: 'Germany' },
  Germany: { id: 'Germany', name: 'Germany', short: 'GER', color: 0xf2c14e, css: '#f2c14e', enemy: 'USA' },
};

export const SHELL_TYPES = {
  AP: { id: 'AP', name: 'AP', penetration: 1.0, damage: 1.0, ricochet: 0.82, description: 'Solid shot; reliable against flat armor.' },
  APHE: { id: 'APHE', name: 'APHE', penetration: 0.92, damage: 1.15, ricochet: 0.72, description: 'Armour-piercing high explosive.' },
  HEAT: { id: 'HEAT', name: 'HEAT', penetration: 0.82, damage: 0.9, ricochet: 1.1, description: 'Chemical energy; angle has little effect.' },
  HE: { id: 'HE', name: 'HE', penetration: 0.12, damage: 1.35, ricochet: 1.4, description: 'High explosive for soft targets and modules.' },
  APFSDS: { id: 'APFSDS', name: 'APFSDS', penetration: 1.35, damage: 0.85, ricochet: 0.95, description: 'Fin-stabilized kinetic penetrator.' },
};

const tank = (id, name, nation, tier, style, values = {}) => ({
  id, name, nation, tier, style,
  kind: 'tank',
  speed: 11 + tier * 0.45,
  reverseSpeed: 4.5,
  health: 650 + tier * 85,
  armor: { front: 45 + tier * 13, side: 28 + tier * 8, rear: 20 + tier * 5, turret: 50 + tier * 14 },
  caliber: 75 + tier * 5,
  penetration: 65 + tier * 12,
  penetrationFar: 45 + tier * 10,
  reload: Math.max(2.2, 8.5 - tier * 0.48),
  turretTraverse: 24 + tier * 2,
  gunElevation: [-8, 18],
  shell: tier >= 7 ? 'APFSDS' : tier >= 4 ? 'APHE' : 'AP',
  cost: 350 + tier * 170,
  research: Math.max(1, Math.ceil(tier / 2)),
  features: [],
  description: `${name} — procedural combined-arms combat vehicle.`,
  ...values,
});

// Exactly 50 tanks: 17 USA, 17 USSR/Russia, 16 Germany.
export const TANKS = [
  tank('m4a1', 'M4A1 Sherman', 'USA', 1, 'sherman', { armor: { front: 51, side: 38, rear: 25, turret: 51 }, caliber: 75, penetration: 74, features: ['rounded cast hull'] }),
  tank('m4a3e8', 'M4A3E8 Sherman', 'USA', 2, 'sherman', { speed: 13, armor: { front: 76, side: 51, rear: 38, turret: 76 }, caliber: 76, penetration: 92, features: ['rounded cast hull', 'HVSS suspension'] }),
  tank('m10', 'M10 Wolverine', 'USA', 2, 'wolverine', { health: 720, armor: { front: 63, side: 38, rear: 25, turret: 38 }, caliber: 76, penetration: 92, features: ['open top turret', 'rounded cast hull'] }),
  tank('m18', 'M18 Hellcat', 'USA', 3, 'hellcat', { speed: 17, health: 610, armor: { front: 25, side: 13, rear: 13, turret: 25 }, caliber: 76, penetration: 102, features: ['open top turret', 'fast wheeled suspension'] }),
  tank('m26', 'M26 Pershing', 'USA', 4, 'pershing', { armor: { front: 102, side: 51, rear: 38, turret: 102 }, caliber: 90, penetration: 142, features: ['rounded cast turret', 'twin exhaust'] }),
  tank('m46', 'M46 Patton', 'USA', 5, 'patton', { armor: { front: 101, side: 51, rear: 38, turret: 101 }, caliber: 90, penetration: 165, features: ['rounded cast turret', 'bore evacuator'] }),
  tank('m47', 'M47 Patton', 'USA', 5, 'patton', { armor: { front: 101, side: 51, rear: 38, turret: 101 }, caliber: 90, penetration: 178, features: ['rounded cast turret', 'contoured hull'] }),
  tank('m48', 'M48 Patton', 'USA', 6, 'patton', { armor: { front: 120, side: 63, rear: 38, turret: 120 }, caliber: 90, penetration: 196, features: ['rounded cast turret', 'air intake domes'] }),
  tank('m60', 'M60 Patton', 'USA', 7, 'patton', { speed: 16, armor: { front: 120, side: 63, rear: 38, turret: 120 }, caliber: 105, penetration: 250, shell: 'APFSDS', features: ['rounded cast turret', 'stabilized gun'] }),
  tank('m1', 'M1 Abrams', 'USA', 8, 'abrams', { speed: 21, health: 1500, armor: { front: 350, side: 100, rear: 50, turret: 400 }, caliber: 105, penetration: 420, penetrationFar: 360, shell: 'APFSDS', reload: 5.5, features: ['flat faceted turret', 'gas turbine', 'bustle rack'] }),
  tank('m1a1', 'M1A1 Abrams', 'USA', 9, 'abrams', { speed: 21, health: 1600, armor: { front: 450, side: 120, rear: 60, turret: 500 }, caliber: 120, penetration: 560, penetrationFar: 480, shell: 'APFSDS', reload: 6.2, features: ['flat faceted turret', '120 mm smoothbore', 'bustle rack'] }),
  tank('m1a2', 'M1A2 Abrams', 'USA', 10, 'abrams', { speed: 21, health: 1700, armor: { front: 500, side: 140, rear: 70, turret: 550 }, caliber: 120, penetration: 650, penetrationFar: 550, shell: 'APFSDS', reload: 6.5, features: ['flat faceted turret', 'CITV optics', 'bustle rack'] }),
  tank('m2', 'M2 Bradley', 'USA', 6, 'bradley', { speed: 15, health: 900, armor: { front: 100, side: 35, rear: 25, turret: 40 }, caliber: 25, penetration: 35, reload: 1.1, turretTraverse: 40, features: ['low profile hull', 'TOW launcher', 'automatic cannon'] }),
  tank('m3', 'M3 Bradley', 'USA', 7, 'bradley', { speed: 15, health: 950, armor: { front: 100, side: 35, rear: 25, turret: 40 }, caliber: 25, penetration: 40, reload: 1.0, turretTraverse: 40, features: ['low profile hull', 'TOW launcher', 'automatic cannon'] }),
  tank('m1128', 'M1128 Stryker MGS', 'USA', 6, 'stryker', { speed: 18, health: 800, armor: { front: 80, side: 30, rear: 20, turret: 35 }, caliber: 105, penetration: 240, shell: 'APFSDS', features: ['wheeled hull', 'low profile turret', '8x8 wheels'] }),
  tank('m551', 'M551 Sheridan', 'USA', 4, 'sheridan', { speed: 14, health: 600, armor: { front: 35, side: 13, rear: 13, turret: 25 }, caliber: 152, penetration: 80, reload: 12, features: ['airborne aluminum hull', 'low profile turret', '152 mm launcher gun'] }),
  tank('m50', 'M50 Ontos', 'USA', 4, 'ontos', { speed: 12, health: 550, armor: { front: 13, side: 13, rear: 13, turret: 13 }, caliber: 106, penetration: 100, reload: 10, features: ['six rocket launch tubes', 'open crew compartment'] }),

  tank('t34_76', 'T-34-76', 'USSR', 1, 't34', { speed: 13, health: 600, armor: { front: 45, side: 45, rear: 40, turret: 52 }, caliber: 76, penetration: 70, features: ['sloped glacis', 'wide tracks', 'low profile'] }),
  tank('t34_85', 'T-34-85', 'USSR', 2, 't34', { speed: 13, health: 720, armor: { front: 52, side: 45, rear: 40, turret: 90 }, caliber: 85, penetration: 92, features: ['sloped glacis', 'wide tracks', 'three-man turret'] }),
  tank('kv1', 'KV-1', 'USSR', 2, 'kv', { speed: 9, health: 1000, armor: { front: 75, side: 90, rear: 70, turret: 75 }, caliber: 76, penetration: 82, features: ['boxy heavy hull', 'heavy cast turret'] }),
  tank('is2', 'IS-2', 'USSR', 4, 'is', { speed: 10, health: 1250, armor: { front: 120, side: 90, rear: 60, turret: 150 }, caliber: 122, penetration: 160, reload: 12, features: ['sloped heavy hull', '122 mm gun', 'muzzle brake'] }),
  tank('is3', 'IS-3', 'USSR', 5, 'is3', { speed: 11, health: 1200, armor: { front: 160, side: 90, rear: 60, turret: 160 }, caliber: 122, penetration: 190, features: ['pike nose', 'flattened cast turret'] }),
  tank('t54', 'T-54', 'USSR', 5, 't54', { speed: 13, health: 1000, armor: { front: 100, side: 80, rear: 45, turret: 180 }, caliber: 100, penetration: 185, features: ['low dome turret', 'sloped hull'] }),
  tank('t55', 'T-55', 'USSR', 6, 't55', { speed: 13, health: 1050, armor: { front: 100, side: 80, rear: 45, turret: 180 }, caliber: 100, penetration: 210, features: ['low dome turret', 'infra-red searchlight'] }),
  tank('t62', 'T-62', 'USSR', 6, 't62', { speed: 13, health: 1100, armor: { front: 100, side: 80, rear: 45, turret: 242 }, caliber: 115, penetration: 280, shell: 'APFSDS', features: ['low dome turret', 'smoothbore gun'] }),
  tank('t64a', 'T-64A', 'USSR', 7, 't64', { speed: 15, health: 1200, armor: { front: 200, side: 80, rear: 45, turret: 300 }, caliber: 125, penetration: 360, shell: 'APFSDS', features: ['low profile hull', 'automated loader', 'composite armor'] }),
  tank('t72a', 'T-72A', 'USSR', 7, 't72', { speed: 15, health: 1250, armor: { front: 200, side: 80, rear: 45, turret: 320 }, caliber: 125, penetration: 370, shell: 'APFSDS', features: ['low profile hull', 'automated loader', 'smoke launchers'] }),
  tank('t72b3', 'T-72B3', 'USSR', 9, 't72', { speed: 16, health: 1450, armor: { front: 350, side: 100, rear: 50, turret: 400 }, caliber: 125, penetration: 550, penetrationFar: 470, shell: 'APFSDS', features: ['ERA blocks', 'low profile hull', 'modern optics', 'smoke launchers'] }),
  tank('t80b', 'T-80B', 'USSR', 8, 't80', { speed: 18, health: 1300, armor: { front: 300, side: 100, rear: 50, turret: 350 }, caliber: 125, penetration: 440, shell: 'APFSDS', features: ['gas turbine', 'low profile hull', 'smoke launchers'] }),
  tank('t80u', 'T-80U', 'USSR', 9, 't80', { speed: 18, health: 1400, armor: { front: 400, side: 120, rear: 60, turret: 450 }, caliber: 125, penetration: 580, penetrationFar: 500, shell: 'APFSDS', features: ['ERA blocks', 'gas turbine', 'modern optics'] }),
  tank('t90a', 'T-90A', 'USSR', 10, 't90', { speed: 17, health: 1500, armor: { front: 450, side: 130, rear: 60, turret: 500 }, caliber: 125, penetration: 650, penetrationFar: 550, shell: 'APFSDS', features: ['ERA blocks', 'laser warning', 'modern optics'] }),
  tank('bmp1', 'BMP-1', 'USSR', 4, 'bmp', { speed: 16, health: 700, armor: { front: 33, side: 20, rear: 15, turret: 23 }, caliber: 73, penetration: 90, reload: 7, features: ['amphibious hull', 'low profile turret', 'ATGM launcher'] }),
  tank('bmp2', 'BMP-2', 'USSR', 5, 'bmp', { speed: 16, health: 750, armor: { front: 33, side: 20, rear: 15, turret: 23 }, caliber: 30, penetration: 45, reload: 1.2, turretTraverse: 35, features: ['amphibious hull', 'automatic cannon', 'ATGM launcher'] }),
  tank('pt76b', 'PT-76B', 'USSR', 3, 'pt76', { speed: 15, health: 600, armor: { front: 15, side: 13, rear: 13, turret: 15 }, caliber: 76, penetration: 100, features: ['amphibious hull', 'light aluminum hull', 'low profile turret'] }),

  tank('pz3j', 'Panzer III J', 'Germany', 2, 'pz3', { speed: 12, health: 750, armor: { front: 50, side: 30, rear: 20, turret: 50 }, caliber: 50, penetration: 75, reload: 3.5, features: ['boxy hull', 'interleaved road wheels', 'short barrel'] }),
  tank('pz4f2', 'Panzer IV F2', 'Germany', 2, 'pz4', { speed: 11, health: 800, armor: { front: 50, side: 30, rear: 20, turret: 50 }, caliber: 75, penetration: 90, features: ['boxy hull', 'interleaved road wheels', 'short barrel'] }),
  tank('pz4h', 'Panzer IV H', 'Germany', 4, 'pz4', { speed: 11, health: 950, armor: { front: 80, side: 30, rear: 20, turret: 80 }, caliber: 75, penetration: 140, features: ['boxy hull', 'interleaved road wheels', 'long barrel', 'schürzen'] }),
  tank('pantherd', 'Panther D', 'Germany', 4, 'panther', { speed: 13, health: 1000, armor: { front: 100, side: 50, rear: 40, turret: 110 }, caliber: 75, penetration: 160, features: ['sloped armor', 'interleaved road wheels', 'long barrel'] }),
  tank('pantherg', 'Panther G', 'Germany', 5, 'panther', { speed: 13, health: 1100, armor: { front: 120, side: 50, rear: 40, turret: 120 }, caliber: 75, penetration: 180, features: ['sloped armor', 'interleaved road wheels', 'long barrel'] }),
  tank('tiger1', 'Tiger I H1', 'Germany', 5, 'tiger', { speed: 9, health: 1400, armor: { front: 100, side: 80, rear: 80, turret: 120 }, caliber: 88, penetration: 180, reload: 9, features: ['boxy heavy hull', 'interleaved road wheels', 'wide tracks'] }),
  tank('tiger2', 'Tiger II H', 'Germany', 7, 'tiger2', { speed: 10, health: 1600, armor: { front: 150, side: 80, rear: 80, turret: 180 }, caliber: 88, penetration: 210, reload: 10, features: ['boxy heavy hull', 'interleaved road wheels', 'long barrel', 'muzzle brake'] }),
  tank('jagdpanzer4', 'Jagdpanzer IV', 'Germany', 4, 'jgd_pz4', { speed: 11, health: 850, armor: { front: 80, side: 30, rear: 20, turret: 30 }, caliber: 75, penetration: 145, features: ['casemate', 'interleaved road wheels', 'low profile'] }),
  tank('jagd_panther', 'Jagdpanther', 'Germany', 6, 'jagd_panther', { speed: 12, health: 1200, armor: { front: 100, side: 50, rear: 40, turret: 50 }, caliber: 88, penetration: 210, features: ['casemate', 'sloped armor', 'interleaved road wheels'] }),
  tank('stug3', 'StuG III G', 'Germany', 3, 'stug', { speed: 11, health: 850, armor: { front: 80, side: 30, rear: 20, turret: 30 }, caliber: 75, penetration: 140, features: ['casemate', 'boxy hull', 'interleaved road wheels'] }),
  tank('marder3', 'Marder III', 'Germany', 2, 'marder', { speed: 12, health: 650, armor: { front: 15, side: 15, rear: 15, turret: 15 }, caliber: 75, penetration: 120, features: ['open casemate', 'light hull', 'interleaved road wheels'] }),
  tank('leopard1', 'Leopard 1', 'Germany', 6, 'leopard1', { speed: 18, health: 1100, armor: { front: 70, side: 35, rear: 20, turret: 40 }, caliber: 105, penetration: 300, shell: 'APFSDS', features: ['wedge turret', 'light alloy hull', 'stabilized gun'] }),
  tank('leopard1a5', 'Leopard 1A5', 'Germany', 7, 'leopard1', { speed: 18, health: 1150, armor: { front: 70, side: 35, rear: 20, turret: 40 }, caliber: 105, penetration: 360, shell: 'APFSDS', features: ['wedge turret', 'add-on turret armor', 'stabilized gun'] }),
  tank('leopard2a4', 'Leopard 2A4', 'Germany', 8, 'leopard2', { speed: 20, health: 1500, armor: { front: 350, side: 100, rear: 50, turret: 350 }, caliber: 120, penetration: 560, penetrationFar: 480, shell: 'APFSDS', features: ['wedge turret', 'flat faceted hull', 'bustle rack'] }),
  tank('leopard2a6', 'Leopard 2A6', 'Germany', 10, 'leopard2', { speed: 20, health: 1600, armor: { front: 500, side: 130, rear: 60, turret: 500 }, caliber: 120, penetration: 700, penetrationFar: 600, shell: 'APFSDS', features: ['wedge turret', 'long 120 mm gun', 'bustle rack'] }),
  tank('maus', 'Maus', 'Germany', 10, 'maus', { speed: 5, health: 2400, armor: { front: 200, side: 180, rear: 140, turret: 240 }, caliber: 128, penetration: 240, reload: 18, features: ['super heavy box hull', 'large turret', 'interleaved road wheels'] }),
];

const aircraft = (id, name, nation, tier, era, role, values = {}) => ({
  id, name, nation, tier, era, role, kind: 'aircraft',
  speed: 150 + tier * 18,
  health: 500 + tier * 90,
  thrust: 0.75 + tier * 0.035,
  turn: 1.1 + tier * 0.05,
  radarRange: era === 'piston' ? 0 : 5000 + tier * 450,
  irMissiles: era === 'piston' ? 0 : Math.max(0, 2 + Math.floor(tier / 3)),
  radarMissiles: era === 'piston' ? 0 : Math.max(0, Math.floor((tier - 5) / 2)),
  guns: era === 'piston' ? 6 : 2,
  bombs: role === 'bomber' || role === 'strike' ? 8 : role === 'attacker' ? 4 : 0,
  rockets: role === 'attacker' || role === 'strike' ? 12 : 0,
  cost: 400 + tier * 180,
  research: Math.max(1, Math.ceil(tier / 2)),
  ...values,
});

export const AIRCRAFT = [
  aircraft('p51', 'P-51 Mustang', 'USA', 2, 'piston', 'fighter', { speed: 190, turn: 1.35 }),
  aircraft('a1', 'A-1 Skyraider', 'USA', 3, 'piston', 'attacker', { speed: 150, bombs: 4, rockets: 12 }),
  aircraft('b17', 'B-17 Flying Fortress', 'USA', 3, 'piston', 'bomber', { speed: 130, health: 1100, bombs: 12 }),
  aircraft('f86', 'F-86 Sabre', 'USA', 5, 'jet', 'fighter', { speed: 230, radarRange: 3500, irMissiles: 2 }),
  aircraft('f4', 'F-4 Phantom II', 'USA', 7, 'jet', 'fighter', { speed: 290, radarRange: 6500, irMissiles: 4, radarMissiles: 2 }),
  aircraft('f15', 'F-15 Eagle', 'USA', 10, 'modern', 'fighter', { speed: 360, radarRange: 10000, irMissiles: 6, radarMissiles: 4 }),
  aircraft('yak3', 'Yak-3', 'USSR', 2, 'piston', 'fighter', { speed: 175, turn: 1.4 }),
  aircraft('il2', 'Il-2 Sturmovik', 'USSR', 3, 'piston', 'attacker', { speed: 145, health: 900, bombs: 4, rockets: 8 }),
  aircraft('pe2', 'Pe-2', 'USSR', 3, 'piston', 'bomber', { speed: 140, bombs: 8 }),
  aircraft('mig15', 'MiG-15', 'USSR', 5, 'jet', 'fighter', { speed: 235, radarRange: 3500, irMissiles: 2 }),
  aircraft('mig21', 'MiG-21', 'USSR', 7, 'jet', 'interceptor', { speed: 320, radarRange: 7000, irMissiles: 4, radarMissiles: 2 }),
  aircraft('su27', 'Su-27', 'USSR', 10, 'modern', 'fighter', { speed: 370, radarRange: 11000, irMissiles: 6, radarMissiles: 4 }),
  aircraft('bf109', 'Bf 109', 'Germany', 2, 'piston', 'fighter', { speed: 180, turn: 1.3 }),
  aircraft('ju87', 'Ju 87', 'Germany', 3, 'piston', 'attacker', { speed: 135, bombs: 2, rockets: 6 }),
  aircraft('he177', 'He 177', 'Germany', 4, 'piston', 'bomber', { speed: 145, health: 1000, bombs: 10 }),
  aircraft('me262', 'Me 262', 'Germany', 5, 'jet', 'fighter', { speed: 250, radarRange: 3000, irMissiles: 2 }),
  aircraft('tornado', 'Tornado IDS', 'Germany', 8, 'modern', 'strike', { speed: 330, radarRange: 8000, irMissiles: 4, radarMissiles: 2, bombs: 6, rockets: 8 }),
  aircraft('eurofighter', 'Eurofighter', 'Germany', 10, 'modern', 'fighter', { speed: 380, radarRange: 10500, irMissiles: 6, radarMissiles: 4 }),
];

export const DEFAULT_UNLOCKED = [
  'm4a3e8', 't34_85', 'pantherg', 'm26', 'is2', 'pz4h',
  'p51', 'yak3', 'bf109', 'f86', 'mig15', 'me262',
];

export const CONTROL_DEFAULTS = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD',
  up: 'KeyQ', down: 'KeyE', throttleUp: 'ShiftLeft', throttleDown: 'ControlLeft',
  fire: 'Space', secondary: 'KeyF', irMissile: 'KeyR', radarMissile: 'KeyT',
  lock: 'KeyL', flares: 'KeyC', chaff: 'KeyX', gear: 'KeyG', airbrake: 'KeyB',
  flaps: 'KeyV', radarMode: 'Tab', help: 'KeyH', pause: 'KeyP', repair: 'KeyE',
  shell1: 'Digit1', shell2: 'Digit2', shell3: 'Digit3', shell4: 'Digit4', shell5: 'Digit5',
};

export const TEAM = { BLUE: 'blue', RED: 'red' };

export function getTank(id) { return TANKS.find((item) => item.id === id); }
export function getAircraft(id) { return AIRCRAFT.find((item) => item.id === id); }
export function getVehicle(id) { return getTank(id) || getAircraft(id); }
export function nationName(id) { return NATIONS[id]?.name || id; }
export function shellsForTank(item) {
  const result = ['AP', 'APHE', 'HE'];
  if (item.tier >= 4 || item.caliber >= 90) result.push('HEAT');
  if (item.tier >= 6 && item.caliber >= 100) result.push('APFSDS');
  return result;
}
export function techNodes(nation) {
  return [
    ...TANKS.filter((item) => item.nation === nation).map((item) => ({ ...item, type: 'tank' })),
    ...AIRCRAFT.filter((item) => item.nation === nation).map((item) => ({ ...item, type: 'aircraft' })),
  ];
}
