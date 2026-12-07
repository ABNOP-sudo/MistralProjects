// Bee Valley — данные: пчёлы, токены, инструменты, поля, амулеты, мобы, квесты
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
  { id: 'demonmask',   name: 'Маска демона',         price: 20000000, cdr: 0.60, icRed: 0.20, shop: 'red' },
  { id: 'diamondmask', name: 'Алмазная маска',       price: 35000000, cdr: 0.60, icBlue: 0.15, shop: 'blue' },
];

// ---------------- Наплечники (Guards — как в оригинале: левое/правое плечо, можно два сразу) ----------------
// Все дают вместимость; цветные — пыльцу своего цвета и атаку пчёл соответствующего цвета
const GUARDS = [
  // Pro Shop (белые) — у ананасовой плантации
  { id: 'brave',   name: 'Наплечник Храброй',    shoulder: 'right', price: 300000,    cap: 15000,  white: 5,  atk: 1, shop: 'pro' },
  { id: 'hasty',   name: 'Наплечник Торопливой', shoulder: 'right', price: 300000,    cap: 15000,  beeSpeed: 1, pSpeed: 1.10, shop: 'pro' },
  { id: 'looker',  name: 'Наплечник Ищейки',     shoulder: 'left',  price: 300000,    cap: 15000,  crit: 1, critPower: 25, shop: 'pro' },
  { id: 'bomber',  name: 'Наплечник Бомбардира', shoulder: 'left',  price: 300000,    cap: 15000,  white: 5, bomb: 15, shop: 'pro' },
  // Красный магазин (Red HQ) — у розового поля
  { id: 'ranger',  name: 'Наплечник Рейнджера',  shoulder: 'left',  price: 30000000,  cap: 150000, red: 35, crit: 8, atkRed: 2, shop: 'red' },
  { id: 'crimson', name: 'Багровый наплечник',   shoulder: 'left',  price: 200000000, cap: 250000, red: 50, bombRed: 20, atkRed: 3, crit: 10, shop: 'red' },
  // Синий магазин (Blue HQ) — у поля синих цветов
  { id: 'bucko',   name: 'Наплечник Бадди',      shoulder: 'right', price: 30000000,  cap: 150000, blue: 35, atkBlue: 2, shop: 'blue' },
  { id: 'cobalt',  name: 'Кобальтовый наплечник',shoulder: 'right', price: 200000000, cap: 250000, blue: 50, bombBlue: 20, atkBlue: 3, critPower: 100, shop: 'blue' },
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

// ---------------- Фрукты и крафты (блендер) ----------------
// Фрукты падают с маленьким шансом при копании родного поля либо с убийства мобов (как в оригинале)
const FRUITS = {
  seeds:      { id: 'seeds',      name: 'Семечки подсолнуха', field: 'sunflower',  color: '#ffd23f' },
  strawberry: { id: 'strawberry', name: 'Земляника',          field: 'strawberry', color: '#ff5a5a' },
  blueberry:  { id: 'blueberry',  name: 'Черника',            field: 'blueflower', color: '#7fb2ff' },
  pineapple:  { id: 'pineapple',  name: 'Ананас',             field: 'pineapple',  color: '#ffb84d' },
};
const FRUIT_DROP_CHANCE = 0.004; // за удар инструмента в родном поле фрукта
const FRUIT_MOB_CHANCE = 0.03;   // с любого моба — случайный фрукт

// Рецепты блендера — как в оригинале (вместо Королевского желе, которого у нас нет, — стоимость мёда)
const CRAFT_TIME = 300; // 5 минут, таймер идёт в игре; блендер крафтит по одному предмету за раз
const BLENDER = { x: 2180, y: 1620 }; // станция крафта на карте, у соснового леса
const CRAFTS = [
  { id: 'oil',          name: 'Масло',            fruit: 'seeds',      need: 50, honeyCost: 5000, buff: 'oil',          desc: '×1.2 к скорости пчёл и игрока на 10 минут' },
  { id: 'red_extract',  name: 'Красный экстракт', fruit: 'strawberry', need: 50, honeyCost: 5000, buff: 'red_extract',  desc: '×1.25 к красной пыльце на 10 минут' },
  { id: 'blue_extract', name: 'Синий экстракт',   fruit: 'blueberry',  need: 50, honeyCost: 5000, buff: 'blue_extract', desc: '×1.25 к синей пыльце на 10 минут' },
  { id: 'enzymes',      name: 'Энзимы',           fruit: 'pineapple',  need: 50, honeyCost: 5000, buff: 'enzymes',      desc: '×1.25 к мёду за пыльцу на 10 минут' },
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
  if (kind === 'moon') return 2000000; // у Лунного нет тиров — один амулет
  const i = AMULET_TIERS.findIndex(t => t.id === tierId);
  return Math.round(2000000 * Math.pow(10, i) * AMULET_KINDS[kind].priceMult);
}
// локации на карте
const MOON_GEN = { x: 2660, y: 610 };    // у подножия горы
const STAR_ALTAR = { x: 2930, y: 300 };  // вершина
const KING_BEETLE = { x: 640, y: 1690 }; // вход в логово жука между Грибным полем и полем синих цветов

// Реалм Королевского жука — отдельная локация-арена (вход через логово на карте)
const BOSS_REALM = { w: 960, h: 600, home: { x: 480, y: 220 }, exit: { x: 480, y: 525 } };
// ИИ босса: подходит близко, но не вплотную, запоминает позицию игрока, через 1-2с бьёт по ней и уходит домой
const BOSS_AI = { aggroRange: 400, stopRange: 150, slamRadius: 110, aimMin: 1.0, aimMax: 2.0, chaseSpeed: 95, returnSpeed: 70 };

// Магазины на карте — подходишь и открываешь по E; каждый продаёт свои товары (вкладка = tab)
const MAP_SHOPS = [
  { id: 'pro',  tab: 'guards', name: 'PRO SHOP',        sub: 'Наплечники',        x: 2260, y: 1420, hue: '#f2ede2', roof: '#d8d0bd' },
  { id: 'red',  tab: 'red',    name: 'КРАСНЫЙ МАГАЗИН', sub: 'Сила красных пчёл', x: 2740, y: 800,  hue: '#e86060', roof: '#c04545' },
  { id: 'blue', tab: 'blue',   name: 'СИНИЙ МАГАЗИН',   sub: 'Сила синих пчёл',   x: 1030, y: 1900, hue: '#6ba8ff', roof: '#4a80d0' },
];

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

