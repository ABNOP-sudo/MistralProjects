'use strict';

/* ============================================================
   BEE VALLEY — браузерная игра в жанре "пчеловодный симулятор"
   Вся логика, графика и данные — оригинальные.
   ============================================================ */

// ---------------- Редкости ----------------
const RARITIES = {
  common:    { name: 'Обычная',     hue: '#dfe6ee' },
  rare:      { name: 'Редкая',      hue: '#6fc3ff' },
  epic:      { name: 'Эпическая',   hue: '#b678ff' },
  legendary: { name: 'Легендарная', hue: '#ffcf4d' },
  mythic:    { name: 'Мифическая',  hue: '#ff77c8' },
};

// ---------------- Пчёлы ----------------
// color: 'white' | 'red' | 'blue' — какая пыльца даёт бонус
// gather: пыльцы за тик сбора, speed: px/s, ability: токен и кулдаун (сек)
const BEES = {
  basic:    { name: 'Простая пчела',    rarity: 'common',    color: 'white', gather: 2,  speed: 95,  energy: 100, ability: { token: 'bomb',       cd: 14, label: 'Жужжащая бомба' } },
  bumble:   { name: 'Шмель',            rarity: 'rare',      color: 'white', gather: 3,  speed: 82,  energy: 110, ability: { token: 'pollen',     cd: 12, label: 'Пыльцевая метка' } },
  cool:     { name: 'Крутая пчела',     rarity: 'rare',      color: 'blue',  gather: 3,  speed: 95,  energy: 110, ability: { token: 'link',       cd: 16, label: 'Связь токенов' } },
  hasty:    { name: 'Торопливая пчела', rarity: 'rare',      color: 'white', gather: 3,  speed: 118, energy: 110, ability: { token: 'haste',      cd: 12, label: 'Ускорение' } },
  bomber:   { name: 'Пчела-бомбардир',  rarity: 'rare',      color: 'red',   gather: 3,  speed: 95,  energy: 110, ability: { token: 'bomb',       cd: 13, label: 'Бомбочка' } },
  rascal:   { name: 'Хулиганка',        rarity: 'rare',      color: 'red',   gather: 3,  speed: 95,  energy: 110, ability: { token: 'red_boost',  cd: 13, label: 'Красный импульс' } },
  rad:      { name: 'Клёвая пчела',     rarity: 'rare',      color: 'red',   gather: 3,  speed: 95,  energy: 110, ability: { token: 'red_boost',  cd: 12, label: 'Красный барьер' } },

  bubble:   { name: 'Пузырчатая пчела', rarity: 'epic',      color: 'blue',  gather: 5,  speed: 95,  energy: 130, ability: { token: 'blue_bomb',  cd: 13, label: 'Пузырьковый удар' }, passive: { kind: 'bubble', chance: 0.08 } },
  bucko:    { name: 'Бако',             rarity: 'epic',      color: 'blue',  gather: 5,  speed: 95,  energy: 130, ability: { token: 'blue_boost', cd: 12, label: 'Синий импульс' } },
  commander:{ name: 'Командир',         rarity: 'rare',      color: 'white', gather: 3,  speed: 95,  energy: 110, ability: { token: 'focus',      cd: 14, label: 'Фокусировка' } },
  demo:     { name: 'Демо-пчела',       rarity: 'epic',      color: 'red',   gather: 5,  speed: 95,  energy: 130, ability: { token: 'big_bomb',  cd: 15, label: 'Большая бомба' } },
  exhausted:{ name: 'Уставшая пчела',   rarity: 'rare',      color: 'blue',  gather: 4,  speed: 78,  energy: 130, ability: { token: 'pollen',     cd: 10, label: 'Сонная пыльца' } },
  fire:     { name: 'Огненная пчела',   rarity: 'epic',      color: 'red',   gather: 5,  speed: 100, energy: 130, ability: { token: 'red_boost',  cd: 11, label: 'Пламя' } },
  frosty:   { name: 'Морозная пчела',   rarity: 'epic',      color: 'blue',  gather: 5,  speed: 100, energy: 130, ability: { token: 'blue_boost', cd: 11, label: 'Мороз' } },
  honey:    { name: 'Медовая пчела',    rarity: 'epic',      color: 'white', gather: 5,  speed: 95,  energy: 130, ability: { token: 'honey',      cd: 14, label: 'Капля мёда' }, ability2: { token: 'honey_mark', cd: 20, label: 'Медовая метка' } },
  rage:     { name: 'Пчела ярости',     rarity: 'epic',      color: 'red',   gather: 5,  speed: 100, energy: 130, ability: { token: 'rage',       cd: 15, label: 'Ярость' } },
  riley:    { name: 'Райли',            rarity: 'epic',      color: 'red',   gather: 5,  speed: 95,  energy: 130, ability: { token: 'red_boost',  cd: 12, label: 'Сила красных' } },
  shocked:  { name: 'Шоковая пчела',    rarity: 'epic',      color: 'blue',  gather: 5,  speed: 100, energy: 130, ability: { token: 'blue_bomb',  cd: 12, label: 'Разряд' } },
  stubborn: { name: 'Упрямая пчела',    rarity: 'rare',      color: 'white', gather: 4,  speed: 80,  energy: 120, ability: { token: 'pollen_mark', cd: 20, label: 'Пыльцевая метка' } },

  carpenter:{ name: 'Пчела-плотник',    rarity: 'legendary', color: 'white', gather: 6,  speed: 100, energy: 140, ability: { token: 'pollen_mark', cd: 20, label: 'Метка+' }, ability2: { token: 'honey_mark', cd: 24, label: 'Медовая метка+' } },
  shy:      { name: 'Застенчивая пчела',rarity: 'legendary', color: 'blue',  gather: 6,  speed: 100, energy: 140, ability: { token: 'blue_boost', cd: 10, label: 'Синий рывок' } },
  ninja:    { name: 'Пчела-ниндзя',     rarity: 'legendary', color: 'white', gather: 6,  speed: 135, energy: 140, ability: { token: 'haste',      cd: 9,  label: 'Тень' } },
  lion:     { name: 'Львиная пчела',    rarity: 'legendary', color: 'red',   gather: 6,  speed: 105, energy: 140, ability: { token: 'red_bomb',   cd: 13, label: 'Рёв' } },
  music:    { name: 'Музыкальная пчела',rarity: 'legendary', color: 'white', gather: 6,  speed: 105, energy: 140, ability: { token: 'melody',     cd: 18, label: 'Мелодия' } },
  demon:    { name: 'Пчела-демон',      rarity: 'legendary', color: 'red',   gather: 6,  speed: 105, energy: 140, ability: { token: 'red_bomb',   cd: 12, label: 'Адское пламя' } },
  crimson:  { name: 'Багровая пчела',    rarity: 'epic',      color: 'red',   gather: 5,  speed: 110, energy: 130, ability: { token: 'red_boost',  cd: 11, label: 'Багровый импульс' } },
  cobalt:   { name: 'Кобальтовая пчела', rarity: 'epic',      color: 'blue',  gather: 5,  speed: 110, energy: 130, ability: { token: 'blue_boost', cd: 11, label: 'Кобальтовый импульс' } },

  baby:     { name: 'Пчела-малышка',    rarity: 'legendary', color: 'white', gather: 6,  speed: 110, energy: 140, ability: { token: 'love',       cd: 16, label: 'Любовь' } },
  buoyant:  { name: 'Пловчиха',         rarity: 'mythic',    color: 'blue',  gather: 8,  speed: 110, energy: 165, ability: { token: 'inflate_balloons', cd: 18, label: 'Шарики' } },
  diamond:  { name: 'Бриллиантовая пчела', rarity: 'legendary', color: 'blue', gather: 6, speed: 110, energy: 140, ability: { token: 'pollen_big', cd: 13, label: 'Грани' } },
  fuzzy:    { name: 'Пушистая пчела',   rarity: 'mythic',    color: 'white', gather: 8,  speed: 100, energy: 165, ability: { token: 'fuzz_bombs', cd: 20, label: 'Пуховые бомбочки' }, ability2: { token: 'pollen_haze', cd: 40, giftedOnly: true, label: 'Пыльцевая дымка' }, passive: { kind: 'fuzzy_coat', chance: 0.10 } },
  precise:  { name: 'Точная пчела',     rarity: 'mythic',    color: 'red',   gather: 8,  speed: 115, energy: 165, ability: { token: 'target_practice', cd: 14, label: 'Мишани' } },
  spicy:    { name: 'Пряная пчела',     rarity: 'mythic',    color: 'red',   gather: 8,  speed: 115, energy: 165, ability: { token: 'red_boost',  cd: 10, label: 'Специи' } },
  tadpole:  { name: 'Пчела-головастик', rarity: 'mythic',    color: 'blue',  gather: 8,  speed: 110, energy: 165, ability: { token: 'summon_frog',    cd: 20, label: 'Призыв лягушки' }, passive: { kind: 'bubble', chance: 0.15 } },
  vector:   { name: 'Пчела-вектор',     rarity: 'mythic',    color: 'white', gather: 8,  speed: 120, energy: 165, ability: { token: 'pollen_mark', cd: 18, label: 'Метка+' }, ability2: { token: 'triangulate', cd: 20, label: 'Триангуляция' }, ability3: { token: 'mark_surge', cd: 24, giftedOnly: true, label: 'Волна меток' } },
  vicious:  { name: 'Свирепая пчела',   rarity: 'mythic',    color: 'blue',  gather: 8,  speed: 120, energy: 165, ability: { token: 'pollen_big', cd: 12, label: 'Шипы' } },

  digital:  { name: 'Цифровая пчела',   rarity: 'mythic',    color: 'white', gather: 9,  speed: 120, energy: 170, ability: { token: 'big_bomb',   cd: 10, label: 'Кибербомба' } },
  photon:   { name: 'Фотонная пчела',   rarity: 'mythic',    color: 'white', gather: 9,  speed: 135, energy: 170, ability: { token: 'haste',      cd: 8,  label: 'Свет' } },
  windy:    { name: 'Ветряная пчела',   rarity: 'mythic',    color: 'white', gather: 9,  speed: 125, energy: 170, ability: { token: 'big_bomb',   cd: 11, label: 'Вихрь' } },
  gummy:    { name: 'Жвачная пчела',    rarity: 'mythic',    color: 'red',   gather: 9,  speed: 120, energy: 170, ability: { token: 'red_boost',  cd: 9,  label: 'Жвачка' } },
  festive:  { name: 'Праздничная пчела',rarity: 'mythic',    color: 'red',   gather: 9,  speed: 120, energy: 170, ability: { token: 'gift',       cd: 12, label: 'Подарки' } },
  puppy:    { name: 'Пчела-щенок',      rarity: 'mythic',    color: 'white', gather: 9,  speed: 120, energy: 170, ability: { token: 'love',       cd: 11, label: 'Косточка' } },
};

// ---------------- Токены ----------------
const TOKENS = {
  haste:       { name: 'Ускорение',      color: '#ffe066', icon: '»' },
  focus:       { name: 'Фокус',          color: '#9ff0c4', icon: '✦' },
  pollen:      { name: 'Пыльца',         color: '#fff6c9', icon: '❀' },
  pollen_big:  { name: 'Много пыльцы',   color: '#ffe9a8', icon: '❁' },
  honey:       { name: 'Мёд',            color: '#ffb84d', icon: 'Q' },
  gift:        { name: 'Подарок',        color: '#ff9ecb', icon: '★' },
  red_boost:   { name: 'Красный импульс',color: '#ff8a8a', icon: 'R' },
  blue_boost:  { name: 'Синий импульс',  color: '#8ac6ff', icon: 'B' },
  white_boost: { name: 'Белый импульс',  color: '#f4f4f4', icon: 'W' },
  bomb:        { name: 'Бомба',          color: '#ff9d5c', icon: '✹' },
  big_bomb:    { name: 'Большая бомба',  color: '#ff6f3c', icon: '✸' },
  red_bomb:    { name: 'Красная бомба',  color: '#ff5c5c', icon: '✸' },
  blue_bomb:   { name: 'Синяя бомба',    color: '#5ca8ff', icon: '✸' },
  link:        { name: 'Связь токенов',  color: '#c7a4ff', icon: '∞' },
  melody:      { name: 'Мелодия',        color: '#ffd1f0', icon: '♪' },
  love:        { name: 'Любовь',         color: '#ff9ecb', icon: '♥' },
  rage:        { name: 'Ярость',         color: '#ff6a4d', icon: '!' },
  target_practice: { name: 'Тренировка целей', color: '#c86bff', icon: '◎' },
  summon_frog: { name: 'Призыв лягушки', color: '#7ee87e', icon: 'F' },
  inflate_balloons: { name: 'Надувание шариков', color: '#8ac6ff', icon: 'O' },
  pollen_mark: { name: 'Пыльцевая метка', color: '#b6ff7e', icon: '✿' },
  honey_mark: { name: 'Медовая метка', color: '#ffd94d', icon: '⬡' },
  mark_surge: { name: 'Волна меток', color: '#c86bff', icon: '≈' },
  fuzz_bombs: { name: 'Пуховые бомбочки', color: '#f4f4f4', icon: '◍' },
  pollen_haze: { name: 'Пыльцевая дымка', color: '#fff6a8', icon: '☁' },
  triangulate: { name: 'Триангуляция', color: '#c8b4ff', icon: '△' },
};

// ---------------- Инструменты ----------------
const TOOLS = [
  { id: 'scooper',   name: 'Совок',              price: 0,      rate: 1,   cd: 0.55, radius: 52 },
  { id: 'trowel',    name: 'Кельма',             price: 1200,   rate: 2,   cd: 0.50, radius: 56 },
  { id: 'dipper',    name: 'Половник',           price: 7500,   rate: 4,   cd: 0.45, radius: 60 },
  { id: 'rake',      name: 'Золотые грабли',     price: 60000,  rate: 9,   cd: 0.40, radius: 66 },
  { id: 'porcelain', name: 'Фарфоровый половник',price: 400000, rate: 22,  cd: 0.35, radius: 72 },
  { id: 'scythe',    name: 'Тёмная коса',        price: 2500000,rate: 55,  cd: 0.30, radius: 80 },
];

// ---------------- Сумки ----------------
const BAGS = [
  { id: 'pouch',   name: 'Кошелёк',             price: 0,       cap: 250 },
  { id: 'canvas',  name: 'Холщовый мешок',      price: 1500,    cap: 1200 },
  { id: 'plastic', name: 'Пластиковый мешок',   price: 12000,   cap: 6000 },
  { id: 'steel',   name: 'Стальное ведро',      price: 90000,   cap: 30000 },
  { id: 'coffer',  name: 'Золотой ларец',       price: 700000,  cap: 150000 },
  { id: 'bottom',  name: 'Бездонный рюкзак',    price: 6000000, cap: 900000 },
];

// ---------------- Обувь ----------------
const BOOTS = [
  { id: 'none',     name: 'Ботинки',             price: 0,      speed: 1.00 },
  { id: 'hiking',   name: 'Походные ботинки',    price: 2500,   speed: 1.15 },
  { id: 'clogs',    name: 'Сапоги пчеловода',    price: 20000,  speed: 1.30 },
  { id: 'leather',  name: 'Кожаные сапоги',      price: 150000, speed: 1.45 },
  { id: 'porcelain',name: 'Фарфоровые сапоги',   price: 1200000,speed: 1.65 },
];

// ---------------- Шляпы (ускоряют способности пчёл) ----------------
const HATS = [
  { id: 'none',        name: 'Без шляпы',            price: 0,        cdr: 1.00 /* , ic: 0    */ },
  { id: 'propeller',   name: 'Шапка с пропеллером',  price: 35000,    cdr: 0.80 /* , ic: 0    */ },
  { id: 'beekeeper',   name: 'Шляпа пчеловода',      price: 300000,   cdr: 0.65 /* , ic: 0.15 */ },
  { id: 'crown',       name: 'Медовая корона',       price: 3500000,  cdr: 0.50 /* , ic: 0.25 */ },
  { id: 'demonmask',   name: 'Маска демона',         price: 20000000, cdr: 0.60, icRed: 0.20 },
  { id: 'diamondmask', name: 'Алмазная маска',       price: 35000000, cdr: 0.60, icBlue: 0.15 },
];

// ---------------- Яйца ----------------
const EGGS = [
  { id: 'basic',   name: 'Обычное яйцо',    price: 500,     odds: { common: 0.75, rare: 0.24, epic: 0.01 } },
  { id: 'silver',  name: 'Серебряное яйцо', price: 6000,    odds: { rare: 0.70, epic: 0.29, legendary: 0.01 } },
  { id: 'gold',    name: 'Золотое яйцо',    price: 30000,   odds: { rare: 0.25, epic: 0.65, legendary: 0.10 } },
  { id: 'diamond', name: 'Алмазное яйцо',   price: 150000,  odds: { epic: 0.25, legendary: 0.70, mythic: 0.05 } },
  { id: 'mythic',  name: 'Мифическое яйцо', price: 900000,  odds: { mythic: 1.00 } },
];

// ---------------- Поливалки ----------------
// ставятся в поле (клавиша P), периодически восстанавливают цветы в радиусе
const SPRINKLERS = [
  { id: 'basic',   name: 'Простая поливалка',      price: 1200000,      count: 1, radius: 110, power: 0.5,  rate: 5.0 },
  { id: 'silver',  name: 'Серебряные поливалки',   price: 22000000,     count: 2, radius: 110, power: 0.5,  rate: 4.0 },
  { id: 'golden',  name: 'Золотые поливалки',      price: 300000000,    count: 3, radius: 120, power: 0.55, rate: 3.0 },
  { id: 'diamond', name: 'Алмазные поливалки',     price: 4000000000,   count: 4, radius: 130, power: 0.6,  rate: 2.0 },
  { id: 'supreme', name: 'Верховный ороситель',    price: 50000000000,  count: 5, radius: 170, power: 1.0,  rate: 1.0 },
];

// ---------------- Поля ----------------
const TILE = 44;
// размеры полей — пропорции из официальной вики (Sunflower 20×33, Dandelion 36×18,
// Mushroom 32×23, Blue Flower 43×17, Clover 29×26, Spider 28×26, Strawberry 22×26,
// Pineapple 33×23, Bamboo 39×18, Rose 31×20, Pine Tree 33×17, Mountain Top 31×23),
// масштаб подобран под игру; кол/ряд задаёт форму (вытянутые ввысь/вширь как в оригинале)
const FIELDS = [
  { id: 'sunflower', name: 'Поле подсолнухов', x: 500, y: 140, cols: 6, rows: 10, cost: 0,       pollenMax: 40,   mix: { white: 0.75, red: 0.25, blue: 0.00 }, hue: '#ffd23f' },
  { id: 'dandelion', name: 'Поле одуванчиков', x: 980, y: 110, cols: 10, rows: 5, cost: 0,      pollenMax: 55,   mix: { white: 0.90, red: 0.05, blue: 0.05 }, hue: '#ffe98a' },
  { id: 'bamboo',    name: 'Бамбуковая роща',  x: 1850, y: 90, cols: 10, rows: 5, cost: 1300000, pollenMax: 620,  mix: { white: 0.40, red: 0.30, blue: 0.30 }, hue: '#b6e88a' },
  { id: 'mountain',  name: 'Вершина горы',     x: 2500, y: 120, cols: 8, rows: 6, cost: 20000000,pollenMax: 1500, mix: { white: 0.40, red: 0.20, blue: 0.40 }, hue: '#dfe9f5' },
  { id: 'clover',    name: 'Клеверное поле',   x: 1050, y: 620, cols: 8, rows: 7, cost: 25000,   pollenMax: 160,  mix: { white: 0.40, red: 0.30, blue: 0.30 }, hue: '#9fe8a0' },
  { id: 'spider',    name: 'Паучье поле',      x: 1650, y: 560, cols: 8, rows: 7, cost: 80000,   pollenMax: 240,  mix: { white: 0.34, red: 0.33, blue: 0.33 }, hue: '#c9c9c9' },
  { id: 'rose',      name: 'Розовое поле',     x: 2300, y: 700, cols: 8, rows: 5, cost: 3200000, pollenMax: 840,  mix: { white: 0.10, red: 0.85, blue: 0.05 }, hue: '#ff7ab0' },
  { id: 'mushroom',  name: 'Грибное поле',     x: 400, y: 1300, cols: 8, rows: 6, cost: 1500,    pollenMax: 80,   mix: { white: 0.55, red: 0.25, blue: 0.20 }, hue: '#e0a6ff' },
  { id: 'blueflower',name: 'Поле синих цветов',x: 450, y: 1800, cols: 11, rows: 4, cost: 6000,   pollenMax: 110,  mix: { white: 0.20, red: 0.00, blue: 0.80 }, hue: '#7fb2ff' },
  { id: 'strawberry',name: 'Земляничное поле', x: 1150, y: 1350, cols: 6, rows: 7, cost: 220000, pollenMax: 340,  mix: { white: 0.10, red: 0.85, blue: 0.05 }, hue: '#ff8a8a' },
  { id: 'pineapple', name: 'Ананасовая плантация', x: 1750, y: 1350, cols: 9, rows: 6, cost: 550000, pollenMax: 460, mix: { white: 0.45, red: 0.30, blue: 0.25 }, hue: '#ffd97a' },
  { id: 'pinetree',  name: 'Сосновый лес',     x: 2450, y: 1850, cols: 9, rows: 5, cost: 8000000, pollenMax: 1150, mix: { white: 0.15, red: 0.05, blue: 0.80 }, hue: '#7ac48f' },
];

function FW(f) { return f.cols * TILE + 24; }
function FH(f) { return f.rows * TILE + 24; }
const HIVE = { x: 170, y: 300 };
const WORLD = { w: 3000, h: 2200 };

// зоны карты — цветные области с разным характером местности (не строгая сетка)
const ZONES = [
  { id: 'meadow',    x: 360, y: 60,  w: 1150, h: 580,  tint: '#aede7c', blobs: true },
  { id: 'grove',     x: 1700, y: 30,  w: 700,  h: 420,  tint: '#c8e08e', blobs: true },
  { id: 'peak',      x: 2380, y: 60,  w: 580,  h: 480,  tint: '#c3ccd6', blobs: true },
  { id: 'center',    x: 980, y: 480, w: 1120, h: 560,  tint: '#93c46b', blobs: true },
  { id: 'garden',    x: 2200, y: 620, w: 560,  h: 420,  tint: '#a9d07c', blobs: true },
  { id: 'glade',     x: 300, y: 1180, w: 750,  h: 920,  tint: '#c5b3e2', blobs: true },
  { id: 'hill',      x: 1080, y: 1240, w: 480, h: 560,  tint: '#b2d47e', blobs: true },
  { id: 'sand',      x: 1680, y: 1240, w: 560, h: 520,  tint: '#ddd3a2', blobs: true },
  { id: 'forest',    x: 2300, y: 1560, w: 620, h: 560,  tint: '#6fa35c', blobs: true },
  { id: 'webwood',   x: 1520, y: 460, w: 640,  h: 520,  tint: '#87ab61', blobs: true },
];

// пруд между стартовыми полями и бамбуковой рощей
const POND = { x: 1600, y: 235, rx: 78, ry: 52 };

// Полярный медведь — НПС у пруда, даёт бесконечно повторяемые квесты на постоянную Полярную мощь (+5% энергии за каждое)
const POLAR_BEAR = { x: 1770, y: 370 };
const POLAR_POWER_STEP = 0.05;
const POLAR_TYPES = [
  { key: 'pollenTotal', base: 8000, name: 'Собрать пыльцы',          rewardBase: 15000 },
  { key: 'pollenRed',   base: 4000, name: 'Собрать красной пыльцы',  rewardBase: 20000 },
  { key: 'pollenBlue',  base: 4000, name: 'Собрать синей пыльцы',   rewardBase: 20000 },
  { key: 'mobsSlain',   base: 8,    name: 'Победить мобов',         rewardBase: 25000 },
];

// ---------------- Амулеты (как в оригинале: Лунный, Звёздный, Королевского жука) ----------------
// Можно носить по одному амулету каждого типа одновременно
const AMULET_STATS = {
  pollen:   { name: 'Пыльца',                suffix: '%' },
  capacity: { name: 'Вместимость сумки',     suffix: '%' },
  speed:    { name: 'Скорость передвижения', suffix: '%' },
  energy:   { name: 'Энергия пчёл',          suffix: '%' },
  honey:    { name: 'Мёд за пыльцу',         suffix: '%' },
  crit:     { name: 'Шанс крита',            suffix: '%' },
};
const AMULET_TIERS = [
  { id: 'bronze',  name: 'Бронзовый',  color: '#cd8b4f', stats: 2, min: 5,  max: 10 },
  { id: 'silver',  name: 'Серебряный', color: '#c9d2dc', stats: 2, min: 8,  max: 15 },
  { id: 'gold',    name: 'Золотой',    color: '#ffd23f', stats: 3, min: 12, max: 22 },
  { id: 'diamond', name: 'Алмазный',   color: '#8fe3ff', stats: 3, min: 18, max: 30 },
  { id: 'supreme', name: 'Supreme',    color: '#c58fff', stats: 4, min: 25, max: 40 },
];
const AMULET_KINDS = {
  moon:   { name: 'Лунный амулет',            portal: 'ЛУННЫЙ ГЕНЕРАТОР (E)', spaceName: 'Лунный генератор', priceMult: 1 },
  star:   { name: 'Звёздный амулет',          portal: 'ЗВЁЗДНЫЙ АЛТАРЬ (E)',  spaceName: 'Звёздный алтарь',  priceMult: 5 },
  beetle: { name: 'Амулет Королевского жука', portal: null,                  spaceName: null,               priceMult: 0 },
};
function amuletPrice(tierId, kind) {
  const i = AMULET_TIERS.findIndex(t => t.id === tierId);
  return Math.round(2000000 * Math.pow(10, i) * AMULET_KINDS[kind].priceMult);
}
// локации на карте
const MOON_GEN = { x: 2660, y: 610 };    // у подножия горы
const STAR_ALTAR = { x: 2930, y: 300 };  // вершина
const KING_BEETLE = { x: 640, y: 1690 }; // логово жука между Грибным полем и полем синих цветов

// грунтовые дорожки: улей → зоны → поля (рисуются под объектами)
const PATHS = [
  [[210, 300], [470, 300], [470, 90], [2900, 90]],
  [[210, 340], [210, 900], [330, 1050], [900, 1050], [950, 1000], [950, 480]],
  [[330, 1050], [330, 1560], [900, 1560], [1150, 1560], [1438, 1600], [1550, 1600]],
  [[1550, 1600], [1550, 1900], [2400, 1900]],
  [[2400, 1900], [2400, 1560], [2560, 1420], [2560, 1000], [2560, 620], [2450, 470]],
  [[950, 480], [1100, 470], [2820, 470]],
  [[1100, 470], [1100, 620]],
  [[1900, 470], [1900, 560]],
];

// ---------------- Мгновенные конвертеры (ВРЕМЕННО ОТКЛЮЧЕНЫ — раскомментируй этот блок и блоки с меткой [IC]) ----------------
/*
const IC_COOLDOWN = 180;
const INSTANT_CONVERTERS = [
  { id: 'starter',  name: 'Конвертер у улья',    x: 330,  y: 1000, bees: 0  },
  { id: 'gate',     name: 'Конвертер у врат',    x: 1050, y: 480,  bees: 10 },
  { id: 'mountain', name: 'Конвертер у вершины', x: 1800, y: 1750, bees: 25 },
];
*/

// ---------------- Мобы ----------------
const MOB_KINDS = {
  ladybug: { name: 'Божья коровка', hp: 30,  speed: 35, reward: 300,  size: 16, color: '#ff5a5a', egg: 0.05 },
  beetle:  { name: 'Жук-носорог',   hp: 90,  speed: 28, reward: 2000, size: 22, color: '#6b4b2a', egg: 0.08 },
  spider:  { name: 'Паук',          hp: 220, speed: 42, reward: 12000,size: 26, color: '#4a4a55', egg: 0.15 },
  mantis:  { name: 'Богомол',       hp: 600, speed: 50, reward: 90000,size: 28, color: '#8ee85c', egg: 0.10 },
  wolf:    { name: 'Волк-паук',     hp: 2400,speed: 58, reward: 700000,size: 32, color: '#2e2e3a', egg: 0.12 },
};

// ---------------- Квесты («Чёрный Медведь») ----------------
const QUESTS = [
  { name: 'Первые шаги',        req: { pollenTotal: 200 },                  reward: { honey: 400 } },
  { name: 'Разгон',             req: { pollenTotal: 1500 },                 reward: { honey: 1500, egg: 'basic' } },
  { name: 'Синяя волна',        req: { pollenBlue: 3000 },                  reward: { honey: 5000, egg: 'basic' } },
  { name: 'Красное пламя',      req: { pollenRed: 8000 },                   reward: { honey: 20000, egg: 'silver' } },
  { name: 'Пасечник',           req: { beesHatched: 5 },                    reward: { honey: 30000 } },
  { name: 'Большой урожай',     req: { pollenTotal: 60000 },                reward: { honey: 80000, egg: 'gold' } },
  { name: 'Мастер сбора',       req: { pollenTotal: 400000 },               reward: { honey: 400000, egg: 'diamond' } },
  { name: 'Легенда улья',       req: { pollenTotal: 3000000 },              reward: { honey: 3000000, egg: 'mythic' } },
];

// ---------------- Состояние ----------------
function newBee(defId, gifted) {
  const def = BEES[defId];
  const m = gifted ? 1.5 : 1;
  return {
    id: defId,
    gifted: !!gifted,
    x: HIVE.x, y: HIVE.y,
    vx: 0, vy: 0,
    energy: beeMaxEnergy(def),
    state: 'idle',
    target: null,
    gatherTimer: 0,
    abilityTimer: 0,
    wobble: Math.random() * Math.PI * 2,
  };
}

function newState() {
  return {
    honey: 100,
    pollen: 0,
    tool: 'scooper',
    bag: 'pouch',
    boots: 'none',
    hat: 'none',
    eggs: {},
    sprinkler: 'none',
    placedSprinklers: [],
    // [IC] ic: { starter: 0, gate: 0, mountain: 0 },
    bees: [],
    fields: { sunflower: true, dandelion: true },
    quest: 0,
    stats: { pollenTotal: 0, pollenRed: 0, pollenBlue: 0, pollenWhite: 0, honeyEarned: 0, beesHatched: 0, mobsSlain: 0 },
    buffs: {},
    cdTimer: 0,
    spawnedBees: false,
    hiveSlots: 25,
    polarPower: 0,
    polarQuestsDone: 0,
    polarQuest: null,
    amulets: { moon: null, star: null, beetle: null },
    beetleKills: 0,
  };
}

// максимум энергии пчелы с учётом постоянной Полярной мощи (+3% за уровень)
function beeMaxEnergy(def) {
  return Math.round(def.energy * (1 + POLAR_POWER_STEP * (state.polarPower || 0)) * amuletMult('energy'));
}

function beeGather(bee) {
  const def = BEES[bee.id];
  let g = def.gather;
  if (bee.gifted) g *= 1.5;
  g *= 1 + 0.5 * buffStacks('rage');
  g *= 1 + 0.5 * buffStacks('love');
  g *= 1 + 1.0 * buffStacks('melody');
  g *= 1 + 0.5 * pollenMarkStacks();
  g *= amuletMult('pollen');
  return g;
}

function spawnAbilityTokens(bee, def, x, y) {
  spawnToken(def.ability.token, x, y, undefined, bee.id, bee.gifted);
  for (const a of [def.ability2, def.ability3]) {
    if (a && (!a.giftedOnly || bee.gifted)) {
      spawnToken(a.token, x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 30, undefined, bee.id, bee.gifted);
    }
  }
}

function beeCd(bee) {
  const def = BEES[bee.id];
  let cd = def.ability.cd;
  if (bee.gifted) cd *= 0.7;
  cd *= HATS.find(h => h.id === state.hat).cdr;
  return cd;
}

// ---------------- Мир ----------------
let state = newState();
let flowers = [];
let tokens = [];
let mobs = [];
let particles = [];
let messages = [];
let keys = {};
let mouse = { x: 0, y: 0, down: false, worldX: 0, worldY: 0 };
let touchMove = { active: false, x: 0, y: 0 };
let touchGather = false;
let touchUI = false;
let camera = { x: 0, y: 0 };
let player = { x: HIVE.x + 60, y: HIVE.y + 120, vx: 0, vy: 0, dir: 1, anim: 0 };
let time = 0;
let saveTimer = 0;
let decor = [];
let grassPattern = null;
let bubbles = [];
let targets = [];
let frogs = [];
let balloons = [];
let marks = [];
let markLinkIdx = 0;
let markLinkTimer = 0;
let fuzzBombs = [];
let hazes = [];
let triangles = [];
let boss = null;
let spaceMode = null; // null | 'moon' | 'star'
let spacePlayer = { x: 480, y: 480 };
let spaceStars = [];
let pendingAmulet = null; // { kind, amulet } — ждёт решения в меню сравнения

function fieldCenter(f) { return { x: f.x + FW(f) / 2, y: f.y + FH(f) / 2 }; }

function initFlowers() {
  flowers = [];
  for (const f of FIELDS) {
    for (let c = 0; c < f.cols; c++) {
      for (let r = 0; r < f.rows; r++) {
        const roll = Math.random();
        let color = 'white', acc = 0;
        for (const col of ['white', 'red', 'blue']) {
          acc += f.mix[col];
          if (roll <= acc) { color = col; break; }
        }
        flowers.push({
          field: f.id,
          x: f.x + 12 + c * TILE + TILE / 2 + (Math.random() * 10 - 5),
          y: f.y + 12 + r * TILE + TILE / 2 + (Math.random() * 10 - 5),
          color,
          pollen: f.pollenMax,
          max: f.pollenMax,
          regen: f.pollenMax / 90,
          sway: Math.random() * Math.PI * 2,
        });
      }
    }
  }
}

function initMobs() {
  mobs = [];
  const spawns = [
    { kind: 'ladybug', field: 'dandelion', n: 2 },
    { kind: 'ladybug', field: 'mushroom',  n: 2 },
    { kind: 'beetle',  field: 'blueflower',n: 1 },
    { kind: 'beetle',  field: 'clover',    n: 2 },
    { kind: 'spider',  field: 'spider',    n: 2 },
    { kind: 'ladybug', field: 'strawberry',n: 2 },
    { kind: 'mantis',  field: 'pineapple', n: 1 },
    { kind: 'beetle',  field: 'bamboo',    n: 2 },
    { kind: 'mantis',  field: 'rose',      n: 2 },
    { kind: 'spider',  field: 'pinetree',  n: 2 },
    { kind: 'wolf',    field: 'mountain',  n: 1 },
  ];
  for (const s of spawns) {
    const f = FIELDS.find(ff => ff.id === s.field);
    for (let i = 0; i < s.n; i++) {
      mobs.push(makeMob(s.kind, f));
    }
  }
}

function makeMob(kind, f) {
  const k = MOB_KINDS[kind];
  return {
    kind, field: f.id,
    x: f.x + 20 + Math.random() * (FW(f) - 40),
    y: f.y + 20 + Math.random() * (FH(f) - 40),
    vx: 0, vy: 0, dir: 1,
    hp: k.hp, max: k.hp, dead: false, respawn: 0,
    wander: Math.random() * Math.PI * 2,
    hitFlash: 0,
  };
}

// ---------------- Помощники ----------------

function playerField() {
  for (const f of FIELDS) {
    if (!state.fields[f.id]) continue;
    if (player.x >= f.x && player.x <= f.x + FW(f) && player.y >= f.y && player.y <= f.y + FH(f)) return f;
  }
  return null;
}

function getTool() { return TOOLS.find(t => t.id === state.tool); }
function getBag()  { const b = BAGS.find(b => b.id === state.bag); return Object.assign({}, b, { cap: Math.round(b.cap * amuletMult('capacity')) }); }
function getBoots(){ return BOOTS.find(b => b.id === state.boots); }

function msg(text) {
  messages.push({ text, ttl: 3.5 });
  if (messages.length > 5) messages.shift();
}

function fmt(n) {
  n = Math.floor(n);
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
  return String(n);
}

// ---------------- Бафы (стакаются) ----------------
// повторный токен: +1 стак (до cap) и обновление длительности
const BUFFS = {
  haste:       { dur: 12, cap: 5 },
  focus:       { dur: 10, cap: 8 },
  red_boost:   { dur: 15, cap: 10 },
  blue_boost:  { dur: 15, cap: 10 },
  white_boost: { dur: 15, cap: 10 },
  melody:      { dur: 15, cap: 5 },
  love:        { dur: 20, cap: 10 },
  rage:        { dur: 15, cap: 6 },
  precision:   { dur: 60, cap: 10 },
  precise_mark:{ dur: 60, cap: 3 },
  balloon_aura:{ dur: 10, cap: 10 },
  bomb_combo:  { dur: 5, cap: 5 },
};

function addBuff(name) {
  const def = BUFFS[name];
  const b = state.buffs[name];
  if (b) {
    b.s = Math.min(def.cap, b.s + 1);
    b.t = def.dur;
  } else {
    state.buffs[name] = { t: def.dur, s: 1 };
  }
}

function buffStacks(name) {
  const b = state.buffs[name];
  return b ? b.s : 0;
}

function flowerBoost(color) {
  const s = buffStacks(color + '_boost');
  return s ? 1 + s : 1;
}

// ---------------- Амулеты: эффекты ----------------
// сумма статов по всем надетым амулетам (по одному каждого типа)
function amuletStat(key) {
  let v = 0;
  for (const kind of Object.keys(AMULET_KINDS)) {
    const a = state.amulets[kind];
    if (a && a.stats && a.stats[key]) v += a.stats[key];
  }
  return v;
}

function amuletMult(key) { return 1 + amuletStat(key) / 100; }

function amuletName(a) {
  if (!a) return null;
  const k = AMULET_KINDS[a.kind];
  if (a.kind === 'beetle') return k.name;
  return AMULET_TIERS.find(t => t.id === a.tier).name + ' ' + k.name.toLowerCase();
}

function amuletStatsText(a) {
  return Object.keys(a.stats).map(k => AMULET_STATS[k].name + ' +' + a.stats[k] + '%').join(', ');
}

function rollAmulet(kind, tierId) {
  const pool = Object.keys(AMULET_STATS);
  let count, min, max;
  if (kind === 'beetle') {
    const kills = Math.min(state.beetleKills || 0, 100);
    count = 3;
    min = 15 + Math.floor(kills / 4);
    max = 25 + Math.floor(kills / 2);
  } else {
    const t = AMULET_TIERS.find(x => x.id === tierId);
    count = t.stats; min = t.min; max = t.max;
  }
  const stats = {};
  let guard = 0;
  while (Object.keys(stats).length < count && guard++ < 100) {
    const k = pool[Math.floor(Math.random() * pool.length)];
    stats[k] = min + Math.floor(Math.random() * (max - min + 1));
  }
  return { kind, tier: tierId || null, stats };
}

function icPercent() {
  // [IC] общая мгновенная конвертация временно отключена
  return 0;
  /*
  let ic = HATS.find(h => h.id === state.hat).ic || 0;
  if (state.bees.some(b => b.id === 'photon' && b.gifted)) ic += 0.05;
  return Math.min(ic, 0.9);
  */
}

function countGifted(id) {
  return state.bees.filter(b => b.id === id && b.gifted).length;
}

// мгновенная красная конвертация (как в оригинале: Маска демона +20%, Gifted Багровая +15% за пчелу)
function icRed() {
  return Math.min(0.9, (HATS.find(h => h.id === state.hat).icRed || 0) + 0.15 * countGifted('crimson'));
}

// мгновенная синяя конвертация (Алмазная маска +15%, Gifted Кобальтовая +15% за пчелу)
function icBlue() {
  return Math.min(0.9, (HATS.find(h => h.id === state.hat).icBlue || 0) + 0.15 * countGifted('cobalt'));
}

// мёд за пыльцу (Honey Per Pollen): Gifted Медовая пчела +25% за пчелу
function honeyPerPollen() {
  return (1 + 0.25 * countGifted('honey')) * amuletMult('honey');
}

function addPollen(amount, color, x, y) {
  let rest = amount;
  let instant = 0;
  const ic = color === 'red' ? icRed() : color === 'blue' ? icBlue() : icPercent();
  if (ic > 0 && rest > 0) {
    instant = rest * ic;
    rest -= instant;
  }
  const cap = getBag().cap;
  const space = cap - state.pollen;
  const gain = Math.min(rest, space);
  if (instant > 0) {
    addHoney(instant * honeyPerPollen());
    if (x !== undefined) spawnParticles(x, y, '#ffb84d', 2);
  }
  if (gain <= 0) {
    if (instant <= 0 && Math.random() < 0.02) msg('Сумка полна! Идите к улью (E) — конвертировать пыльцу');
    return instant;
  }
  state.pollen += gain;
  const total = instant + gain;
  state.stats.pollenTotal += total;
  if (color === 'red') state.stats.pollenRed += total;
  else if (color === 'blue') state.stats.pollenBlue += total;
  else state.stats.pollenWhite += total;
  if (x !== undefined) spawnParticles(x, y, color === 'red' ? '#ff8a8a' : color === 'blue' ? '#8ac6ff' : '#fff6c9', 3);
  return total;
}

function addHoney(n) {
  state.honey += n;
  state.stats.honeyEarned += n;
}

function spawnParticles(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 120,
      vy: (Math.random() - 0.5) * 120 - 40,
      ttl: 0.5 + Math.random() * 0.4,
      color,
    });
  }
}

// ---------------- Сбор инструментом ----------------
function toolHit() {
  const tool = getTool();
  let crit = Math.random() < (0.05 + 0.1 * buffStacks('focus') + 0.07 * buffStacks('precise_mark') + amuletStat('crit') / 100);
  const superCrit = crit && Math.random() < 0.02 * buffStacks('precision');
  let hits = 0;
  const r = tool.radius;
  for (const fl of flowers) {
    const dx = fl.x - player.x, dy = fl.y - player.y;
    if (dx * dx + dy * dy > r * r) continue;
    if (fl.pollen <= 0) continue;
    const f = FIELDS.find(ff => ff.id === fl.field);
    if (!state.fields[f.id]) continue;
    let amount = tool.rate * flowerBoost(fl.color) * (1 + 0.01 * buffStacks('balloon_aura')) * (1 + 0.5 * pollenMarkStacks()) * amuletMult('pollen');
    if (superCrit) amount *= 10;
    else if (crit) amount *= 5;
    const got = addPollen(Math.min(amount, fl.pollen), fl.color, fl.x, fl.y);
    fl.pollen -= got;
    hits++;
    if (hits >= 12) break;
  }
  if (superCrit && hits > 0) spawnParticles(player.x, player.y - 20, '#c86bff', 10);
  else if (crit && hits > 0) spawnParticles(player.x, player.y - 20, '#9ff0c4', 6);

  // урон мобам (пассивка Точной пчелы «Снайпер»: урон ×2)
  const sniper = state.bees.some(b => b.id === 'precise');
  for (const m of mobs) {
    if (m.dead) continue;
    const dx = m.x - player.x, dy = m.y - player.y;
    if (dx * dx + dy * dy < (r + 10) * (r + 10)) {
      m.hp -= (tool.rate * 2 + 2) * (sniper ? 2 : 1);
      m.hitFlash = 0.15;
      if (m.hp <= 0) killMob(m);
    }
  }

  // урон Королевскому жуку
  if (boss && !boss.dead) {
    const dx = boss.x - player.x, dy = boss.y - player.y;
    if (dx * dx + dy * dy < (r + 16) * (r + 16)) {
      boss.hp -= (tool.rate * 2 + 2) * (sniper ? 2 : 1);
      boss.hitFlash = 0.15;
      if (boss.hp <= 0) killBoss();
    }
  }
}

function killMob(m) {
  const k = MOB_KINDS[m.kind];
  m.dead = true;
  m.respawn = 45 + Math.random() * 30;
  addHoney(k.reward);
  spawnParticles(m.x, m.y, k.color, 12);
  msg(k.name + ' побеждён! +' + fmt(k.reward) + ' мёда');
  state.stats.mobsSlain++;
  if (Math.random() < k.egg) {
    state.eggs.basic = (state.eggs.basic || 0) + 1;
    msg('Моб оставил Обычное яйцо! Откройте его в магазине');
  }
}

// ---------------- Токены ----------------
function spawnToken(type, x, y, ttl, src, gifted) {
  tokens.push({ type, x, y, ttl: ttl || 25, t: 0, src: src || null, gifted: !!gifted });
}

function applyToken(tk) {
  const def = TOKENS[tk.type];
  const S = state;
  switch (tk.type) {
    case 'haste': addBuff('haste'); break;
    case 'focus': addBuff('focus'); break;
    case 'pollen': addPollen(60 + S.stats.pollenTotal * 0.0002, 'white', tk.x, tk.y); break;
    case 'pollen_big': addPollen(300 + S.stats.pollenTotal * 0.0008, 'white', tk.x, tk.y); break;
    case 'honey': { const h = (100 + S.stats.honeyEarned * 0.0002) * (1 + 0.01 * buffStacks('balloon_aura')); addHoney(h); spawnParticles(tk.x, tk.y, '#ffb84d', 8); break; }
    case 'gift': { const h = 200 + S.stats.honeyEarned * 0.0004; addHoney(h); addBuff('love'); spawnParticles(tk.x, tk.y, '#ff9ecb', 10); break; }
    case 'red_boost': addBuff('red_boost'); break;
    case 'blue_boost': addBuff('blue_boost'); break;
    case 'white_boost': addBuff('white_boost'); break;
    case 'bomb': bomb(tk.x, tk.y, 130, null); break;
    case 'big_bomb': bomb(tk.x, tk.y, 190, null); break;
    case 'red_bomb': bomb(tk.x, tk.y, 170, 'red'); break;
    case 'blue_bomb': bomb(tk.x, tk.y, 170, 'blue'); break;
    case 'link': {
      for (const other of tokens) {
        if (other !== tk) { other.pull = { x: player.x, y: player.y }; }
      }
      break;
    }
    case 'melody': addBuff('melody'); break;
    case 'love': addBuff('love'); break;
    case 'rage': addBuff('rage'); break;
    case 'target_practice': {
      const pf = playerField();
      const cx = pf ? pf.x + FW(pf) / 2 : player.x;
      const cy = pf ? pf.y + FH(pf) / 2 : player.y;
      const rw = pf ? FW(pf) / 2 - 40 : 220;
      const rh = pf ? FH(pf) / 2 - 30 : 150;
      targets = [];
      for (let i = 0; i < 3; i++) {
        targets.push({ x: cx + (Math.random() * 2 - 1) * rw, y: cy + (Math.random() * 2 - 1) * rh, t: 0, ttl: 12, hit: false, far: false });
      }
      let far = targets[0], fd = -1;
      for (const m of targets) {
        const d = Math.hypot(m.x - player.x, m.y - player.y);
        if (d > fd) { fd = d; far = m; }
      }
      far.far = true;
      break;
    }
    case 'summon_frog': {
      const giftedChance = tk.gifted ? 0.3 : 0.1;
      frogs.push({ x: tk.x, y: tk.y, t: 0, ttl: 20, hopT: 0, hopDur: 0.8, fx: tk.x, fy: tk.y, tx: tk.x, ty: tk.y, gifted: Math.random() < giftedChance, tongue: 0, tongueTarget: null, actT: 0 });
      break;
    }
    case 'pollen_mark':
    case 'honey_mark': {
      const plus = tk.src === 'carpenter' || tk.src === 'vector';
      const pf = playerField();
      let mx = tk.x, my = tk.y;
      if (pf) {
        mx = Math.max(pf.x + 30, Math.min(pf.x + FW(pf) - 30, player.x + (Math.random() * 2 - 1) * 200));
        my = Math.max(pf.y + 30, Math.min(pf.y + FH(pf) - 30, player.y + (Math.random() * 2 - 1) * 150));
      }
      marks.push({ kind: tk.type === 'pollen_mark' ? 'pollen' : 'honey', x: mx, y: my, r: plus ? 110 : 80, t: 0, ttl: plus ? 8 : 7 });
      break;
    }
    case 'mark_surge': {
      let total = 0;
      for (const m of marks) {
        m.ttl += 1;
        for (const fl of flowers) {
          const dx = fl.x - m.x, dy = fl.y - m.y;
          if (dx * dx + dy * dy > m.r * m.r) continue;
          const f = FIELDS.find(ff => ff.id === fl.field);
          if (!state.fields[f.id]) continue;
          if (fl.pollen <= 0) continue;
          const amount = 7 * flowerBoost(fl.color);
          const got = addPollen(Math.min(amount, fl.pollen), fl.color, fl.x, fl.y);
          fl.pollen -= got;
          total += got;
        }
      }
      spawnParticles(tk.x, tk.y, '#c86bff', 12);
      if (total > 0) msg('Волна меток: +' + fmt(total) + ' пыльцы, метки продлены');
      break;
    }
    case 'fuzz_bombs': {
      const n = 2;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        fuzzBombs.push({
          x: tk.x + Math.cos(a) * 30, y: tk.y + Math.sin(a) * 30,
          vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
          t: 0, ttl: 8, phase: Math.random() * 10,
        });
      }
      break;
    }
    case 'pollen_haze': {
      const pf = playerField();
      hazes.push({ x: pf ? pf.x + FW(pf) / 2 : player.x, y: pf ? pf.y + FH(pf) / 2 : player.y, r: 160, t: 0, ttl: 30, tick: 0 });
      break;
    }
    case 'triangulate': {
      const bee = state.bees.find(b2 => b2.id === tk.src) || state.bees[0];
      if (bee) {
        triangles.push({
          x1: tk.x, y1: tk.y,
          x2: player.x, y2: player.y,
          x3: bee.x, y3: bee.y,
          t: 0, ttl: 3,
        });
      }
      break;
    }
    case 'inflate_balloons': {
      const gold = Math.random() < (tk.gifted ? 0.25 : 0.05);
      const cap = getBag().cap * (gold ? 0.75 : 0.5);
      balloons.push({ x: tk.x, y: tk.y, t: 0, ttl: 30, cap, pollen: 0, gatherT: 0, auraT: 0, state: 'float', gold });
      if (gold) msg('Пловчиха надула ЗОЛОТОЙ шарик!');
      break;
    }
  }
  const stk = state.buffs[tk.type];
  msg('Токен: ' + def.name + (stk && stk.s > 1 ? ' ×' + stk.s : ''));
  spawnParticles(tk.x, tk.y, def.color, 8);
}

function bomb(cx, cy, radius, colorFilter) {
  for (const fl of flowers) {
    const dx = fl.x - cx, dy = fl.y - cy;
    if (dx * dx + dy * dy > radius * radius) continue;
    if (fl.pollen <= 0) continue;
    const f = FIELDS.find(ff => ff.id === fl.field);
    if (!state.fields[f.id]) continue;
    if (colorFilter && fl.color !== colorFilter) continue;
    let amount = Math.max(1, Math.floor(fl.pollen * 0.5)) * flowerBoost(fl.color);
    amount *= 1 + 0.1 * buffStacks('bomb_combo');
    const got = addPollen(Math.min(amount, fl.pollen), fl.color, fl.x, fl.y);
    fl.pollen -= got;
  }
  spawnParticles(cx, cy, colorFilter === 'red' ? '#ff5c5c' : colorFilter === 'blue' ? '#5ca8ff' : '#ff9d5c', 16);
}

// ---------------- Обновление пчёл ----------------
function updateBee(bee, dt) {
  const def = BEES[bee.id];
  const speed = def.speed * (0.85 + 0.3 * Math.sin(bee.wobble + time * 3));
  bee.abilityTimer -= dt;

  if (bee.state === 'idle') {
    bee.state = 'gather';
    bee.target = null;
  }

  if (bee.state === 'gather') {
    const pf = playerField();
    if (!pf) {
      // игрок вне поля — пчёлы следуют за ним роящимся облаком
      bee.target = null;
      const emax = beeMaxEnergy(def);
      bee.energy = Math.min(emax, bee.energy + emax * dt / 12);
      const ang = bee.wobble + time * 0.6;
      const tx = player.x + Math.cos(ang) * 64;
      const ty = player.y + Math.sin(ang) * 46 - 20;
      const dx = tx - bee.x, dy = ty - bee.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const step = Math.min(speed * 1.15, d * 3);
        bee.x += (dx / d) * step * dt;
        bee.y += (dy / d) * step * dt;
      }
      if (bee.abilityTimer <= 0) {
        bee.abilityTimer = beeCd(bee);
        spawnAbilityTokens(bee, def, bee.x + (Math.random() - 0.5) * 40, bee.y + (Math.random() - 0.5) * 40);
      }
      return;
    }
    bee.energy -= dt * 3.5;
    if (bee.energy <= 0) {
      bee.state = 'home';
      bee.target = null;
      return;
    }
    if (!bee.target || bee.target.field !== pf.id || bee.target.pollen <= 0) {
      let best = null, bestD = Infinity;
      for (const fl of flowers) {
        if (fl.field !== pf.id || fl.pollen <= 0) continue;
        const d = (fl.x - bee.x) ** 2 + (fl.y - bee.y) ** 2;
        if (d < bestD) { bestD = d; best = fl; }
      }
      bee.target = best;
    }
    if (bee.target) {
      const t = bee.target;
      const dx = t.x - bee.x, dy = t.y - bee.y;
      const d = Math.hypot(dx, dy);
      if (d > 10) {
        bee.x += (dx / d) * speed * dt;
        bee.y += (dy / d) * speed * dt;
      } else {
        bee.gatherTimer -= dt;
        if (bee.gatherTimer <= 0) {
          bee.gatherTimer = 0.4;
          let amount = beeGather(bee) * flowerBoost(t.color);
          const got = addPollen(Math.min(amount, t.pollen), t.color, t.x, t.y);
          t.pollen -= got;
          if (def.passive && def.passive.kind === 'bubble' && Math.random() < def.passive.chance * (bee.gifted ? 1.5 : 1)) {
            bubbles.push({ x: t.x, y: t.y, ttl: 8, t: 0 });
          }
          if (def.passive && def.passive.kind === 'fuzzy_coat' && Math.random() < def.passive.chance) {
            pollinateFlowers(bee.x, bee.y, bee.gifted ? 9 : 5);
          }
          if (bee.abilityTimer <= 0) {
            bee.abilityTimer = beeCd(bee);
            spawnAbilityTokens(bee, def, bee.x + (Math.random() - 0.5) * 40, bee.y + (Math.random() - 0.5) * 40);
          }
        }
      }
    } else {
      // в поле нет пыльцы — держимся рядом с игроком
      const dx = player.x - bee.x, dy = player.y - bee.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 90) { bee.x += (dx / d) * speed * dt; bee.y += (dy / d) * speed * dt; }
    }
  } else if (bee.state === 'link') {
    // ссылка конвертации из медовой метки: пчела конвертирует пыльцу ПРЯМО НА ПОЛЕ, не летя в улей
    bee.linkT = (bee.linkT || 1.2) - dt;
    const pdx = player.x - bee.x, pdy = player.y - bee.y;
    const pd = Math.hypot(pdx, pdy);
    if (pd > 110) { bee.x += (pdx / pd) * speed * 1.2 * dt; bee.y += (pdy / pd) * speed * 1.2 * dt; }
    if (bee.linkT <= 0) {
      const hs = honeyMarkStacks();
      const chunk = Math.min(state.pollen, Math.max(20, state.pollen * 0.3));
      if (chunk > 0) {
        state.pollen -= chunk;
        addHoney(chunk * honeyPerPollen() * (1 + 0.25 * hs));
        spawnParticles(bee.x, bee.y, '#ffb84d', 6);
        spawnParticles(player.x, player.y - 20, '#ffb84d', 3);
      }
      bee.state = 'gather';
      bee.target = null;
    }
  } else if (bee.state === 'home') {
    const dx = HIVE.x - bee.x, dy = HIVE.y - bee.y;
    const d = Math.hypot(dx, dy);
    if (d > 14) {
      bee.x += (dx / d) * speed * 1.4 * dt;
      bee.y += (dy / d) * speed * 1.4 * dt;
    } else {
      const emax = beeMaxEnergy(def);
      bee.energy = Math.min(emax, bee.energy + emax * dt / 1.5);
      if (bee.energy >= emax) { bee.state = 'gather'; bee.target = null; }
    }
  }
}

// ---------------- Обновление мобов ----------------
function updateMob(m, dt) {
  const k = MOB_KINDS[m.kind];
  if (m.dead) {
    m.respawn -= dt;
    if (m.respawn <= 0) {
      const f = FIELDS.find(ff => ff.id === m.field);
      const fresh = makeMob(m.kind, f);
      Object.assign(m, fresh);
    }
    return;
  }
  m.hitFlash = Math.max(0, m.hitFlash - dt);
  m.wander += (Math.random() - 0.5) * dt * 4;
  const f = FIELDS.find(ff => ff.id === m.field);
  let tx = m.x + Math.cos(m.wander) * 60;
  let ty = m.y + Math.sin(m.wander) * 60;
  // агр на игрока в поле
  const dxp = player.x - m.x, dyp = player.y - m.y;
  const dp = Math.hypot(dxp, dyp);
  if (dp < 160 && state.fields[f.id]) { tx = player.x; ty = player.y; }
  const dx = tx - m.x, dy = ty - m.y;
  const d = Math.hypot(dx, dy) || 1;
  m.x += (dx / d) * k.speed * dt;
  m.y += (dy / d) * k.speed * dt;
  m.dir = dx > 0 ? 1 : -1;
  m.x = Math.max(f.x + 10, Math.min(f.x + FW(f) - 10, m.x));
  m.y = Math.max(f.y + 10, Math.min(f.y + FH(f) - 10, m.y));
}

// ---------------- Королевский жук (босс с амулетом) ----------------
function bossMaxHp() { return 25000 + 7500 * (state.beetleKills || 0); }

function initBoss() {
  boss = { x: KING_BEETLE.x, y: KING_BEETLE.y, hp: bossMaxHp(), dead: false, respawn: 0, hitFlash: 0, wander: Math.random() * 6, dir: 1 };
}

function updateBoss(dt) {
  if (!boss) return;
  boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  if (boss.dead) {
    boss.respawn -= dt;
    if (boss.respawn <= 0) {
      Object.assign(boss, { hp: bossMaxHp(), dead: false, x: KING_BEETLE.x, y: KING_BEETLE.y });
      msg('Королевский жук вернулся в логово!');
    }
    return;
  }
  boss.wander += (Math.random() - 0.5) * dt * 3;
  let tx = boss.x + Math.cos(boss.wander) * 40;
  let ty = boss.y + Math.sin(boss.wander) * 40;
  const dxp = player.x - boss.x, dyp = player.y - boss.y;
  const dp = Math.hypot(dxp, dyp);
  if (dp < 220) { tx = player.x; ty = player.y; }
  const dx = tx - boss.x, dy = ty - boss.y;
  const d = Math.hypot(dx, dy) || 1;
  const sp = dp < 220 ? 55 : 20;
  boss.x += (dx / d) * sp * dt;
  boss.y += (dy / d) * sp * dt;
  boss.dir = dx > 0 ? 1 : -1;
  boss.x = Math.max(KING_BEETLE.x - 200, Math.min(KING_BEETLE.x + 200, boss.x));
  boss.y = Math.max(KING_BEETLE.y - 200, Math.min(KING_BEETLE.y + 200, boss.y));
}

function killBoss() {
  boss.dead = true;
  boss.respawn = 240;
  const reward = 2000000 + 500000 * (state.beetleKills || 0);
  addHoney(reward);
  state.beetleKills = (state.beetleKills || 0) + 1;
  state.stats.mobsSlain++;
  spawnParticles(boss.x, boss.y, '#7a3fb0', 26);
  msg('Королевский жук повержен! +' + fmt(reward) + ' мёда');
  // шанс амулета 1/7 (≈14%), как в оригинале; качество растёт с числом побед
  if (Math.random() < 1 / 7) {
    const a = rollAmulet('beetle');
    if (openAmuletCompare('beetle', a)) {
      msg('Жук оставил амулет! Сравните его со старым');
    }
  } else {
    msg('Жук не оставил амулета (шанс 1/7). Побед больше — амулет лучше!');
  }
  saveGame();
  renderShop();
}

// ---------------- Космос (локация покупки Лунных и Звёздных амулетов) ----------------
function initSpaceStars() {
  spaceStars = [];
  for (let i = 0; i < 130; i++) {
    spaceStars.push({ x: Math.random() * 960, y: Math.random() * 600, r: 0.5 + Math.random() * 1.6, tw: Math.random() * Math.PI * 2 });
  }
}

function enterSpace(kind) {
  spaceMode = kind;
  spacePlayer = { x: 480, y: 490 };
  closePanels();
  msg(AMULET_KINDS[kind].spaceName + ' переносит тебя в космос...');
}

function exitSpace() {
  spaceMode = null;
  msg('Ты возвращаешься на землю');
}

function buyAmulet(kind, tierId) {
  const tier = AMULET_TIERS.find(t => t.id === tierId);
  const price = amuletPrice(tierId, kind);
  if (state.honey < price) { msg('Не хватает мёда на ' + tier.name.toLowerCase() + ' амулет (нужно ' + fmt(price) + ')!'); return false; }
  if (pendingAmulet) { msg('Сначала решите судьбу предыдущего амулета!'); return false; }
  state.honey -= price;
  const a = rollAmulet(kind, tierId);
  openAmuletCompare(kind, a);
  saveGame();
  return true;
}

function spacePedestalPos(i) { return { x: 130 + i * 175, y: 250 }; }

/* [IC] функция временно отключена
function useInstantConverter(c) {
  if (state.pollen <= 0) return false;
  if (state.bees.length < c.bees) { msg('Нужно ' + c.bees + ' пчёл в улье'); return false; }
  if (state.ic[c.id] > 0) { msg('Конвертер перезаряжается: ' + Math.ceil(state.ic[c.id]) + 'с'); return false; }
  const converted = state.pollen;
  addHoney(converted);
  state.pollen = 0;
  state.ic[c.id] = IC_COOLDOWN;
  msg('Мгновенная конвертация: +' + fmt(converted) + ' мёда');
  spawnParticles(c.x, c.y - 20, '#ffb84d', 14);
  saveGame();
  return true;
}
*/

// ---------------- Поливалки и пузыри: логика ----------------

function updateSprinklers(dt) {
  if (state.sprinkler === 'none' || state.placedSprinklers.length === 0) return;
  const def = SPRINKLERS.find(s => s.id === state.sprinkler);
  for (const sp of state.placedSprinklers) {
    sp.timer -= dt;
    if (sp.timer > 0) continue;
    sp.timer = def.rate;
    for (const fl of flowers) {
      if (fl.field !== sp.field) continue;
      const dx = fl.x - sp.x, dy = fl.y - sp.y;
      if (dx * dx + dy * dy > def.radius * def.radius) continue;
      if (fl.pollen < fl.max) {
        fl.pollen = Math.min(fl.max, fl.pollen + fl.max * def.power);
        if (Math.random() < 0.3) spawnParticles(fl.x, fl.y, '#8ecfff', 1);
      }
    }
  }
}

function toggleSprinkler() {
  if (state.sprinkler === 'none') { msg('У вас нет поливалки — купите в магазине (B)'); return; }
  const near = state.placedSprinklers.find(sp => Math.hypot(sp.x - player.x, sp.y - player.y) < 60);
  if (near) {
    state.placedSprinklers = state.placedSprinklers.filter(s => s !== near);
    msg('Поливалка поднята');
    return;
  }
  const def = SPRINKLERS.find(s => s.id === state.sprinkler);
  if (state.placedSprinklers.length >= def.count) { msg('Лимит поливалок этого тира: ' + def.count); return; }
  const pf = playerField();
  if (!pf) { msg('Встаньте на поле, чтобы поставить поливалку'); return; }
  state.placedSprinklers.push({ field: pf.id, x: player.x, y: player.y, timer: 0 });
  msg('Поливалка установлена: ' + pf.name);
}

// ---------------- Мишани Точной пчелы и лягушка Головастика ----------------

function updateTargets(dt) {
  const hasGiftedPrecise = state.bees.some(b => b.id === 'precise' && b.gifted);
  for (let i = targets.length - 1; i >= 0; i--) {
    const m = targets[i];
    m.t += dt;
    if (!m.hit && Math.hypot(player.x - m.x, player.y - m.y) < 28) {
      m.hit = true;
      let n = 0;
      for (const fl of flowers) {
        if (n >= 29) break;
        const dx = fl.x - m.x, dy = fl.y - m.y;
        if (dx * dx + dy * dy > 110 * 110) continue;
        const f = FIELDS.find(ff => ff.id === fl.field);
        if (!state.fields[f.id]) continue;
        if (fl.pollen <= 0) continue;
        n++;
        const amount = Math.max(1, Math.floor(fl.pollen * 0.5)) * flowerBoost(fl.color);
        const got = addPollen(Math.min(amount, fl.pollen), fl.color, fl.x, fl.y);
        fl.pollen -= got;
      }
      spawnParticles(m.x, m.y, '#c86bff', 10);
      spawnToken('focus', m.x, m.y);
      const allHit = targets.every(t2 => t2.hit);
      if (allHit) {
        addBuff('precision');
        msg('Точность! Все мишени поражены ×' + buffStacks('precision'));
      } else if (m.far && hasGiftedPrecise) {
        addBuff('precise_mark');
        msg('Точная метка ×' + buffStacks('precise_mark') + ' (+7% к шансу крита)');
      }
      continue;
    }
    if (m.t >= m.ttl) {
      if (!m.hit) spawnToken('red_boost', m.x, m.y);
      targets.splice(i, 1);
    }
  }
}

function updateFrogs(dt) {
  for (let i = frogs.length - 1; i >= 0; i--) {
    const f = frogs[i];
    f.t += dt;
    f.ttl -= dt;
    f.tongue = Math.max(0, f.tongue - dt);
    if (f.ttl <= 0) { frogs.splice(i, 1); continue; }

    f.hopT += dt;
    if (f.hopT >= f.hopDur) {
      f.hopT = 0;
      f.fx = f.tx; f.fy = f.ty;
      f.tx = f.x; f.ty = f.y;
      const pf = playerField();
      const pool = pf ? flowers.filter(fl => fl.field === pf.id) : flowers;
      if (pool.length && Math.random() < 0.8) {
        const fl = pool[Math.floor(Math.random() * pool.length)];
        f.tx = fl.x; f.ty = fl.y;
      } else {
        f.tx = f.x + (Math.random() * 2 - 1) * 120;
        f.ty = f.y + (Math.random() * 2 - 1) * 90;
      }
      const chance = f.gifted ? 0.35 : 0.25;
      if (Math.random() < chance) bubbles.push({ x: f.tx, y: f.ty, ttl: 8, t: 0 });
    }
    const k = Math.min(1, f.hopT / f.hopDur);
    f.x = f.fx + (f.tx - f.fx) * k;
    f.y = f.fy + (f.ty - f.fy) * k;

    f.actT -= dt;
    if (f.actT <= 0) {
      f.actT = 1.2;
      let best = null, bd = 100 * 100;
      for (const tk of tokens) {
        const d = (tk.x - f.x) * (tk.x - f.x) + (tk.y - f.y) * (tk.y - f.y);
        if (d < bd) { bd = d; best = tk; }
      }
      if (best) {
        f.tongue = 0.35;
        f.tongueTarget = { x: best.x, y: best.y };
        tokens.splice(tokens.indexOf(best), 1);
        applyToken(best);
      } else {
        for (const m of mobs) {
          if (m.dead) continue;
          const dx = m.x - f.x, dy = m.y - f.y;
          if (dx * dx + dy * dy < 90 * 90) {
            m.hp -= f.gifted ? 18 : 12;
            m.hitFlash = 0.15;
            f.tongue = 0.35;
            f.tongueTarget = { x: m.x, y: m.y };
            if (m.hp <= 0) killMob(m);
            break;
          }
        }
      }
    }
  }
}

// ---------------- Метки (пыльцевая и медовая) ----------------

function pollenMarkStacks() {
  let n = 0;
  for (const m of marks) {
    if (m.kind !== 'pollen') continue;
    if (Math.hypot(player.x - m.x, player.y - m.y) < m.r) n++;
  }
  return Math.min(3, n);
}

function honeyMarkStacks() {
  let n = 0;
  for (const m of marks) {
    if (m.kind !== 'honey') continue;
    if (Math.hypot(player.x - m.x, player.y - m.y) < m.r) n++;
  }
  return Math.min(3, n);
}

function updateMarks(dt) {
  for (let i = marks.length - 1; i >= 0; i--) {
    marks[i].ttl -= dt;
    marks[i].t += dt;
    if (marks[i].ttl <= 0) marks.splice(i, 1);
  }

  // стоя в медовой метке: 2 ссылки конвертации за стак (до 6) —
  // пчёлы улетают к улью и конвертируют пыльцу из сумки прямо в поле
  const hs = honeyMarkStacks();
  const links = Math.min(6, 2 * hs);
  if (links > 0 && state.pollen > 0 && state.bees.length > 0) {
    markLinkTimer -= dt;
    if (markLinkTimer <= 0) {
      markLinkTimer = 0.8;
      let linked = 0;
      for (const b of state.bees) if (b.state === 'link') linked++;
      let guard = 0;
      while (linked < links && guard++ < 24) {
        const bee = state.bees[markLinkIdx++ % state.bees.length];
        if (!bee) break;
        if (bee.state === 'gather' || bee.state === 'idle') { bee.state = 'link'; bee.target = null; bee.linkT = 1.2 + Math.random() * 0.6; linked++; }
      }
    }
  }
}

// ---------------- Пушистая пчела: пуховые бомбочки, дымка, Fuzzy Coat ----------------

function pollinateFlowers(x, y, count) {
  let n = 0;
  for (const fl of flowers) {
    if (n >= count) break;
    const dx = fl.x - x, dy = fl.y - y;
    if (dx * dx + dy * dy > 120 * 120) continue;
    if (fl.pollen >= fl.max) continue;
    fl.pollen = fl.max;
    n++;
    spawnParticles(fl.x, fl.y, '#fff6c9', 3);
  }
  return n;
}

function updateFuzzBombs(dt) {
  for (let i = fuzzBombs.length - 1; i >= 0; i--) {
    const b = fuzzBombs[i];
    b.t += dt;
    b.ttl -= dt;
    if (b.ttl <= 0) { fuzzBombs.splice(i, 1); continue; }
    // кружение: бомбочки плавно заворачивают к игроку, как в оригинале
    b.phase += dt * 3;
    const desired = Math.atan2(player.y - b.y, player.x - b.x) + Math.sin(b.phase) * 0.6;
    let a = Math.atan2(b.vy, b.vx);
    let diff = desired - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    a += Math.max(-3 * dt, Math.min(3 * dt, diff));
    const sp = Math.hypot(b.vx, b.vy);
    b.vx = Math.cos(a) * sp;
    b.vy = Math.sin(a) * sp;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // пуховая бомбочка лопает пузыри
    for (let j = bubbles.length - 1; j >= 0; j--) {
      const bub = bubbles[j];
      if (Math.hypot(bub.x - b.x, bub.y - b.y) < 24) {
        popBubble(bub);
        bubbles.splice(j, 1);
      }
    }

    // касание игрока: сбор с 29 цветков + поллинация + Bomb Combo
    if (Math.hypot(player.x - b.x, player.y - b.y) < 26) {
      const combo = 1 + 0.1 * buffStacks('bomb_combo');
      let n = 0;
      for (const fl of flowers) {
        if (n >= 29) break;
        const dx = fl.x - b.x, dy = fl.y - b.y;
        if (dx * dx + dy * dy > 110 * 110) continue;
        const f = FIELDS.find(ff => ff.id === fl.field);
        if (!state.fields[f.id]) continue;
        if (fl.pollen <= 0) { continue; }
        n++;
        const amount = Math.max(1, Math.floor(fl.pollen * 0.5)) * flowerBoost(fl.color) * combo;
        const got = addPollen(Math.min(amount, fl.pollen), fl.color, fl.x, fl.y);
        fl.pollen -= got;
      }
      pollinateFlowers(b.x, b.y, 5);
      addBuff('bomb_combo');
      spawnParticles(b.x, b.y, '#f4f4f4', 10);
      msg('Пуховая бомбочка! Сбор + поллинация, Bomb Combo ×' + buffStacks('bomb_combo'));
      fuzzBombs.splice(i, 1);
    }
  }
}

function updateHazes(dt) {
  for (let i = hazes.length - 1; i >= 0; i--) {
    const h = hazes[i];
    h.t += dt;
    h.ttl -= dt;
    if (h.ttl <= 0) { hazes.splice(i, 1); continue; }
    h.tick -= dt;
    if (h.tick <= 0) {
      h.tick = 1;
      // дымка опыляет до 30 случайных цветков в радиусе
      const inHaze = flowers.filter(fl => {
        const dx = fl.x - h.x, dy = fl.y - h.y;
        return dx * dx + dy * dy <= h.r * h.r && fl.pollen < fl.max;
      });
      for (let k = 0; k < 30 && inHaze.length > 0; k++) {
        const fl = inHaze.splice(Math.floor(Math.random() * inHaze.length), 1)[0];
        fl.pollen = fl.max;
      }
      // бомбовые токены внутри дымки срабатывают автоматически
      for (let j = tokens.length - 1; j >= 0; j--) {
        const tk = tokens[j];
        if (tk.type !== 'bomb' && tk.type !== 'big_bomb' && tk.type !== 'red_bomb' && tk.type !== 'blue_bomb') continue;
        const dx = tk.x - h.x, dy = tk.y - h.y;
        if (dx * dx + dy * dy > h.r * h.r) continue;
        applyToken(tk);
        tokens.splice(j, 1);
      }
    }
  }
}

// ---------------- Вектор: триангуляция ----------------

function pointInTriangle(px, py, t) {
  const s1 = (t.x2 - t.x1) * (py - t.y1) - (t.y2 - t.y1) * (px - t.x1);
  const s2 = (t.x3 - t.x2) * (py - t.y2) - (t.y3 - t.y2) * (px - t.x2);
  const s3 = (t.x1 - t.x3) * (py - t.y3) - (t.y1 - t.y3) * (px - t.x3);
  const neg = (s1 < 0) || (s2 < 0) || (s3 < 0);
  const pos = (s1 > 0) || (s2 > 0) || (s3 > 0);
  return !(neg && pos);
}

function updateTriangles(dt) {
  for (let i = triangles.length - 1; i >= 0; i--) {
    const t = triangles[i];
    t.t += dt;
    if (t.t < t.ttl) continue;
    triangles.splice(i, 1);

    // собираем токены внутри треугольника
    for (let j = tokens.length - 1; j >= 0; j--) {
      const tk = tokens[j];
      if (pointInTriangle(tk.x, tk.y, t)) {
        applyToken(tk);
        tokens.splice(j, 1);
      }
    }

    // метки внутри усиливают сбор: +50% за метку; пыльцевая — ×2 белому; медовая — 50% мгновенной конвертации
    const marksIn = marks.filter(m => pointInTriangle(m.x, m.y, t));
    const markMult = 1 + 0.5 * marksIn.length;
    const hasPollenMark = marksIn.some(m => m.kind === 'pollen');
    const hasHoneyMark = marksIn.some(m => m.kind === 'honey');

    let total = 0, instant = 0;
    for (const fl of flowers) {
      if (fl.pollen <= 0) continue;
      if (!pointInTriangle(fl.x, fl.y, t)) continue;
      const f = FIELDS.find(ff => ff.id === fl.field);
      if (!state.fields[f.id]) continue;
      let amount = 10 * flowerBoost(fl.color) * markMult;
      if (hasPollenMark && fl.color === 'white') amount *= 2;
      const got = Math.min(amount, fl.pollen);
      fl.pollen -= got;
      if (hasHoneyMark) {
        const half = got * 0.5;
        addHoney(half * honeyPerPollen());
        instant += half;
        total += got - half;
        state.pollen = Math.min(getBag().cap, state.pollen + (got - half));
      } else {
        total += got;
        state.pollen = Math.min(getBag().cap, state.pollen + got);
      }
      spawnParticles(fl.x, fl.y, '#c8b4ff', 2);
    }
    state.stats.pollenTotal += total + instant;
    if (total + instant > 0) {
      msg('Триангуляция: +' + fmt(total) + ' пыльцы' + (instant > 0 ? ' (+' + fmt(instant) + ' мёда мгновенно)' : '') + (marksIn.length ? ' · метки ×' + marksIn.length : ''));
      spawnParticles((t.x1 + t.x2 + t.x3) / 3, (t.y1 + t.y2 + t.y3) / 3, '#c8b4ff', 14);
    }
  }
}

// ---------------- Шарики Пловчихи ----------------

function updateBalloons(dt) {
  for (let i = balloons.length - 1; i >= 0; i--) {
    const b = balloons[i];
    b.t += dt;
    if (b.state === 'float') {
      b.ttl -= dt;
      if (b.ttl <= 0) { b.state = 'return'; continue; }

      // плавное покачивание и дрейф над полем
      b.x += Math.sin(b.t * 0.7) * 14 * dt;
      b.y += Math.cos(b.t * 0.9) * 10 * dt;

      // сбор пыльцы с цветов под шариком — пыльца идёт в шар, а не в сумку
      b.gatherT -= dt;
      if (b.gatherT <= 0) {
        b.gatherT = 0.5;
        let n = 0;
        for (const fl of flowers) {
          if (n >= 12) break;
          const dx = fl.x - b.x, dy = fl.y - b.y;
          if (dx * dx + dy * dy > 90 * 90) continue;
          const f = FIELDS.find(ff => ff.id === fl.field);
          if (!state.fields[f.id]) continue;
          if (fl.pollen <= 0) continue;
          n++;
          let amount = 5 * flowerBoost(fl.color);
          if (fl.color === 'blue') amount *= 1.2;
          const got = Math.min(amount, fl.pollen, b.cap - b.pollen);
          fl.pollen -= got;
          b.pollen += got;
          spawnParticles(fl.x, fl.y, fl.color === 'red' ? '#ff8a8a' : fl.color === 'blue' ? '#8ac6ff' : '#fff6c9', 1);
        }
      }

      // аура шарика: стоя под ним игрок получает стаки (+1% пыльцы и +1% мёда с токенов за стак, до 10)
      b.auraT -= dt;
      if (b.auraT <= 0) {
        const d = Math.hypot(player.x - b.x, player.y - b.y);
        if (d < 60) {
          addBuff('balloon_aura');
          b.auraT = 0.6;
        }
      }

      if (b.pollen >= b.cap) { b.state = 'return'; msg(b.gold ? 'Золотой шар полон — летит в улей!' : 'Шар полон — летит в улей!'); }
    } else {
      // возврат в улей и конвертация
      const dx = HIVE.x - b.x, dy = HIVE.y - 30 - b.y;
      const d = Math.hypot(dx, dy);
      const sp = 240 * dt;
      if (d <= sp + 34) {
        // долетели (учитываем размер шага, чтобы не проскочить улей при большом dt)
        const honey = b.pollen * honeyPerPollen() * (b.gold ? 1.5 : 1);
        addHoney(honey);
        spawnParticles(HIVE.x, HIVE.y - 20, b.gold ? '#ffd94d' : '#8ac6ff', 12);
        msg((b.gold ? 'Золотой шар' : 'Шар') + ' конвертирован: +' + fmt(honey) + ' мёда');
        balloons.splice(i, 1);
        continue;
      }
      b.x += (dx / d) * sp;
      b.y += (dy / d) * sp;
    }
  }
}

function popBubble(b) {
  let n = 0;
  for (const fl of flowers) {
    if (n >= 29) break;
    const dx = fl.x - b.x, dy = fl.y - b.y;
    if (dx * dx + dy * dy > 150 * 150) continue;
    const f = FIELDS.find(ff => ff.id === fl.field);
    if (!state.fields[f.id]) continue;
    n++;
    addPollen(8 + state.stats.pollenTotal * 0.00002, fl.color, fl.x, fl.y);
    fl.pollen = fl.max;
  }
  spawnParticles(b.x, b.y, '#bfe8ff', 10);
  msg('Пузырь лопнул: цветы вокруг восстановлены!');
}

// ---------------- Главный апдейт ----------------
function update(dt) {
  time += dt;

  // игрок
  let ix = 0, iy = 0;
  if (keys['w'] || keys['arrowup']) iy -= 1;
  if (keys['s'] || keys['arrowdown']) iy += 1;
  if (keys['a'] || keys['arrowleft']) ix -= 1;
  if (keys['d'] || keys['arrowright']) ix += 1;
  if (touchMove.active) { ix = touchMove.x; iy = touchMove.y; }
  const hs = buffStacks('haste');
  const sp = 190 * getBoots().speed * (hs ? 1.3 + 0.1 * hs : 1) * amuletMult('speed');
  if (spaceMode) {
    // космос: движение и покупка амулетов
    if (ix || iy) {
      const l = Math.hypot(ix, iy);
      spacePlayer.x += (ix / l) * 150 * dt;
      spacePlayer.y += (iy / l) * 150 * dt;
      player.dir = ix !== 0 ? Math.sign(ix) : player.dir;
      player.anim += dt * 10;
    }
    spacePlayer.x = Math.max(40, Math.min(920, spacePlayer.x));
    spacePlayer.y = Math.max(120, Math.min(570, spacePlayer.y));
    if (keys['e'] && !pendingAmulet) {
      if (Math.hypot(spacePlayer.x - 480, spacePlayer.y - 545) < 75) {
        exitSpace();
        keys['e'] = false;
      } else {
        for (let i = 0; i < AMULET_TIERS.length; i++) {
          const pp = spacePedestalPos(i);
          if (Math.hypot(spacePlayer.x - pp.x, spacePlayer.y - pp.y) < 80) {
            buyAmulet(spaceMode, AMULET_TIERS[i].id);
            keys['e'] = false;
            break;
          }
        }
      }
    }
  } else if (ix || iy) {
    const l = Math.hypot(ix, iy);
    player.x += (ix / l) * sp * dt;
    player.y += (iy / l) * sp * dt;
    player.dir = ix !== 0 ? Math.sign(ix) : player.dir;
    player.anim += dt * 10;
  }
  if (!spaceMode) {
    player.x = Math.max(10, Math.min(WORLD.w - 10, player.x));
    player.y = Math.max(10, Math.min(WORLD.h - 10, player.y));
  }

  // бафы
  for (const k of Object.keys(state.buffs)) {
    const b = state.buffs[k];
    b.t -= dt;
    if (b.t <= 0) delete state.buffs[k];
  }

  // сбор
  state.cdTimer -= dt;
  const gathering = (keys[' '] || mouse.down || touchGather) && !spaceMode;
  if (gathering && state.cdTimer <= 0) {
    state.cdTimer = getTool().cd;
    toolHit();
  }

  // конвертация
  // [IC] for (const id in state.ic) state.ic[id] = Math.max(0, state.ic[id] - dt);
  const dHive = Math.hypot(player.x - HIVE.x, player.y - HIVE.y);
  if (!spaceMode && dHive < 80 && state.pollen > 0 && keys['e']) {
    const converted = Math.floor(state.pollen * honeyPerPollen());
    addHoney(converted);
    state.pollen = 0;
    msg('Конвертировано: +' + fmt(converted) + ' мёда' + (honeyPerPollen() > 1 ? ' (×' + honeyPerPollen().toFixed(2) + ')' : ''));
    spawnParticles(HIVE.x, HIVE.y - 20, '#ffb84d', 12);
    keys['e'] = false;
  }
  /* [IC]
  if (keys['e'] && dHive >= 80) {
    const conv = INSTANT_CONVERTERS.find(c => Math.hypot(player.x - c.x, player.y - c.y) < 70);
    if (conv && useInstantConverter(conv)) keys['e'] = false;
  }
  */

  // Полярный медведь — разговор по E
  const dBear = Math.hypot(player.x - POLAR_BEAR.x, player.y - POLAR_BEAR.y);
  if (!spaceMode && dBear < 90 && keys['e']) {
    togglePanel('quests-panel');
    msg('Полярный медведь: ' + (state.polarQuest
      ? '«' + state.polarQuest.name + '» — ' + fmt(Math.min(state.stats[state.polarQuest.key] || 0, state.polarQuest.need)) + '/' + fmt(state.polarQuest.need)
      : 'Приходи ещё — задания бесконечны!'));
    keys['e'] = false;
  }

  // пчёлы
  for (const bee of state.bees) updateBee(bee, dt);

  // мобы
  for (const m of mobs) updateMob(m, dt);

  // босс
  updateBoss(dt);

  // порталы в космос (E рядом)
  if (!spaceMode && keys['e']) {
    if (Math.hypot(player.x - MOON_GEN.x, player.y - MOON_GEN.y) < 80) { enterSpace('moon'); keys['e'] = false; }
    else if (Math.hypot(player.x - STAR_ALTAR.x, player.y - STAR_ALTAR.y) < 80) { enterSpace('star'); keys['e'] = false; }
  }

  // цветочный реген
  for (const fl of flowers) {
    fl.sway += dt * 2;
    if (fl.pollen < fl.max) fl.pollen = Math.min(fl.max, fl.pollen + fl.regen * dt);
  }

  // поливалки
  updateSprinklers(dt);

  // пузыри
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.ttl -= dt;
    b.t += dt;
    const dxp = player.x - b.x, dyp = player.y - b.y;
    if (dxp * dxp + dyp * dyp < 32 * 32) {
      popBubble(b);
      bubbles.splice(i, 1);
      continue;
    }
    if (b.ttl <= 0) bubbles.splice(i, 1);
  }

  // мишени Точной пчелы
  updateTargets(dt);

  // лягушки Головастика
  updateFrogs(dt);

  // шарики Пловчихи
  updateBalloons(dt);

  // метки (пыльцевые и медовые зоны)
  updateMarks(dt);

  // пуховые бомбочки, дымка, триангуляция
  updateFuzzBombs(dt);
  updateHazes(dt);
  updateTriangles(dt);

  // токены
  for (let i = tokens.length - 1; i >= 0; i--) {
    const tk = tokens[i];
    tk.ttl -= dt;
    tk.t += dt;
    if (tk.pull) {
      const dx = player.x - tk.x, dy = player.y - tk.y;
      const d = Math.hypot(dx, dy) || 1;
      tk.x += (dx / d) * 600 * dt;
      tk.y += (dy / d) * 600 * dt;
    }
    const dx = player.x - tk.x, dy = player.y - tk.y;
    if (dx * dx + dy * dy < 34 * 34) {
      applyToken(tk);
      tokens.splice(i, 1);
      continue;
    }
    if (tk.ttl <= 0) tokens.splice(i, 1);
  }

  // частицы
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.ttl -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 200 * dt;
    if (p.ttl <= 0) particles.splice(i, 1);
  }

  for (let i = messages.length - 1; i >= 0; i--) {
    messages[i].ttl -= dt;
    if (messages[i].ttl <= 0) messages.splice(i, 1);
  }

  // камера
  camera.x += (player.x - 480 - camera.x) * Math.min(1, dt * 5);
  camera.y += (player.y - 300 - camera.y) * Math.min(1, dt * 5);
  camera.x = Math.max(0, Math.min(WORLD.w - 960, camera.x));
  camera.y = Math.max(0, Math.min(WORLD.h - 600, camera.y));

  // автосейв
  saveTimer += dt;
  if (saveTimer > 5) { saveTimer = 0; saveGame(); }
}

// ---------------- Сохранение (3 слота) ----------------
const SLOT_COUNT = 3;
const LEGACY_SAVE_KEY = 'beeValleySaveV1';
let activeSlot = 1;

function slotKey(n) { return 'beeValleySaveV1_slot' + n; }

function snapshotData() {
  return {
    honey: state.honey, pollen: state.pollen,
    tool: state.tool, bag: state.bag, boots: state.boots, hat: state.hat,
    eggs: state.eggs,
    bees: state.bees.map(b => ({ id: b.id, gifted: b.gifted })),
    fields: state.fields,
    sprinkler: state.sprinkler,
    placedSprinklers: state.placedSprinklers,
    // [IC] ic: state.ic,
    quest: state.quest,
    stats: state.stats,
    hiveSlots: state.hiveSlots,
    polarPower: state.polarPower,
    polarQuestsDone: state.polarQuestsDone,
    polarQuest: state.polarQuest,
    amulets: state.amulets,
    beetleKills: state.beetleKills,
  };
}

function describeSave(s) {
  const bees = s.bees || [];
  const gifted = bees.filter(b => b.gifted).length;
  const fields = Object.values(s.fields || {}).filter(Boolean).length;
  const totalFields = FIELDS.length;
  const d = new Date(s.meta && s.meta.savedAt ? s.meta.savedAt : Date.now());
  const dd = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const amuletCount = Object.values(s.amulets || {}).filter(Boolean).length;
  return 'Мёд: ' + fmt(s.honey || 0) + ' · Пчёл: ' + bees.length + (gifted ? ' (' + gifted + '\u2605)' : '') + ' · Поля: ' + fields + '/' + totalFields + ' · Улей: ' + (s.hiveSlots || 25) + '/50' + ((s.polarPower || 0) > 0 ? ' · Поляр. мощь +' + (s.polarPower * 5) + '%' : '') + (amuletCount ? ' · Амулетов: ' + amuletCount : '') + ' · ' + dd;
}

function readSlot(n) {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(slotKey(n));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) { return null; }
}

function saveGame() {
  try {
    if (typeof localStorage === 'undefined') return;
    const data = snapshotData();
    data.meta = { savedAt: Date.now(), desc: describeSave(data) };
    localStorage.setItem(slotKey(activeSlot), JSON.stringify(data));
  } catch (e) { /* приватный режим — просто играем без сохранения */ }
}

function loadSlot(n) {
  const s = readSlot(n);
  activeSlot = n;
  if (!s) {
    state = newState();
    initFlowers();
    initMobs();
    return false;
  }
  const fresh = newState();
  state = Object.assign(fresh, s);
  state.stats = Object.assign(fresh.stats, s.stats || {});
  if (!state.polarQuest) newPolarQuest();
  state.buffs = {};
  initBoss();
  state.bees = (s.bees || []).map(b => newBee(b.id, b.gifted));
  initFlowers();
  initMobs();
  return true;
}

function switchSlot(n) {
  if (n === activeSlot) { msg('Этот слот уже активен'); return; }
  saveGame();
  const loaded = loadSlot(n);
  try { localStorage.setItem('beeValleyActiveSlot', String(n)); } catch (e) {}
  msg(loaded ? 'Загружен слот ' + n : 'Слот ' + n + ' пуст — начата новая игра');
  if (typeof document !== 'undefined') closePanels();
}

function deleteSlot(n) {
  try { if (typeof localStorage !== 'undefined') localStorage.removeItem(slotKey(n)); } catch (e) {}
  if (n === activeSlot) {
    state = newState();
    state.bees.push(newBee('basic', false));
    initFlowers();
    initMobs();
    msg('Слот ' + n + ' удалён — начата новая игра');
  } else {
    msg('Слот ' + n + ' удалён');
  }
}

function migrateLegacySave() {
  try {
    if (typeof localStorage === 'undefined') return;
    for (let i = 1; i <= SLOT_COUNT; i++) {
      if (localStorage.getItem(slotKey(i))) return; // слоты уже есть — миграция не нужна
    }
    const raw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    s.meta = { savedAt: Date.now(), desc: describeSave(s) };
    localStorage.setItem(slotKey(1), JSON.stringify(s));
  } catch (e) {}
}

function resetSave() {
  try { if (typeof localStorage !== 'undefined') localStorage.removeItem(slotKey(activeSlot)); } catch (e) {}
  state = newState();
  initFlowers();
  initMobs();
  msg('Новая игра начата (слот ' + activeSlot + ')!');
}

// ---------------- Вылупление ----------------
function rollBeeFromEgg(eggId) {
  const egg = EGGS.find(e => e.id === eggId);
  let roll = Math.random();
  let rarity = 'common';
  for (const r of ['mythic', 'legendary', 'epic', 'rare', 'common']) {
    if (egg.odds[r] && roll < egg.odds[r]) { rarity = r; break; }
    roll -= egg.odds[r] || 0;
  }
  const pool = Object.keys(BEES).filter(id => BEES[id].rarity === rarity);
  const id = pool[Math.floor(Math.random() * pool.length)];
  const gifted = Math.random() < 0.01;
  return { id, gifted };
}

function hatchEgg(eggId, free) {
  const egg = EGGS.find(e => e.id === eggId);
  if (state.bees.length >= (state.hiveSlots || 25)) { msg('В улье нет места! Купите слот в магазине (сейчас ' + state.bees.length + '/' + (state.hiveSlots || 25) + ')'); return false; }
  if (!free) {
    if (state.honey < egg.price) { msg('Не хватает мёда!'); return false; }
    state.honey -= egg.price;
  } else {
    if (!state.eggs[eggId] || state.eggs[eggId] <= 0) { msg('Нет такого яйца!'); return false; }
    state.eggs[eggId]--;
  }
  const res = rollBeeFromEgg(eggId);
  const bee = newBee(res.id, res.gifted);
  state.bees.push(bee);
  state.stats.beesHatched++;
  const def = BEES[res.id];
  msg('Вылупилась ' + def.name + (res.gifted ? ' (одарённая!)' : '') + '!');
  spawnParticles(HIVE.x, HIVE.y, RARITIES[def.rarity].hue, 14);
  saveGame();
  renderShop();
  return true;
}

function releaseBee(index) {
  if (state.bees.length <= 1) { msg('Нельзя отпустить последнюю пчелу!'); return; }
  const bee = state.bees[index];
  const def = BEES[bee.id];
  const refund = { common: 200, rare: 2000, epic: 15000, legendary: 100000, mythic: 600000 }[def.rarity];
  addHoney(refund);
  state.bees.splice(index, 1);
  msg(def.name + ' улетела. +' + fmt(refund) + ' мёда');
  saveGame();
  renderShop();
}

// ---------------- Поля: покупка ----------------
function buyField(fieldId) {
  const f = FIELDS.find(ff => ff.id === fieldId);
  if (state.fields[fieldId]) return;
  if (state.honey < f.cost) { msg('Не хватает мёда на поле «' + f.name + '»!'); return; }
  state.honey -= f.cost;
  state.fields[fieldId] = true;
  msg('Открыто поле «' + f.name + '»!');
  saveGame();
  renderShop();
}

// ---------------- Слоты улья (26–50) ----------------
const HIVE_SLOT_MAX = 50;
// цена слота n: 200 000 за 26-й и рост ×1,85 за каждый следующий (50-й ≈ 500 млрд мёда)
function HIVE_SLOT_COST(n) { return Math.round(200000 * Math.pow(1.85, n - 26)); }

function buyHiveSlot() {
  const cur = state.hiveSlots || 25;
  if (cur >= HIVE_SLOT_MAX) { msg('Улей уже расширен до максимума (50 слотов)!'); return false; }
  const cost = HIVE_SLOT_COST(cur + 1);
  if (state.honey < cost) { msg('Не хватает мёда на слот улья №' + (cur + 1) + ' (нужно ' + fmt(cost) + ')!'); return false; }
  state.honey -= cost;
  state.hiveSlots = cur + 1;
  msg('Улей расширен: слот №' + state.hiveSlots + ' из 50!');
  spawnParticles(HIVE.x, HIVE.y, '#ffcf4d', 14);
  saveGame();
  renderShop();
  return true;
}

// ---------------- Квесты ----------------
function questProgress(q) {
  const out = [];
  for (const key of Object.keys(q.req)) {
    const need = q.req[key];
    const have = state.stats[key] || 0;
    out.push({ key, need, have: Math.min(have, need), done: have >= need });
  }
  return out;
}

function checkQuests() {
  while (state.quest < QUESTS.length) {
    const q = QUESTS[state.quest];
    const prog = questProgress(q);
    if (!prog.every(p => p.done)) break;
    const r = q.reward;
    if (r.honey) addHoney(r.honey);
    if (r.egg) state.eggs[r.egg] = (state.eggs[r.egg] || 0) + 1;
    state.quest++;
    msg('Квест «' + q.name + '» выполнен! Награда получена');
    saveGame();
    renderQuests();
  }
}

// ---------------- Квесты Полярного медведя (повторяемые) ----------------
function polarPowerBonus() { return POLAR_POWER_STEP * (state.polarPower || 0); }

function newPolarQuest() {
  const t = POLAR_TYPES[Math.floor(Math.random() * POLAR_TYPES.length)];
  const mult = Math.pow(1.55, state.polarQuestsDone || 0);
  state.polarQuest = {
    key: t.key,
    name: t.name,
    need: Math.ceil(t.base * mult),
    reward: Math.round(t.rewardBase * mult),
  };
}

function checkPolarQuests() {
  const q = state.polarQuest;
  if (!q) return;
  if ((state.stats[q.key] || 0) < q.need) return;
  addHoney(q.reward);
  state.polarQuestsDone = (state.polarQuestsDone || 0) + 1;
  state.polarPower = (state.polarPower || 0) + 1;
  msg('Полярный медведь: задание выполнено! Полярная мощь +' + (state.polarPower * 5) + '% к энергии пчёл (навсегда), +' + fmt(q.reward) + ' мёда');
  spawnParticles(POLAR_BEAR.x, POLAR_BEAR.y - 30, '#cfe6ff', 16);
  newPolarQuest();
  saveGame();
  renderQuests();
}

// ---------------- Графика: тени, трава, декорации ----------------

function drawShadow(x, y, rx, ry, alpha) {
  ctx.fillStyle = 'rgba(15, 40, 15, ' + alpha + ')';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function makeGrassPattern() {
  const c = document.createElement('canvas');
  c.width = 220; c.height = 220;
  const g = c.getContext('2d');
  g.fillStyle = '#7fb75f';
  g.fillRect(0, 0, 220, 220);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(96,150,70,0.14)' : 'rgba(140,190,105,0.16)';
    g.beginPath();
    g.ellipse(Math.random() * 220, Math.random() * 220, 14 + Math.random() * 26, 10 + Math.random() * 18, Math.random() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 220, y = Math.random() * 220;
    const h = 3 + Math.random() * 5;
    const lean = (Math.random() - 0.5) * 3;
    g.strokeStyle = Math.random() < 0.5 ? 'rgba(70,120,50,0.5)' : 'rgba(160,205,120,0.45)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + lean, y - h * 0.6, x + lean * 2, y - h);
    g.stroke();
  }
  grassPattern = ctx.createPattern(c, 'repeat');
}

function nearPath(x, y, margin) {
  for (const path of PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, ay] = path[i], [bx, by] = path[i + 1];
      const dx = bx - ax, dy = by - ay;
      const len2 = dx * dx + dy * dy;
      let t = len2 ? ((x - ax) * dx + (y - ay) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      if (Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) < margin) return true;
    }
  }
  return false;
}

function zoneAt(x, y) {
  for (const z of ZONES) {
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
  }
  return null;
}

function initDecor() {
  decor = [];
  for (let i = 0; i < 620; i++) {
    const x = 30 + Math.random() * (WORLD.w - 60);
    const y = 30 + Math.random() * (WORLD.h - 60);
    let bad = false;
    for (const f of FIELDS) {
      if (x > f.x - 18 && x < f.x + FW(f) + 18 && y > f.y - 18 && y < f.y + FH(f) + 18) { bad = true; break; }
    }
    if (x > HIVE.x - 130 && x < HIVE.x + 130 && y > HIVE.y - 130 && y < HIVE.y + 130) bad = true;
    if (nearPath(x, y, 26)) bad = true;
    if (Math.hypot(x - POND.x, y - POND.y) < POND.rx + 30) bad = true;
    if (Math.hypot(x - POLAR_BEAR.x, y - POLAR_BEAR.y) < 70) bad = true;
    if (Math.hypot(x - MOON_GEN.x, y - MOON_GEN.y) < 70) bad = true;
    if (Math.hypot(x - STAR_ALTAR.x, y - STAR_ALTAR.y) < 70) bad = true;
    if (Math.hypot(x - KING_BEETLE.x, y - KING_BEETLE.y) < 110) bad = true;
    if (bad) continue;
    const z = zoneAt(x, y);
    const zid = z ? z.id : 'grass';
    const roll = Math.random();
    let type;
    if (zid === 'forest' || zid === 'grove') type = roll < 0.45 ? 'tree' : roll < 0.7 ? 'bush' : roll < 0.9 ? 'tuft' : 'dflower';
    else if (zid === 'peak') type = roll < 0.55 ? 'stone' : roll < 0.8 ? 'tuft' : 'bush';
    else if (zid === 'sand') type = roll < 0.5 ? 'tuft' : roll < 0.75 ? 'stone' : 'dflower';
    else if (zid === 'glade') type = roll < 0.35 ? 'mushroom' : roll < 0.65 ? 'tuft' : roll < 0.85 ? 'dflower' : 'stone';
    else type = roll < 0.42 ? 'tuft' : roll < 0.66 ? 'dflower' : roll < 0.86 ? 'stone' : roll < 0.95 ? 'bush' : 'tree';
    decor.push({ x, y, type, r: 0.7 + Math.random() * 0.7, seed: Math.random() * Math.PI * 2 });
  }
}

function drawDecor(d) {
  const r = d.r;
  if (d.type === 'tuft') {
    ctx.strokeStyle = 'rgba(52,105,45,0.85)';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(d.x + i * 3 * r, d.y);
      ctx.quadraticCurveTo(d.x + i * 5 * r, d.y - 6 * r, d.x + i * 6 * r, d.y - 10 * r);
      ctx.stroke();
    }
  } else if (d.type === 'dflower') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(d.seed + i * 2.1) * 6 * r, d.y + Math.sin(d.seed + i * 2.1) * 4 * r, 2.2 * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,214,90,0.95)';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 1.6 * r, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.type === 'stone') {
    drawShadow(d.x, d.y + 3 * r, 8 * r, 3 * r, 0.18);
    ctx.fillStyle = '#9aa3a8';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, 7 * r, 5 * r, d.seed, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(d.x - 2 * r, d.y - 2 * r, 3.5 * r, 2 * r, d.seed, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.type === 'mushroom') {
    drawShadow(d.x, d.y + 5 * r, 8 * r, 3 * r, 0.18);
    ctx.fillStyle = '#e8dfc8';
    ctx.fillRect(d.x - 2 * r, d.y - 6 * r, 4 * r, 7 * r);
    ctx.fillStyle = d.seed % 2 < 1 ? '#b57edc' : '#d06ae0';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y - 8 * r, 7 * r, 4.5 * r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(d.seed + i * 2.1) * 4 * r, d.y - 9 * r + Math.sin(d.seed + i * 2.1) * 2 * r, 1.2 * r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (d.type === 'tree') {
    drawShadow(d.x + 4, d.y + 26 * r, 20 * r, 7 * r, 0.22);
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 5 * r;
    ctx.beginPath();
    ctx.moveTo(d.x, d.y + 12 * r);
    ctx.quadraticCurveTo(d.x + 2, d.y - 4 * r, d.x + Math.sin(d.seed) * 3, d.y - 16 * r);
    ctx.stroke();
    const canopy = ['#4e8f3c', '#5da347', '#3f7c33'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = canopy[i % canopy.length];
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(d.seed + i * 1.7) * 9 * r, d.y - 20 * r + Math.sin(d.seed + i * 1.7) * 6 * r, 9 * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(190,235,150,0.4)';
    ctx.beginPath();
    ctx.arc(d.x - 4 * r, d.y - 24 * r, 5 * r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawShadow(d.x, d.y + 7 * r, 13 * r, 4.5 * r, 0.2);
    ctx.fillStyle = '#4f8a3d';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(d.seed + i * 2.1) * 7 * r, d.y + Math.sin(d.seed + i * 2.1) * 3 * r - 3 * r, 6.5 * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(150,205,110,0.5)';
    ctx.beginPath();
    ctx.arc(d.x - 2 * r, d.y - 6 * r, 3 * r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------- Отрисовка ----------------
let ctx = null;
let canvasEl = null;

function drawBeeSprite(x, y, bee, scale) {
  const def = BEES[bee.id];
  const bodyColor = def.color === 'red' ? '#ff7a6b' : def.color === 'blue' ? '#7ab5ff' : '#ffd94d';
  const s = scale || 1;
  const bob = Math.sin(time * 6 + bee.wobble) * 2 * s;
  drawShadow(x, y + 10 * s, 6 * s, 2.5 * s, 0.13);
  ctx.save();
  ctx.translate(x, y + bob);
  // крылья
  const wing = Math.sin(time * 40 + bee.wobble) * 0.6;
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.ellipse(-4 * s, -6 * s, 6 * s, 3.5 * s, -0.6 + wing, 0, Math.PI * 2);
  ctx.ellipse(4 * s, -6 * s, 6 * s, 3.5 * s, 0.6 - wing, 0, Math.PI * 2);
  ctx.fill();
  // тело
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // полоски
  ctx.fillStyle = 'rgba(60,40,10,0.75)';
  ctx.fillRect(-5 * s, -4 * s, 2 * s, 8 * s);
  ctx.fillRect(0, -5 * s, 2 * s, 10 * s);
  ctx.fillRect(4.5 * s, -3.5 * s, 1.5 * s, 7 * s);
  // gifted — золотой ореол
  if (bee.gifted) {
    ctx.strokeStyle = '#ffcf4d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 11 * s, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// космос: локация покупки Лунных и Звёздных амулетов
function drawSpace() {
  const W = 960, H = 600;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a0e2a');
  g.addColorStop(0.6, '#181243');
  g.addColorStop(1, '#241452');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // туманности
  for (const [nx, ny, nr, col] of [[220, 150, 130, 'rgba(120,80,220,0.14)'], [700, 220, 160, 'rgba(60,140,220,0.12)'], [480, 90, 100, 'rgba(220,80,180,0.10)']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(nx, ny, nr, nr * 0.55, 0.5, 0, Math.PI * 2); ctx.fill();
  }
  // звёзды
  for (const s of spaceStars) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(s.tw + time * 1.5));
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // планета-земля далеко снизу
  ctx.fillStyle = '#2d5a9e';
  ctx.beginPath(); ctx.arc(480, 760, 220, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4d8f4f';
  ctx.beginPath(); ctx.ellipse(420, 640, 60, 24, 0.4, 0, Math.PI * 2); ctx.ellipse(560, 660, 40, 16, -0.3, 0, Math.PI * 2); ctx.fill();

  // заголовок
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(AMULET_KINDS[spaceMode].spaceName + ' — выбери амулет (E)', 480, 42);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#a9b8e8';
  ctx.fillText('Цена растёт с тиром, статы случайные. Можно носить Лунный, Звёздный и Амулет жука одновременно', 480, 62);

  // пьедесталы с амулетами
  AMULET_TIERS.forEach((t, i) => {
    const pp = spacePedestalPos(i);
    const price = amuletPrice(t.id, spaceMode);
    const afford = state.honey >= price;
    const near = Math.hypot(spacePlayer.x - pp.x, spacePlayer.y - pp.y) < 80;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(pp.x - 34, pp.y + 16, 68, 60);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(pp.x - 34, pp.y + 16, 68, 8);
    // амулет
    const bob = Math.sin(time * 2 + i) * 5;
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(pp.x, pp.y - 24 + bob, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(pp.x - 7, pp.y - 31 + bob, 6, 9, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(pp.x, pp.y - 24 + bob, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(t.name, pp.x, pp.y + 100);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = afford ? '#7ee87e' : '#ff8a8a';
    ctx.fillText(fmt(price) + ' мёда', pp.x, pp.y + 116);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#cdd6ff';
    ctx.fillText(t.stats + ' стата · +' + t.min + '…' + t.max + '%', pp.x, pp.y + 130);
    if (near) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('E — получить', pp.x, pp.y - 56 + bob);
    }
  });

  // портал возврата
  const nearExit = Math.hypot(spacePlayer.x - 480, spacePlayer.y - 545) < 75;
  ctx.strokeStyle = nearExit ? '#ffd94d' : '#8fb0ff';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(480, 545, 60, 22, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(143,176,255,0.4)';
  ctx.beginPath(); ctx.ellipse(480, 545, 44, 15 + Math.sin(time * 3) * 3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('ВЕРНУТЬСЯ НА ЗЕМЛЮ (E)', 480, 585);

  // астронавт (игрок)
  const bob2 = Math.sin(player.anim) * 2;
  drawShadow(spacePlayer.x, spacePlayer.y + 14, 12, 5, 0.3);
  ctx.save();
  ctx.translate(spacePlayer.x, spacePlayer.y + bob2);
  ctx.fillStyle = '#e8ecf4';
  ctx.beginPath(); ctx.arc(0, -6, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-10, 4, 20, 12);
  ctx.fillStyle = '#22304a';
  ctx.beginPath(); ctx.ellipse(player.dir * 4, -8, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d2e2';
  ctx.fillRect(-16, -4, 5, 12);
  ctx.fillRect(11, -4, 5, 12);
  ctx.restore();

  // HUD: мёд и пыльца
  const bag = getBag();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(8, 8, 260, 50);
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Мёд: ' + fmt(state.honey), 16, 30);
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  ctx.fillText('Пыльца: ' + fmt(state.pollen) + ' / ' + fmt(bag.cap), 16, 48);
}

function render() {
  const W = 960, H = 600;
  if (spaceMode) { drawSpace(); return; }
  ctx.fillStyle = '#6da24f';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // трава с текстурой
  ctx.fillStyle = grassPattern || '#8fce6e';
  ctx.fillRect(camera.x - 20, camera.y - 20, W + 40, H + 40);

  // граница мира
  ctx.strokeStyle = 'rgba(40,70,30,0.55)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, WORLD.w - 10, WORLD.h - 10);

  // зоны местности
  for (const z of ZONES) {
    if (z.x > camera.x + W || z.x + z.w < camera.x || z.y > camera.y + H || z.y + z.h < camera.y) continue;
    ctx.fillStyle = z.tint;
    ctx.globalAlpha = 0.55;
    // рваные края вместо строгих прямоугольников
    ctx.beginPath();
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const wob = Math.sin(t * 9 + z.x * 0.01) * 26;
      const px = z.x + z.w * t, py = z.y + wob * 0.6;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const wob = Math.sin(t * 7 + z.y * 0.013) * 26;
      ctx.lineTo(z.x + z.w + wob * 0.6, z.y + z.h * t);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const wob = Math.sin(t * 8 + z.x * 0.017) * 26;
      ctx.lineTo(z.x + z.w * t, z.y + z.h + wob * 0.6);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const wob = Math.sin(t * 6 + z.y * 0.019) * 26;
      ctx.lineTo(z.x + wob * 0.6, z.y + z.h * t);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // пруд
  {
    const bob = Math.sin(time * 1.2) * 2;
    ctx.fillStyle = 'rgba(90,150,200,0.25)';
    ctx.beginPath();
    ctx.ellipse(POND.x + 4, POND.y + 6, POND.rx + 8, POND.ry + 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5f9ec4';
    ctx.beginPath();
    ctx.ellipse(POND.x, POND.y + bob, POND.rx, POND.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(POND.x - 22, POND.y - 14 + bob, 30, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const ph = time * 1.5 + i * 2.1;
      ctx.beginPath();
      ctx.ellipse(POND.x + Math.sin(ph) * 20, POND.y + Math.cos(ph * 0.8) * 12 + bob, 12 + (ph % 2) * 8, 5 + (ph % 2) * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#7fbf6a';
    ctx.beginPath();
    ctx.ellipse(POND.x + POND.rx - 12, POND.y + 18, 9, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // грунтовые дорожки (извилистые)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass === 0 ? '#cdb887' : '#e0cfa4';
    ctx.lineWidth = pass === 0 ? 26 : 18;
    for (const path of PATHS) {
      ctx.beginPath();
      for (let i = 0; i < path.length; i++) {
        const [px, py] = path[i];
        const wob = pass === 0 ? 0 : Math.sin(i * 2.7 + px * 0.01) * 4;
        i === 0 ? ctx.moveTo(px, py + wob) : ctx.lineTo(px, py + wob);
      }
      ctx.stroke();
    }
  }
  // крапинки на дорожках
  ctx.fillStyle = 'rgba(120,100,70,0.35)';
  for (const path of PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, ay] = path[i], [bx, by] = path[i + 1];
      const seg = Math.hypot(bx - ax, by - ay);
      for (let s = 0; s < seg / 22; s++) {
        const t = Math.random();
        ctx.beginPath();
        ctx.arc(ax + (bx - ax) * t + (Math.random() - 0.5) * 16, ay + (by - ay) * t + (Math.random() - 0.5) * 16, 1.6 + Math.random() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.lineCap = 'butt';

  // заборчик вокруг улья
  {
    const fx = HIVE.x - 120, fy = HIVE.y - 110, fw = 260, fh = 240;
    ctx.strokeStyle = '#8a6a3f';
    ctx.lineWidth = 5;
    const post = (px, py) => {
      ctx.fillStyle = '#9c7845';
      ctx.fillRect(px - 3, py - 14, 6, 20);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(px - 3, py + 2, 6, 4);
    };
    for (let px = fx; px <= fx + fw; px += 32) { post(px, fy); post(px, fy + fh); }
    for (let py = fy + 16; py < fy + fh; py += 32) { post(fx, py); post(fx + fw, py); }
    ctx.lineWidth = 4;
    for (let py = fy + 16; py < fy + fh; py += 32) {
      ctx.beginPath(); ctx.moveTo(fx, py); ctx.lineTo(fx + fw, py); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx, py); ctx.lineTo(fx, py + 16); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(fx, fy + fh - 8); ctx.lineTo(fx + 52, fy + fh - 8); ctx.stroke();
  }

  // декорации (только видимые)
  for (const d of decor) {
    if (d.x < camera.x - 60 || d.x > camera.x + W + 60 || d.y < camera.y - 60 || d.y > camera.y + H + 60) continue;
    drawDecor(d);
  }

  // поля
  for (const f of FIELDS) {
    const unlocked = !!state.fields[f.id];
    ctx.fillStyle = unlocked ? f.hue : '#7a9c62';
    ctx.globalAlpha = unlocked ? 1 : 0.55;
    ctx.fillRect(f.x, f.y, FW(f), FH(f));
    ctx.globalAlpha = 1;
    ctx.strokeStyle = unlocked ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(f.x, f.y, FW(f), FH(f));
    ctx.fillStyle = unlocked ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.6)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.name + (unlocked ? '' : ' — ' + fmt(f.cost) + ' мёда'), f.x + FW(f) / 2, f.y - 6);
  }

  // цветы
  for (const fl of flowers) {
    const f = FIELDS.find(ff => ff.id === fl.field);
    if (!state.fields[f.id]) continue;
    const fullness = fl.pollen / fl.max;
    const size = 5 + fullness * 5;
    const swayX = Math.sin(fl.sway) * 1.5;
    const col = fl.color === 'red' ? '#ff6b6b' : fl.color === 'blue' ? '#5c9dff' : '#f5f5f5';
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(fl.x + swayX, fl.y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(fl.x + swayX, fl.y, size * 0.35, 0, Math.PI * 2);
    ctx.fill();
    if (fullness < 0.99) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(fl.x - 8, fl.y + size + 3, 16, 3);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(fl.x - 8, fl.y + size + 3, 16 * fullness, 3);
    }
  }

  // улей
  drawShadow(HIVE.x, HIVE.y + 36, 54, 14, 0.25);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(HIVE.x, HIVE.y, 46, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b9852e';
  ctx.fillRect(HIVE.x - 46, HIVE.y - 8, 92, 6);
  ctx.fillRect(HIVE.x - 40, HIVE.y + 8, 80, 6);
  ctx.fillRect(HIVE.x - 30, HIVE.y - 24, 60, 6);
  ctx.fillStyle = '#5b3a12';
  ctx.beginPath();
  ctx.ellipse(HIVE.x, HIVE.y + 18, 12, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('УЛЕЙ (E)', HIVE.x, HIVE.y + 60);

  // Полярный медведь
  {
    const b = POLAR_BEAR;
    const bob = Math.sin(time * 1.6) * 2;
    drawShadow(b.x, b.y + 22, 26, 8, 0.25);
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    ctx.fillStyle = '#f0f4f8';
    ctx.beginPath(); ctx.ellipse(0, 0, 24, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -23, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-10, -34, 5, 0, Math.PI * 2); ctx.arc(10, -34, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dce6ee';
    ctx.beginPath(); ctx.ellipse(0, -18, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a2f38';
    ctx.beginPath(); ctx.arc(0, -20, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-5, -26, 1.8, 0, Math.PI * 2); ctx.arc(5, -26, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2e9f0';
    ctx.fillRect(-18, 12, 10, 10);
    ctx.fillRect(8, 12, 10, 10);
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ПОЛЯРНЫЙ МЕДВЕДЬ (E)', b.x, b.y + 42);
    if (state.polarQuest) {
      const q = state.polarQuest;
      const txt = q.name + ': ' + fmt(Math.min(state.stats[q.key] || 0, q.need)) + '/' + fmt(q.need);
      const w = ctx.measureText(txt).width + 14;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(b.x - w / 2, b.y - 60, w, 18);
      ctx.fillStyle = '#cfe6ff';
      ctx.fillText(txt, b.x, b.y - 47);
    }
  }

  /* [IC] отрисовка конвертеров временно отключена
  // мгновенные конвертеры
  for (const c of INSTANT_CONVERTERS) {
    const locked = state.bees.length < c.bees;
    const cd = state.ic[c.id] || 0;
    drawShadow(c.x, c.y + 24, 30, 9, 0.25);
    ctx.fillStyle = locked ? '#8a8a95' : cd > 0 ? '#9a7a55' : '#d0604f';
    ctx.fillRect(c.x - 17, c.y - 14, 34, 36);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(c.x - 17, c.y + 8, 34, 14);
    ctx.fillStyle = locked ? '#6a6a75' : cd > 0 ? '#7a5c40' : '#a8453a';
    ctx.beginPath();
    ctx.moveTo(c.x - 22, c.y - 14);
    ctx.lineTo(c.x + 22, c.y - 14);
    ctx.lineTo(c.x + 9, c.y - 26);
    ctx.lineTo(c.x - 9, c.y - 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = locked ? '#555' : cd > 0 ? '#ffd06a' : '#7dffa8';
    ctx.beginPath();
    ctx.arc(c.x, c.y - 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.name.toUpperCase(), c.x, c.y + 38);
    ctx.font = '9px sans-serif';
    ctx.fillStyle = locked ? '#ffd6d6' : cd > 0 ? '#ffe9c9' : '#c9ffd9';
    ctx.fillText(locked ? 'нужно ' + c.bees + ' пчёл' : cd > 0 ? '⏳ ' + Math.ceil(cd) + 'с' : 'E — конвертировать', c.x, c.y + 50);
  }
  */

  // поливалки
  if (state.placedSprinklers.length > 0) {
    const spDef = SPRINKLERS.find(s => s.id === state.sprinkler);
    for (const sp of state.placedSprinklers) {
      ctx.fillStyle = 'rgba(110,180,255,0.07)';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, spDef.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(110,180,255,0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawShadow(sp.x, sp.y + 10, 12, 4, 0.2);
      ctx.fillStyle = '#4a90d9';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dfe9f5';
      ctx.fillRect(sp.x - 2, sp.y - 16, 4, 10);
      const a0 = time * 4;
      ctx.strokeStyle = 'rgba(140,200,255,0.8)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = a0 + i * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y - 16);
        ctx.quadraticCurveTo(sp.x + Math.cos(a) * 14, sp.y - 24, sp.x + Math.cos(a) * 24, sp.y - 14);
        ctx.stroke();
      }
    }
  }

  // мобы
  for (const m of mobs) {
    if (m.dead) continue;
    const k = MOB_KINDS[m.kind];
    drawShadow(m.x, m.y + k.size * 0.55, k.size * 0.85, k.size * 0.3, 0.18);
    ctx.save();
    ctx.translate(m.x, m.y);
    if (m.hitFlash > 0) { ctx.globalAlpha = 0.6; }
    ctx.fillStyle = k.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, k.size, k.size * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(m.dir * k.size * 0.5, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // хп-бар
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-16, -k.size - 10, 32, 4);
    ctx.fillStyle = '#ff5252';
    ctx.fillRect(-16, -k.size - 10, 32 * (m.hp / m.max), 4);
    ctx.restore();
  }

  // токены
  for (const tk of tokens) {
    const def = TOKENS[tk.type];
    const pop = 1 + Math.sin(tk.t * 5) * 0.12;
    drawShadow(tk.x, tk.y + 12, 8, 3, 0.15);
    ctx.save();
    ctx.translate(tk.x, tk.y);
    ctx.scale(pop, pop);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#333';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.icon, 0, 1);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  // метки (зоны на поле)
  for (const m of marks) {
    const blink = m.ttl < 2 && Math.floor(m.t * 4) % 2 === 0;
    if (blink) continue;
    const col = m.kind === 'pollen' ? '182,255,126' : '255,217,77';
    ctx.fillStyle = 'rgba(' + col + ',0.13)';
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(' + col + ',0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(' + col + ',0.35)';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) {
      const a = m.t * 0.8 + k * Math.PI * 2 / 3;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r - 8, a, a + 0.9);
      ctx.stroke();
    }
  }

  // ссылки конвертации из медовых меток
  if (honeyMarkStacks() > 0) {
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(255,217,77,0.65)';
    ctx.lineWidth = 2;
    for (const b of state.bees) {
      if (b.state !== 'link') continue;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(player.x, player.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // треугольники Вектора
  for (const t of triangles) {
    const blink = t.ttl - t.t < 1 && Math.floor(t.t * 5) % 2 === 0;
    if (blink) continue;
    ctx.beginPath();
    ctx.moveTo(t.x1, t.y1);
    ctx.lineTo(t.x2, t.y2);
    ctx.lineTo(t.x3, t.y3);
    ctx.closePath();
    ctx.fillStyle = 'rgba(200,180,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,180,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const cx3 = (t.x1 + t.x2 + t.x3) / 3, cy3 = (t.y1 + t.y2 + t.y3) / 3;
    ctx.fillStyle = 'rgba(200,180,255,0.9)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Math.max(0, t.ttl - t.t).toFixed(1) + 'с', cx3, cy3);
  }

  // пыльцевая дымка
  for (const h of hazes) {
    const pulse = 1 + 0.05 * Math.sin(h.t * 2);
    ctx.fillStyle = 'rgba(255,246,168,0.10)';
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,168,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,168,0.5)';
    for (let k = 0; k < 6; k++) {
      const a = h.t * 0.7 + k * Math.PI / 3;
      const rr = h.r * (0.55 + 0.25 * Math.sin(h.t * 1.3 + k));
      ctx.beginPath();
      ctx.arc(h.x + Math.cos(a) * rr, h.y + Math.sin(a) * rr * 0.6, 6 + 2 * Math.sin(h.t + k), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // пуховые бомбочки
  for (const b of fuzzBombs) {
    const blink = b.ttl < 2 && Math.floor(b.t * 5) % 2 === 0;
    if (blink) continue;
    drawShadow(b.x, b.y + 10, 9, 3, 0.14);
    ctx.fillStyle = 'rgba(244,244,244,0.95)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let k = 0; k < 5; k++) {
      const a = b.t * 2.4 + k * Math.PI * 2 / 5;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 12, b.y + Math.sin(a) * 12, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(200,200,190,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  // пузыри
  for (const b of bubbles) {
    const bob2 = Math.sin(b.t * 3) * 3;
    drawShadow(b.x, b.y + 12, 8, 3, 0.12);
    ctx.fillStyle = 'rgba(170,220,255,0.45)';
    ctx.beginPath();
    ctx.arc(b.x, b.y + bob2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(b.x - 4, b.y + bob2 - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // мишени Точной пчелы
  for (const m of targets) {
    const blink = m.ttl - m.t < 3 && Math.floor(m.t * 4) % 2 === 0;
    if (!blink) {
      ctx.strokeStyle = m.hit ? '#7dffa8' : '#c86bff';
      ctx.fillStyle = m.hit ? 'rgba(125,255,168,0.25)' : 'rgba(198,107,255,0.15)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.far ? 20 : 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(m.x, m.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = m.hit ? '#7dffa8' : '#c86bff';
      ctx.fill();
    }
  }

  // лягушки Головастика
  for (const f of frogs) {
    const hop = Math.abs(Math.sin(f.hopT / f.hopDur * Math.PI)) * 12;
    if (f.tongue > 0 && f.tongueTarget) {
      ctx.strokeStyle = '#ff9ecb';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y - hop - 6);
      ctx.lineTo(f.tongueTarget.x, f.tongueTarget.y);
      ctx.stroke();
    }
    drawShadow(f.x, f.y + 8, 14, 4, 0.2);
    ctx.fillStyle = f.gifted ? '#e8c84a' : '#6ecf5c';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y - hop, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(f.x - 5, f.y - hop - 8, 4, 0, Math.PI * 2);
    ctx.arc(f.x + 5, f.y - hop - 8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(f.x - 5, f.y - hop - 8, 1.8, 0, Math.PI * 2);
    ctx.arc(f.x + 5, f.y - hop - 8, 1.8, 0, Math.PI * 2);
    ctx.fill();
    if (f.gifted) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', f.x, f.y - hop - 16);
    }
  }

  // шарики Пловчихи
  for (const b of balloons) {
    const bob = Math.sin(b.t * 2.2) * 4;
    const col = b.gold ? '#ffd94d' : '#8ac6ff';
    if (b.state === 'float') {
      // аура на земле под шариком
      const aura = buffStacks('balloon_aura');
      ctx.fillStyle = b.gold ? 'rgba(255,217,77,0.12)' : 'rgba(138,198,255,0.12)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 26, 60, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      if (aura > 0) {
        ctx.strokeStyle = b.gold ? 'rgba(255,217,77,0.5)' : 'rgba(138,198,255,0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    // верёвочка
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + bob + 12);
    ctx.quadraticCurveTo(b.x + 4, b.y + bob + 20, b.x, b.y + bob + 26);
    ctx.stroke();
    drawShadow(b.x, b.y + bob + 28, 8, 3, 0.1);
    // сам шар
    ctx.fillStyle = b.state === 'return' ? col : col;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + bob, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = b.gold ? '#b8912a' : '#5a90cc';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // блик
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(b.x - 4, b.y + bob - 6, 3, 5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // индикатор заполнения
    if (b.state === 'float') {
      const frac = Math.min(1, b.pollen / b.cap);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(b.x - 12, b.y + bob + 22, 24, 4);
      ctx.fillStyle = b.gold ? '#ffd94d' : '#7ee87e';
      ctx.fillRect(b.x - 12, b.y + bob + 22, 24 * frac, 4);
    }
    if (b.gold) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', b.x, b.y + bob - 22);
    }
  }

  // Лунный генератор
  {
    const m = MOON_GEN;
    drawShadow(m.x, m.y + 24, 30, 9, 0.25);
    ctx.fillStyle = '#8ea3b8';
    ctx.fillRect(m.x - 22, m.y - 20, 44, 44);
    ctx.fillStyle = '#6f8399';
    ctx.fillRect(m.x - 22, m.y - 20, 44, 8);
    ctx.fillStyle = '#cfe6ff';
    ctx.beginPath(); ctx.arc(m.x, m.y + 2, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9db4cc';
    ctx.beginPath(); ctx.arc(m.x - 4, m.y - 2, 4, 0, Math.PI * 2); ctx.arc(m.x + 5, m.y + 6, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ЛУННЫЙ ГЕНЕРАТОР (E)', m.x, m.y + 44);
  }

  // Звёздный алтарь
  {
    const s = STAR_ALTAR;
    drawShadow(s.x, s.y + 26, 30, 9, 0.25);
    ctx.fillStyle = '#cfd8e6';
    ctx.fillRect(s.x - 10, s.y - 14, 20, 40);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
      const a2 = a + Math.PI / 5;
      ctx.lineTo(s.x + Math.cos(a) * 16, s.y - 26 + Math.sin(a) * 16);
      ctx.lineTo(s.x + Math.cos(a2) * 7, s.y - 26 + Math.sin(a2) * 7);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ЗВЁЗДНЫЙ АЛТАРЬ (E)', s.x, s.y + 46);
  }

  // логово Королевского жука
  {
    const l = KING_BEETLE;
    ctx.fillStyle = 'rgba(60,30,80,0.45)';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 6, 90, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a2f5e';
    ctx.beginPath(); ctx.ellipse(l.x, l.y, 60, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#33203f';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 6, 30, 14, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Королевский жук (босс)
  if (boss) {
    const b = boss;
    if (b.dead) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Жук возродится через ' + Math.ceil(b.respawn) + 'с', b.x, b.y - 50);
    } else {
      const bob = Math.sin(time * 2.4) * 3;
      drawShadow(b.x, b.y + 26, 34, 10, 0.3);
      ctx.save();
      ctx.translate(b.x, b.y + bob);
      ctx.fillStyle = b.hitFlash > 0 ? '#ffd0ff' : '#5e2f86';
      ctx.beginPath(); ctx.ellipse(0, 0, 32, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3a1d55';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, 22); ctx.stroke();
      ctx.fillStyle = b.hitFlash > 0 ? '#ffe6ff' : '#7a3fb0';
      ctx.beginPath(); ctx.arc(b.dir * 26, -14, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9c7ee';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.dir * 30, -22); ctx.quadraticCurveTo(b.dir * 44, -34, b.dir * 38, -42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b.dir * 32, -20); ctx.quadraticCurveTo(b.dir * 50, -26, b.dir * 54, -36); ctx.stroke();
      // корона
      ctx.fillStyle = '#ffcf4d';
      ctx.fillRect(b.dir * 20, -32, 12, 5);
      ctx.beginPath();
      ctx.moveTo(b.dir * 20, -32); ctx.lineTo(b.dir * 22, -38); ctx.lineTo(b.dir * 25, -32);
      ctx.moveTo(b.dir * 25, -32); ctx.lineTo(b.dir * 28, -38); ctx.lineTo(b.dir * 31, -32);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(b.dir * 30, -16, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // HP-бар
      const frac = Math.max(0, b.hp / bossMaxHp());
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(b.x - 40, b.y - 46, 80, 7);
      ctx.fillStyle = '#c86bff';
      ctx.fillRect(b.x - 40, b.y - 46, 80 * frac, 7);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('КОРОЛЕВСКИЙ ЖУК', b.x, b.y - 52);
    }
  }

  // частицы
  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.ttl * 2);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // пчёлы
  for (const bee of state.bees) drawBeeSprite(bee.x, bee.y, bee, 1);

  // игрок
  const bob = Math.sin(player.anim) * 2;
  drawShadow(player.x, player.y + 13, 13, 5, 0.25);
  ctx.save();
  ctx.translate(player.x, player.y + bob);
  ctx.fillStyle = '#3b6fd4';
  ctx.fillRect(-9, -14, 18, 22);
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -20, 9, 0, Math.PI * 2);
  ctx.fill();
  if (state.hat !== 'none') {
    ctx.fillStyle = state.hat === 'crown' ? '#ffcf4d' : '#e8e8e8';
    ctx.beginPath();
    ctx.ellipse(0, -27, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-6, -33, 12, 7);
  }
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(-9, 8, 5, 8);
  ctx.fillRect(4, 8, 5, 8);
  // инструмент
  ctx.strokeStyle = '#8a6b3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.dir * 10, 0);
  ctx.lineTo(player.dir * 22, -10);
  ctx.stroke();
  ctx.restore();

  // радиус инструмента при сборе
  if (keys[' '] || mouse.down) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, getTool().radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  // виньетка
  const vg = ctx.createRadialGradient(480, 300, 260, 480, 300, 560);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(10,20,10,0.24)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 960, 600);

  // ---- HUD ----
  const bag = getBag();
  const slotsHud = state.hiveSlots || 25;
  const hasPolar = state.polarPower > 0 || state.polarQuest;
  const equipped = Object.values(state.amulets).filter(Boolean);
  const hudH = 104 + (hasPolar ? 22 : 0) + (equipped.length ? 22 : 0);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(8, 8, 330, hudH);
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Мёд: ' + fmt(state.honey), 16, 30);
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.fillText('Пыльца: ' + fmt(state.pollen) + ' / ' + fmt(bag.cap), 16, 50);
  ctx.fillText('Пчёл: ' + state.bees.length + '/' + slotsHud + '  Инструмент: ' + getTool().name, 16, 68);
  const pfHud = playerField();
  ctx.fillText('Поле: ' + (pfHud ? pfHud.name : 'вне поля'), 16, 86);
  const q = QUESTS[state.quest];
  if (q) {
    ctx.fillStyle = '#a8e6a1';
    ctx.fillText('Квест «' + q.name + '»: ' + questProgress(q).map(p => fmt(p.have) + '/' + fmt(p.need)).join(', '), 16, 104);
  }
  if (hasPolar) {
    ctx.fillStyle = '#cfe6ff';
    ctx.fillText(state.polarQuest
      ? 'Полярный медведь: ' + state.polarQuest.name + ' ' + fmt(Math.min(state.stats[state.polarQuest.key] || 0, state.polarQuest.need)) + '/' + fmt(state.polarQuest.need)
      : 'Полярная мощь: +' + (state.polarPower * 5) + '% энергии пчёл', 16, 122);
  }
  if (equipped.length) {
    ctx.fillStyle = '#e8d9ff';
    ctx.fillText('Амулеты: ' + equipped.map(a => amuletName(a)).join(', '), 16, hasPolar ? 140 : 122);
  }

  // бафы
  let by = 128;
  const buffNames = {
    haste: 'Ускорение', focus: 'Фокус', red_boost: 'Красный импульс',
    blue_boost: 'Синий импульс', white_boost: 'Белый импульс',
    melody: 'Мелодия', love: 'Любовь', rage: 'Ярость',
  };
  for (const k of Object.keys(state.buffs)) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(8, by, 150, 20);
    ctx.fillStyle = '#fff';
    ctx.font = '12px sans-serif';
    ctx.fillText((buffNames[k] || k) + ' ×' + state.buffs[k].s + '  ' + Math.ceil(state.buffs[k].t) + 'с', 14, by + 14);
    by += 24;
  }

  // сообщения
  let my = H - 24;
  ctx.textAlign = 'left';
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    ctx.globalAlpha = Math.min(1, m.ttl);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(8, my - 14, ctx.measureText(m.text).width + 16, 20);
    ctx.fillStyle = '#fff';
    ctx.font = '13px sans-serif';
    ctx.fillText(m.text, 16, my);
    my -= 24;
  }
  ctx.globalAlpha = 1;
}

// ---------------- UI ----------------
// меню сравнения амулетов (как в оригинале: статы старого и нового + заменить/оставить)
function openAmuletCompare(kind, amulet) {
  if (pendingAmulet) { msg('Сначала решите судьбу предыдущего амулета!'); return false; }
  pendingAmulet = { kind, amulet };
  renderAmuletCompare();
  return true;
}

function renderAmuletCompare() {
  if (typeof document === 'undefined' || !pendingAmulet) return;
  const panel = document.getElementById('amulet-body');
  if (!panel) return;
  const { kind, amulet } = pendingAmulet;
  const old = state.amulets[kind];
  const isNewBeetle = kind === 'beetle';
  const newColor = isNewBeetle ? '#7a3fb0' : AMULET_TIERS.find(t => t.id === amulet.tier).color;
  const newTitle = isNewBeetle ? 'Новый: Амулет Королевского жука' : 'Новый: ' + amuletName(amulet);
  let html = '<h3 style="color:' + newColor + '">' + newTitle + '</h3>';
  html += '<table class="amulet-table"><tr><th>Стат</th><th>Старый</th><th>Новый</th></tr>';
  const keys = Array.from(new Set([...Object.keys(old ? old.stats : {}), ...Object.keys(amulet.stats)]));
  for (const k of keys) {
    const ov = old && old.stats[k] ? '+' + old.stats[k] + '%' : '—';
    const nv = amulet.stats[k] ? '+' + amulet.stats[k] + '%' : '—';
    const better = (amulet.stats[k] || 0) > ((old && old.stats[k]) || 0);
    const worse = (amulet.stats[k] || 0) < ((old && old.stats[k]) || 0);
    html += '<tr><td>' + AMULET_STATS[k].name + '</td><td>' + ov + '</td><td style="color:' + (better ? '#7ee87e' : worse ? '#ff8a8a' : '#fff') + '">' + nv + '</td></tr>';
  }
  if (!old) html += '<tr><td colspan="3" class="muted">Старого амулета этого типа нет</td></tr>';
  html += '</table>';
  html += '<div style="margin-top:10px;display:flex;gap:8px">' +
    '<button onclick="replaceAmulet()">✔ Заменить</button>' +
    '<button class="alt" onclick="keepAmulet()">✖ Оставить старый</button></div>';
  if (kind === 'beetle') html += '<div class="muted" style="margin-top:6px">Амулет жука: шанс выпадения 1/7, качество растёт с каждой победой (сейчас ' + (state.beetleKills || 0) + ')</div>';
  panel.innerHTML = html;
  const wrap = document.getElementById('amulet-panel');
  if (wrap && wrap.dataset.hidden === '1') {
    wrap.dataset.hidden = '0';
    wrap.style.display = 'block';
  }
}

function replaceAmulet() {
  if (!pendingAmulet) return;
  state.amulets[pendingAmulet.kind] = pendingAmulet.amulet;
  msg('Надет ' + amuletName(pendingAmulet.amulet) + '!');
  pendingAmulet = null;
  if (typeof document !== 'undefined') closePanels();
  saveGame();
  renderShop();
}

function keepAmulet() {
  if (!pendingAmulet) return;
  msg('Старый амулет оставлен, новый выброшен');
  pendingAmulet = null;
  if (typeof document !== 'undefined') closePanels();
}

function renderShop() {
  if (typeof document === 'undefined') return;
  const panel = document.getElementById('shop-body');
  if (!panel || panel.dataset.hidden === '1') return;
  const tab = panel.dataset.tab || 'tools';
  let html = '';

  if (tab === 'tools') {
    html += '<h3>Инструменты</h3>';
    for (const t of TOOLS) {
      const owned = TOOLS.findIndex(x => x.id === t.id) <= TOOLS.findIndex(x => x.id === state.tool);
      html += shopRow(t.name, t.rate + ' пыльцы/удар', t.price, owned, 'buyTool(\'' + t.id + '\')');
    }
    html += '<h3>Сумки</h3>';
    for (const b of BAGS) {
      const owned = BAGS.findIndex(x => x.id === b.id) <= BAGS.findIndex(x => x.id === state.bag);
      html += shopRow(b.name, 'вместимость ' + fmt(b.cap), b.price, owned, 'buyBag(\'' + b.id + '\')');
    }
  } else if (tab === 'gear') {
    html += '<h3>Обувь</h3>';
    for (const b of BOOTS) {
      const owned = BOOTS.findIndex(x => x.id === b.id) <= BOOTS.findIndex(x => x.id === state.boots);
      html += shopRow(b.name, 'скорость +' + Math.round((b.speed - 1) * 100) + '%', b.price, owned, 'buyBoots(\'' + b.id + '\')');
    }
    html += '<h3>Шляпы (кулдаун способностей)</h3>';
    for (const h of HATS) {
      const owned = HATS.findIndex(x => x.id === h.id) <= HATS.findIndex(x => x.id === state.hat);
      html += shopRow(h.name, '-' + Math.round((1 - h.cdr) * 100) + '% кулдаун', h.price, owned, 'buyHat(\'' + h.id + '\')');
    }
    html += '<h3>Амулеты (по одному каждого типа, как в оригинале)</h3>';
    for (const kind of Object.keys(AMULET_KINDS)) {
      const a = state.amulets[kind];
      if (a) {
        html += '<div class="shop-row"><div><b style="color:' + (kind === 'beetle' ? '#7a3fb0' : AMULET_TIERS.find(t => t.id === a.tier).color) + '">' + amuletName(a) + '</b><div class="muted">' + amuletStatsText(a) + '</div></div></div>';
      } else {
        html += '<div class="shop-row"><div><b>' + AMULET_KINDS[kind].name + '</b><div class="muted">не надет' + (kind === 'beetle' ? ' — шанс 1/7 с Королевского жука' : ' — купите в космосе (Лунный генератор / Звёздный алтарь)') + '</div></div></div>';
      }
    }
  } else if (tab === 'eggs') {
    html += '<h3>Яйца</h3>';
    for (const e of EGGS) {
      const odds = Object.keys(e.odds).map(r => RARITIES[r].name.split(' ')[0].toLowerCase() + ' ' + Math.round(e.odds[r] * 100) + '%').join(', ');
      html += '<div class="shop-row"><div><b>' + e.name + '</b><div class="muted">' + odds + '</div></div>' +
        '<div><button onclick="hatchEgg(\'' + e.id + '\',false)">' + fmt(e.price) + ' мёда</button>' +
        (state.eggs[e.id] ? ' <button class="alt" onclick="hatchEgg(\'' + e.id + '\',true)">Открыть (' + state.eggs[e.id] + ')</button>' : '') +
        '</div></div>';
    }
    html += '<h3>Поля</h3>';
    for (const f of FIELDS) {
      if (state.fields[f.id]) {
        html += '<div class="shop-row"><div><b>' + f.name + '</b> <span class="muted">открыто</span></div></div>';
      } else {
        html += '<div class="shop-row"><div><b>' + f.name + '</b><div class="muted">до ' + fmt(f.pollenMax) + ' пыльцы на цветке</div></div>' +
          '<div><button onclick="buyField(\'' + f.id + '\')">' + fmt(f.cost) + ' мёда</button></div></div>';
      }
    }
  } else if (tab === 'sprinklers') {
    html += '<h3>Поливалки</h3>';
    html += '<div class="muted">Клавиша P — поставить поливалку там, где стоите (в поле). Повторное P рядом с поливалкой — поднять её. Поливалка периодически «пшикает» и восстанавливает цветы в радиусе. Пузыри от Пузырчатой пчелы и Головастика при лопании тоже восстанавливают цветы вокруг.</div>';
    for (const s of SPRINKLERS) {
      const owned = state.sprinkler !== 'none' && SPRINKLERS.findIndex(x => x.id === s.id) <= SPRINKLERS.findIndex(x => x.id === state.sprinkler);
      html += shopRow(s.name, s.count + ' шт. одновременно, радиус ' + s.radius + ', +' + Math.round(s.power * 100) + '% цветка каждые ' + s.rate + 'с', s.price, owned, 'buySprinkler(\'' + s.id + '\')');
    }
  } else if (tab === 'bees') {
    const slots = state.hiveSlots || 25;
    html += '<h3>Улей (' + state.bees.length + '/' + slots + ')</h3>';
    if (slots < HIVE_SLOT_MAX) {
      const cost = HIVE_SLOT_COST(slots + 1);
      html += '<div class="shop-row"><div><b>Слот улья №' + (slots + 1) + '</b><div class="muted">Расширение улья до ' + (slots + 1) + ' пчёл. Цена сильно растёт с каждым слотом!</div></div>' +
        '<div><button onclick="buyHiveSlot()">' + fmt(cost) + ' мёда</button></div></div>';
    } else {
      html += '<div class="muted">Улей расширен до максимума — 50 слотов!</div>';
    }
    // [IC] html += '<div class="muted">Мгновенная конвертация: ' + Math.round(icPercent() * 100) + '% собранной пыльцы сразу в мёд</div>';
    html += '<div class="muted">Мёд за пыльцу: ' + Math.round(honeyPerPollen() * 100) + '% · Мгновенно: красная ' + Math.round(icRed() * 100) + '%, синяя ' + Math.round(icBlue() * 100) + '%</div>';
    const byRarity = {};
    for (const bee of state.bees) {
      const def = BEES[bee.id];
      byRarity[def.rarity] = byRarity[def.rarity] || [];
      byRarity[def.rarity].push(bee);
    }
    for (const r of ['mythic', 'legendary', 'epic', 'rare', 'common']) {
      if (!byRarity[r]) continue;
      html += '<h4 style="color:' + RARITIES[r].hue + '">' + RARITIES[r].name + '</h4>';
      byRarity[r].forEach((bee) => {
        const gi = state.bees.indexOf(bee);
        const def = BEES[bee.id];
        html += '<div class="shop-row"><div><b>' + def.name + (bee.gifted ? ' ★' : '') + '</b>' +
          '<div class="muted">' + def.ability.label + ' (кд ' + Math.round(beeCd(bee)) + 'с), сбор ' + beeGather(bee).toFixed(1) + '</div></div>' +
          '<div><button class="alt" onclick="releaseBee(' + gi + ')">Отпустить</button></div></div>';
      });
    }
  }
  panel.innerHTML = html;
}

function shopRow(name, desc, price, owned, onclick) {
  return '<div class="shop-row"><div><b>' + name + '</b><div class="muted">' + desc + '</div></div>' +
    '<div>' + (owned ? '<span class="owned">куплено</span>' : '<button onclick="' + onclick + '">' + fmt(price) + ' мёда</button>') + '</div></div>';
}

function buyTool(id) {
  const t = TOOLS.find(x => x.id === id);
  if (state.honey < t.price) { msg('Не хватает мёда!'); return; }
  state.honey -= t.price;
  state.tool = id;
  msg('Куплено: ' + t.name);
  saveGame();
  renderShop();
}

function buyBag(id) {
  const b = BAGS.find(x => x.id === id);
  if (state.honey < b.price) { msg('Не хватает мёда!'); return; }
  state.honey -= b.price;
  state.bag = id;
  msg('Куплено: ' + b.name);
  saveGame();
  renderShop();
}

function buyBoots(id) {
  const b = BOOTS.find(x => x.id === id);
  if (state.honey < b.price) { msg('Не хватает мёда!'); return; }
  state.honey -= b.price;
  state.boots = id;
  msg('Куплено: ' + b.name);
  saveGame();
  renderShop();
}

function buyHat(id) {
  const h = HATS.find(x => x.id === id);
  if (state.honey < h.price) { msg('Не хватает мёда!'); return; }
  state.honey -= h.price;
  state.hat = id;
  msg('Куплено: ' + h.name);
  saveGame();
  renderShop();
}

function buySprinkler(id) {
  const s = SPRINKLERS.find(x => x.id === id);
  if (state.honey < s.price) { msg('Не хватает мёда!'); return; }
  state.honey -= s.price;
  state.sprinkler = id;
  msg('Куплено: ' + s.name + ' — клавиша P, чтобы поставить');
  saveGame();
  renderShop();
}

function renderQuests() {
  if (typeof document === 'undefined') return;
  const panel = document.getElementById('quests-body');
  if (!panel || panel.dataset.hidden === '1') return;
  let html = '<h3>Квесты Чёрного Медведя</h3>';
  QUESTS.forEach((q, i) => {
    const done = i < state.quest;
    const active = i === state.quest;
    if (done) {
      html += '<div class="quest done"><b>✓ ' + q.name + '</b></div>';
    } else if (active) {
      const prog = questProgress(q).map(p => '<div>' + fmt(p.have) + ' / ' + fmt(p.need) + '</div>').join('');
      const rw = [];
      if (q.reward.honey) rw.push(fmt(q.reward.honey) + ' мёда');
      if (q.reward.egg) rw.push(EGGS.find(e => e.id === q.reward.egg).name);
      html += '<div class="quest active"><b>' + q.name + '</b>' + prog + '<div class="muted">Награда: ' + rw.join(', ') + '</div></div>';
    }
  });
  html += '<h3>Полярный медведь</h3>';
  html += '<div class="muted">НПС у пруда (E рядом с ним). Квесты повторяемые, требования растут с каждым выполнением.</div>';
  if (state.polarQuest) {
    const pq = state.polarQuest;
    const pprog = '<div>' + fmt(Math.min(state.stats[pq.key] || 0, pq.need)) + ' / ' + fmt(pq.need) + '</div>';
    html += '<div class="quest active"><b>' + pq.name + ' (повторяемый №' + ((state.polarQuestsDone || 0) + 1) + ')</b>' + pprog +
      '<div class="muted">Награда: ' + fmt(pq.reward) + ' мёда + Полярная мощь +5% энергии пчёл (навсегда)</div></div>';
  } else {
    html += '<div class="muted">Найдите Полярного медведя у пруда и поговорите (E)</div>';
  }
  html += '<div class="muted">Полярная мощь: +' + ((state.polarPower || 0) * 5) + '% к энергии пчёл (постоянный бафф, задания бесконечны)</div>';
  panel.innerHTML = html;
}

function togglePanel(id, tab) {
  const panel = document.getElementById(id);
  const wasHidden = panel.dataset.hidden === '1';
  closePanels();
  if (wasHidden) {
    panel.dataset.hidden = '0';
    panel.style.display = 'block';
    if (tab) document.getElementById('shop-body').dataset.tab = tab;
    renderShop();
    renderQuests();
    if (id === 'saves-panel') renderSaves();
  }
}

function closePanels() {
  if (typeof document === 'undefined') return;
  for (const pid of ['shop-panel', 'quests-panel', 'saves-panel', 'amulet-panel']) {
    const p = document.getElementById(pid);
    if (!p) continue;
    p.dataset.hidden = '1';
    p.style.display = 'none';
  }
}

// ---------------- Панель слотов сохранений ----------------
// код переноса сейва между устройствами: 'BVS1.' + base64(JSON)
function exportSaveCode() {
  const data = snapshotData();
  data.meta = { savedAt: Date.now(), desc: describeSave(data) };
  return 'BVS1.' + btoa(unescape(encodeURIComponent(JSON.stringify(data))));
}

function importSaveCode(code, slot) {
  try {
    const s = String(code || '').trim();
    if (!s.startsWith('BVS1.')) return false;
    const data = JSON.parse(decodeURIComponent(escape(atob(s.slice(5)))));
    if (typeof data.honey !== 'number' || !Array.isArray(data.bees)) return false;
    data.meta = { savedAt: Date.now(), desc: describeSave(data) };
    localStorage.setItem(slotKey(slot), JSON.stringify(data));
    return true;
  } catch (e) { return false; }
}

function renderSaves() {
  const body = document.getElementById('saves-body');
  let html = '<h3>💾 Слоты сохранений</h3>';
  html += '<div class="muted">Автосохранение каждые 5с идёт в активный слот. Переключение слота сначала сохраняет текущую игру.</div>';
  for (let i = 1; i <= SLOT_COUNT; i++) {
    const s = readSlot(i);
    const active = i === activeSlot;
    html += '<div class="quest' + (active ? ' active' : '') + '">';
    html += '<b>Слот ' + i + (active ? ' — активный' : '') + '</b>';
    if (s) {
      html += '<div class="muted">' + describeSave(s) + '</div>';
    } else {
      html += '<div class="muted">Пустой слот — начните здесь новую игру</div>';
    }
    html += '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">';
    if (!active) html += '<button data-slot="' + i + '" data-act="play">▶ Играть</button>';
    html += '<button data-slot="' + i + '" data-act="save">💾 Сохранить сюда</button>';
    if (s) html += '<button class="alt" data-slot="' + i + '" data-act="delete">🗑 Удалить</button>';
    html += '</div></div>';
  }
  html += '<h3>🔁 Перенос между устройствами</h3>';
  html += '<div class="muted">Экспорт создаёт код активного слота — скопируйте его и вставьте на другом устройстве, затем нажмите «Импорт» (сейв запишется в активный слот).</div>';
  html += '<textarea id="save-io" style="width:95%;min-height:64px;margin-top:6px;background:#141a24;color:#dfe7f2;border:1px solid #3a4a61;border-radius:6px;font-size:11px;word-break:break-all" placeholder="Код сейва BVS1..."></textarea>';
  html += '<div style="margin-top:6px;display:flex;gap:6px">' +
    '<button data-slot="' + activeSlot + '" data-act="export">📤 Экспорт активного слота</button>' +
    '<button class="alt" data-slot="' + activeSlot + '" data-act="import">📥 Импорт в активный слот</button></div>';
  body.innerHTML = html;
  body.querySelectorAll('button[data-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = parseInt(btn.dataset.slot, 10);
      const act = btn.dataset.act;
      if (act === 'play') switchSlot(n);
      else if (act === 'save') {
        activeSlot = n;
        saveGame();
        try { localStorage.setItem('beeValleyActiveSlot', String(n)); } catch (e) {}
        msg('Игра сохранена в слот ' + n + ' — теперь он активный');
        renderSaves();
      } else if (act === 'delete') {
        if (confirm('Удалить слот ' + n + '?')) { deleteSlot(n); renderSaves(); }
      } else if (act === 'export') {
        const ta = document.getElementById('save-io');
        ta.value = exportSaveCode();
        ta.focus();
        ta.select();
        msg('Код сейва готов — скопируйте его (Ctrl+C)');
      } else if (act === 'import') {
        const ta = document.getElementById('save-io');
        if (importSaveCode(ta.value, activeSlot)) {
          loadSlot(activeSlot);
          if (state.bees.length === 0) state.bees.push(newBee('basic', false));
          msg('Сейв импортирован в слот ' + activeSlot + '!');
          renderSaves();
        } else {
          msg('Неверный код сейва! Ожидается строка вида BVS1...');
        }
      }
    });
  });
}

// ---------------- Ввод ----------------
function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === ' ') e.preventDefault();
    if (k === 'b') togglePanel('shop-panel', 'tools');
    if (k === 'q') togglePanel('quests-panel');
    if (k === 'p') toggleSprinkler();
    if (k === 'escape') { if (spaceMode) exitSpace(); closePanels(); }
    if (k === 'n' && e.shiftKey) resetSave();
    checkQuests();
    checkPolarQuests();
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) mouse.down = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.worldX = mouse.x + camera.x;
    mouse.worldY = mouse.y + camera.y;
  });
  initTouchUI(canvas);
  window.addEventListener('beforeunload', saveGame);
}

// ---------------- Сенсорное управление (телефон/планшет) ----------------
function enableTouchUI() {
  touchUI = true;
  document.body.classList.add('touch');
}

function initTouchUI(canvas) {

  const joy = document.getElementById('joy');
  const knob = document.getElementById('joy-knob');
  if (joy && knob) {
    const R = 50, DEAD = 0.25;
    let joyId = null;
    const applyTouch = (t) => {
      const r = joy.getBoundingClientRect();
      let dx = t.clientX - (r.left + r.width / 2);
      let dy = t.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
      knob.style.left = (35 + dx) + 'px';
      knob.style.top = (35 + dy) + 'px';
      const nx = dx / R, ny = dy / R;
      if (Math.hypot(nx, ny) < DEAD) {
        touchMove.active = false; touchMove.x = 0; touchMove.y = 0;
      } else {
        touchMove.active = true; touchMove.x = nx; touchMove.y = ny;
      }
    };
    const resetJoy = () => {
      joyId = null;
      touchMove.active = false; touchMove.x = 0; touchMove.y = 0;
      knob.style.left = '35px'; knob.style.top = '35px';
    };
    joy.addEventListener('touchstart', (e) => { e.preventDefault(); joyId = e.changedTouches[0].identifier; applyTouch(e.changedTouches[0]); }, { passive: false });
    joy.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === joyId) applyTouch(t); }, { passive: false });
    joy.addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === joyId) resetJoy(); });
    joy.addEventListener('touchcancel', (e) => { for (const t of e.changedTouches) if (t.identifier === joyId) resetJoy(); });
  }

  const bindHold = (el, on, off) => {
    if (!el) return;
    el.addEventListener('touchstart', (e) => { e.preventDefault(); on(); }, { passive: false });
    el.addEventListener('touchend', (e) => { e.preventDefault(); off && off(); }, { passive: false });
    el.addEventListener('touchcancel', () => { off && off(); });
  };

  bindHold(document.getElementById('tbtn-gather'), () => { touchGather = true; }, () => { touchGather = false; });
  bindHold(canvas, () => { mouse.down = true; }, () => { mouse.down = false; });

  const tap = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('touchstart', (e) => { e.preventDefault(); fn(); }, { passive: false });
  };
  tap('tbtn-e', () => { keys['e'] = true; setTimeout(() => { keys['e'] = false; }, 200); });
  tap('tbtn-b', () => togglePanel('shop-panel', 'tools'));
  tap('tbtn-q', () => togglePanel('quests-panel'));
  tap('tbtn-p', () => toggleSprinkler());
  tap('tbtn-esc', () => { if (spaceMode) exitSpace(); closePanels(); });

  let pref = null;
  try { pref = localStorage.getItem('beeValleyTouchUI'); } catch (e) {}
  if (pref === 'on') {
    enableTouchUI();
  } else if (pref !== 'off') {
    window.addEventListener('touchstart', () => { enableTouchUI(); }, { once: true, passive: true });
  }
  const tbtn = document.getElementById('btn-touch');
  if (tbtn) tbtn.addEventListener('click', () => {
    const on = !document.body.classList.contains('touch');
    if (on) enableTouchUI();
    else { touchUI = false; document.body.classList.remove('touch'); touchMove.active = false; touchGather = false; }
    try { localStorage.setItem('beeValleyTouchUI', on ? 'on' : 'off'); } catch (e) {}
    msg(on ? 'Сенсорное управление включено' : 'Сенсорное управление выключено');
  });
}

// ---------------- Инициализация ----------------
function init() {
  canvasEl = document.getElementById('gameCanvas');
  ctx = canvasEl.getContext('2d');
  migrateLegacySave();
  try { activeSlot = parseInt(localStorage.getItem('beeValleyActiveSlot') || '1', 10) || 1; } catch (e) {}
  if (activeSlot < 1 || activeSlot > SLOT_COUNT) activeSlot = 1;
  loadSlot(activeSlot);
  if (!state.polarQuest) newPolarQuest();
  initFlowers();
  initMobs();
  makeGrassPattern();
  initDecor();
  initSpaceStars();
  initBoss();
  if (state.bees.length === 0) {
    state.bees.push(newBee('basic', false));
  }
  initInput(canvasEl);

  // кнопки интерфейса
  document.getElementById('btn-shop').addEventListener('click', () => togglePanel('shop-panel', 'tools'));
  document.getElementById('btn-eggs').addEventListener('click', () => togglePanel('shop-panel', 'eggs'));
  document.getElementById('btn-bees').addEventListener('click', () => togglePanel('shop-panel', 'bees'));
  document.getElementById('btn-gear').addEventListener('click', () => togglePanel('shop-panel', 'gear'));
  document.getElementById('btn-sprinklers').addEventListener('click', () => togglePanel('shop-panel', 'sprinklers'));
  document.getElementById('btn-quests').addEventListener('click', () => togglePanel('quests-panel'));
  document.getElementById('btn-saves').addEventListener('click', () => togglePanel('saves-panel'));
  document.getElementById('btn-reset').addEventListener('click', () => {
    if (confirm('Начать заново? Весь прогресс будет удалён.')) resetSave();
  });
  document.querySelectorAll('.shop-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('shop-body').dataset.tab = btn.dataset.tab;
      renderShop();
    });
  });

  msg('Добро пожаловать в Bee Valley! Собирайте пыльцу (Пробел), несите в улей (E)');
  checkQuests();
  checkPolarQuests();

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}

// тестовые хуки для Node (без DOM)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    BEES, EGGS, TOOLS, BAGS, BOOTS, HATS, FIELDS, QUESTS, TOKENS, MOB_KINDS, SPRINKLERS, /* [IC] INSTANT_CONVERTERS, */
    rollBeeFromEgg, questProgress, checkQuests, toolHit, update, spawnToken, applyToken,
    toggleSprinkler, popBubble, updateSprinklers, /* [IC] useInstantConverter, */ icPercent,
    updateTargets, updateFrogs, getTargets: () => targets, getFrogs: () => frogs,
    updateBalloons, getBalloons: () => balloons,
    updateMarks, getMarks: () => marks, pollenMarkStacks, honeyMarkStacks,
    updateFuzzBombs, updateHazes, updateTriangles, pollinateFlowers, pointInTriangle,
    getFuzzBombs: () => fuzzBombs, getHazes: () => hazes, getTriangles: () => triangles,
    icRed, icBlue, honeyPerPollen,
    saveGame, readSlot, loadSlot, switchSlot, deleteSlot, describeSave, migrateLegacySave, resetSave,
    HIVE_SLOT_COST, buyHiveSlot, beeMaxEnergy, newPolarQuest, checkPolarQuests, polarPowerBonus, POLAR_TYPES,
    getBag, buyAmulet,
    AMULET_STATS, AMULET_TIERS, AMULET_KINDS, amuletPrice, rollAmulet, amuletStat, amuletMult, amuletName,
    openAmuletCompare, replaceAmulet, keepAmulet,
    getPendingAmulet: () => pendingAmulet,
    initBoss, updateBoss, killBoss, bossMaxHp, getBoss: () => boss,
    enterSpace, exitSpace, getSpaceMode: () => spaceMode,
    exportSaveCode, importSaveCode,
    getActiveSlot: () => activeSlot, setActiveSlot: (n) => { activeSlot = n; },
    bomb, addPollen, hatchEgg, newBee, initFlowers, initMobs, killMob,
    getState: () => state,
    setState: (s) => { state = s; },
    getPlayer: () => player,
    setPlayer: (p) => { Object.assign(player, p); },
    getMobs: () => mobs,
    getTouchMove: () => touchMove, setTouchMove: (x, y, active) => { touchMove.x = x; touchMove.y = y; touchMove.active = !!active; },
    setTouchGather: (v) => { touchGather = !!v; }, isTouchUI: () => touchUI,
    getTokens: () => tokens,
    getFlowers: () => flowers,
    msg,
  };
}
