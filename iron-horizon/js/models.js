import * as THREE from '../vendor/three.module.js';

// All geometry is generated here. No downloaded models, images, logos, or audio are used.
const geometryCache = new Map();
const materialCache = new Map();

function boxGeometry(w, h, d) {
  const key = `b:${w}:${h}:${d}`;
  if (!geometryCache.has(key)) geometryCache.set(key, new THREE.BoxGeometry(w, h, d));
  return geometryCache.get(key);
}

function cylinderGeometry(rt, rb, h, segments = 12) {
  const key = `c:${rt}:${rb}:${h}:${segments}`;
  if (!geometryCache.has(key)) geometryCache.set(key, new THREE.CylinderGeometry(rt, rb, h, segments));
  return geometryCache.get(key);
}

function material(color, options = {}) {
  const key = `${color}:${options.metalness || 0}:${options.roughness ?? 0.72}:${options.transparent || false}:${options.opacity ?? 1}`;
  if (!materialCache.has(key)) {
    materialCache.set(key, new THREE.MeshStandardMaterial({
      color,
      metalness: options.metalness || 0,
      roughness: options.roughness ?? 0.72,
      transparent: options.transparent || false,
      opacity: options.opacity ?? 1,
      flatShading: options.flatShading || false,
    }));
  }
  return materialCache.get(key);
}

const COLORS = {
  track: 0x252a2c,
  rubber: 0x171b1d,
  steel: 0x596167,
  darkSteel: 0x343b40,
  glass: 0x8fd8e8,
  black: 0x111518,
  USA: 0x657b58,
  USSR: 0x59694e,
  Germany: 0x747258,
};

function addBox(parent, w, h, d, x, y, z, mat, rotation = null) {
  const mesh = new THREE.Mesh(boxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  if (rotation) mesh.rotation.set(rotation.x || 0, rotation.y || 0, rotation.z || 0);
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, rt, rb, h, segments, x, y, z, mat, rotation = null) {
  const mesh = new THREE.Mesh(cylinderGeometry(rt, rb, h, segments), mat);
  mesh.position.set(x, y, z);
  if (rotation) mesh.rotation.set(rotation.x || 0, rotation.y || 0, rotation.z || 0);
  parent.add(mesh);
  return mesh;
}

function addSphere(parent, radius, x, y, z, mat, scale = null, segments = 12) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, Math.max(6, segments / 2)), mat);
  mesh.position.set(x, y, z);
  if (scale) mesh.scale.set(scale.x, scale.y, scale.z);
  parent.add(mesh);
  return mesh;
}

function rodBetween(parent, a, b, radius, mat, segments = 6) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const delta = end.clone().sub(start);
  const mesh = new THREE.Mesh(cylinderGeometry(radius, radius, delta.length(), segments), mat);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  parent.add(mesh);
  return mesh;
}

// A prism with a sloped front plate. Front is local -Z.
function slopedHullGeometry(w, h, d, slope) {
  const x = w / 2;
  const z = d / 2;
  const vertices = new Float32Array([
    -x, 0, -z, x, 0, -z, x, 0, z, -x, 0, z,
    -x, h, -z + slope, x, h, -z + slope, x, h, z, -x, h, z,
  ]);
  const indices = [
    0, 2, 1, 0, 3, 2,
    4, 5, 6, 4, 6, 7,
    0, 1, 5, 0, 5, 4,
    3, 7, 6, 3, 6, 2,
    0, 4, 7, 0, 7, 3,
    1, 2, 6, 1, 6, 5,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function wedgeGeometry(w, h, d, frontWidth = 0.65) {
  const x = w / 2;
  const f = x * frontWidth;
  const z = d / 2;
  const vertices = new Float32Array([
    -x, 0, z, x, 0, z, f, 0, -z, -f, 0, -z,
    -x, h, z, x, h, z, f * 0.8, h, -z, -f * 0.8, h, -z,
  ]);
  const indices = [
    0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6,
    0, 3, 7, 0, 7, 4, 1, 5, 6, 1, 6, 2,
    0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function tankDimensions(tank) {
  const style = tank.style;
  const heavy = ['maus', 'tiger', 'tiger2', 'kv', 'is', 'is3'].includes(style);
  const light = ['hellcat', 'pt76', 'marder', 'bradley', 'bmp', 'stryker'].includes(style);
  const superHeavy = style === 'maus';
  return {
    width: superHeavy ? 3.9 : heavy ? 3.45 : light ? 2.8 : 3.0,
    length: superHeavy ? 10.2 : heavy ? 7.7 : light ? 5.8 : 6.5,
    hullHeight: superHeavy ? 1.65 : heavy ? 1.35 : light ? 0.85 : 1.05,
    trackHeight: light && style === 'stryker' ? 0.75 : 0.75,
    turretWidth: heavy ? 2.25 : light ? 1.65 : 1.95,
    turretHeight: heavy ? 1.0 : 0.78,
    turretLength: heavy ? 2.5 : 2.1,
  };
}

function addRunningGear(parent, tank, dims, mats, detailed = true) {
  const style = tank.style;
  const wheeled = style === 'stryker';
  const german = ['pz3', 'pz4', 'panther', 'tiger', 'tiger2', 'jgd_pz4', 'jagd_panther', 'stug', 'marder', 'maus'].includes(style);
  const sovietWide = ['t34', 'kv', 'is', 'is3', 't54', 't55', 't62', 't64', 't72', 't80', 't90'].includes(style);
  const wheelCount = wheeled ? 4 : german ? 7 : sovietWide ? 5 : 6;
  const wheelRadius = wheeled ? 0.48 : german ? 0.36 : 0.4;
  const trackLength = dims.length * 0.91;
  const sideX = dims.width / 2 + 0.18;
  const wheelGeometry = cylinderGeometry(wheelRadius, wheelRadius, wheeled ? 0.34 : 0.24, detailed ? 12 : 8);
  const wheelMaterial = mats.rubber;
  const rows = german && !wheeled ? 2 : 1;
  const wheelsPerSide = wheelCount * rows;
  const wheelMesh = new THREE.InstancedMesh(wheelGeometry, wheelMaterial, wheelsPerSide * 2);
  wheelMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const dummy = new THREE.Object3D();
  let index = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < wheelCount; i++) {
        const z = -trackLength / 2 + wheelRadius + (trackLength - wheelRadius * 2) * (i / Math.max(1, wheelCount - 1));
        const x = side * sideX + (rows === 2 ? (row - 0.5) * 0.22 : 0);
        dummy.position.set(x, dims.trackHeight * 0.55, z);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        wheelMesh.setMatrixAt(index++, dummy.matrix);
      }
    }
  }
  wheelMesh.instanceMatrix.needsUpdate = true;
  parent.add(wheelMesh);

  if (!wheeled) {
    for (const side of [-1, 1]) {
      addBox(parent, 0.38, 0.52, trackLength, side * sideX, dims.trackHeight * 0.52, 0, mats.track);
      addBox(parent, 0.52, 0.12, trackLength * 0.96, side * sideX, dims.trackHeight + 0.12, 0, mats.darkSteel);
      if (detailed) {
        const linkCount = Math.max(10, Math.round(trackLength / 0.42));
        const links = new THREE.InstancedMesh(boxGeometry(0.48, 0.1, 0.3), mats.track, linkCount * 2);
        let linkIndex = 0;
        for (let i = 0; i < linkCount; i++) {
          const z = -trackLength / 2 + (i + 0.5) * trackLength / linkCount;
          for (const y of [dims.trackHeight + 0.2, 0.12]) {
            dummy.position.set(side * sideX, y, z);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            links.setMatrixAt(linkIndex++, dummy.matrix);
          }
        }
        links.instanceMatrix.needsUpdate = true;
        parent.add(links);
      }
      addBox(parent, 0.65, 0.12, dims.length * 0.92, side * (dims.width / 2 + 0.12), dims.trackHeight + 0.35, 0, mats.hull);
    }
  } else {
    // Stryker and other wheeled vehicles use visible hubs instead of continuous tracks.
    for (const side of [-1, 1]) addBox(parent, 0.25, 0.25, dims.length * 0.8, side * sideX, dims.trackHeight * 0.55, 0, mats.darkSteel);
  }
}

function addEngineDeck(parent, tank, dims, y, mats, detailed = true) {
  const rearZ = dims.length * 0.29;
  addBox(parent, dims.width * 0.78, 0.12, dims.length * 0.25, 0, y + 0.08, rearZ, mats.darkSteel);
  if (detailed) {
    for (let i = -2; i <= 2; i++) {
      addBox(parent, dims.width * 0.1, 0.04, dims.length * 0.18, i * dims.width * 0.13, y + 0.16, rearZ, mats.steel);
    }
    addCylinder(parent, 0.12, 0.12, 0.65, 8, -dims.width * 0.28, y + 0.25, dims.length * 0.43, mats.black, { x: Math.PI / 2 });
    addCylinder(parent, 0.12, 0.12, 0.65, 8, dims.width * 0.28, y + 0.25, dims.length * 0.43, mats.black, { x: Math.PI / 2 });
  }
}

function addTankDetails(turret, tank, dims, mats, detailed = true) {
  const features = tank.features || [];
  const turretY = dims.turretHeight * 0.5;
  if (detailed) {
    // Optics, periscopes, antennas, and smoke launchers are separate readable shapes.
    addBox(turret, 0.32, 0.18, 0.28, -dims.turretWidth * 0.28, turretY + 0.12, -dims.turretLength * 0.28, mats.glass);
    addCylinder(turret, 0.1, 0.1, 0.22, 8, dims.turretWidth * 0.28, turretY + 0.16, -dims.turretLength * 0.22, mats.darkSteel);
    rodBetween(turret, [dims.turretWidth * 0.35, turretY, dims.turretLength * 0.25], [dims.turretWidth * 0.42, turretY + 1.25, dims.turretLength * 0.35], 0.018, mats.black, 5);
    if (features.some((f) => f.includes('smoke')) || tank.tier >= 7) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          addCylinder(turret, 0.075, 0.075, 0.28, 8, side * (dims.turretWidth * 0.48), turretY + 0.05, -0.25 + i * 0.22, mats.darkSteel, { x: Math.PI / 2, z: side * 0.25 });
        }
      }
    }
    if (features.some((f) => f.includes('ERA'))) {
      const eraMat = material(0x4c5548, { roughness: 0.9 });
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          addBox(turret, 0.28, 0.22, 0.38, side * (dims.turretWidth * 0.5), turretY + 0.02, -0.65 + i * 0.42, eraMat, { z: side * 0.12 });
        }
      }
      addBox(turret, dims.turretWidth * 0.65, 0.2, 0.32, 0, turretY + 0.18, -dims.turretLength * 0.48, eraMat);
    }
    if (features.some((f) => f.includes('bustle'))) {
      addBox(turret, dims.turretWidth * 0.8, 0.35, 0.65, 0, turretY, dims.turretLength * 0.62, mats.darkSteel);
      for (let i = -2; i <= 2; i++) addBox(turret, 0.04, 0.4, 0.68, i * dims.turretWidth * 0.15, turretY + 0.02, dims.turretLength * 0.64, mats.steel);
    }
  }
}

function makeTurret(tank, dims, mats, detailed = true) {
  const style = tank.style;
  const group = new THREE.Group();
  const w = dims.turretWidth;
  const h = dims.turretHeight;
  const d = dims.turretLength;
  const rounded = ['sherman', 'wolverine', 'pershing', 'patton', 'kv'].includes(style);
  const lowDome = ['t34', 't54', 't55', 't62', 't64', 't72', 't80', 't90', 'is3', 'bmp', 'pt76'].includes(style);
  const faceted = ['abrams', 'leopard1', 'leopard2', 't72', 't80', 't90'].includes(style);
  const casemate = ['jgd_pz4', 'jagd_panther', 'stug', 'marder'].includes(style);

  if (casemate) {
    const geometry = slopedHullGeometry(w, h, d, d * 0.35);
    const mesh = new THREE.Mesh(geometry, mats.hull);
    mesh.position.y = 0;
    group.add(mesh);
  } else if (rounded) {
    addSphere(group, 1, 0, h * 0.35, 0, mats.hull, { x: w * 0.55, y: h * 0.65, z: d * 0.58 }, detailed ? 16 : 8);
    addCylinder(group, w * 0.42, w * 0.5, h * 0.5, detailed ? 16 : 8, 0, h * 0.1, 0, mats.hull);
  } else if (lowDome) {
    addSphere(group, 1, 0, h * 0.2, 0, mats.hull, { x: w * 0.55, y: h * 0.55, z: d * 0.58 }, detailed ? 16 : 8);
  } else if (faceted) {
    const geometry = style.startsWith('leopard') ? wedgeGeometry(w, h, d, 0.72) : wedgeGeometry(w, h, d, 0.85);
    const mesh = new THREE.Mesh(geometry, mats.hull);
    mesh.position.y = 0;
    group.add(mesh);
  } else {
    addBox(group, w, h, d, 0, h * 0.45, 0, mats.hull);
    addBox(group, w * 0.82, h * 0.18, d * 0.82, 0, h * 0.94, 0, mats.hull);
  }

  if (['wolverine', 'hellcat', 'marder'].includes(style)) {
    addBox(group, w * 0.68, 0.08, d * 0.58, 0, h * 0.92, 0.05, mats.black);
    addBox(group, w * 0.72, 0.12, 0.12, 0, h * 0.96, -d * 0.28, mats.darkSteel);
  }
  if (style === 'ontos') {
    addBox(group, w * 0.9, 0.18, d * 0.9, 0, h * 0.2, 0, mats.darkSteel);
    for (const x of [-0.65, -0.39, -0.13, 0.13, 0.39, 0.65]) {
      addCylinder(group, 0.11, 0.11, 1.25, 10, x, h * 0.65, -0.25, mats.darkSteel, { x: Math.PI / 2 });
    }
  }
  if (style === 'bradley' || style === 'bmp') {
    addBox(group, 0.42, 0.42, 1.25, w * 0.36, h * 0.65, 0.15, mats.darkSteel, { x: -0.25 });
    addCylinder(group, 0.12, 0.12, 0.8, 8, -w * 0.28, h * 0.65, -0.3, mats.steel, { x: Math.PI / 2 });
  }

  const gun = new THREE.Group();
  const caliber = Math.max(20, tank.caliber || 75);
  const barrelLength = Math.min(6.4, 1.8 + caliber / 55 + (tank.tier || 1) * 0.08);
  const barrelRadius = Math.max(0.055, Math.min(0.18, caliber / 650));
  const mantlet = addBox(gun, w * 0.34, h * 0.38, 0.35, 0, h * 0.42, -d * 0.52, mats.darkSteel);
  mantlet.rotation.x = -0.08;
  addCylinder(gun, barrelRadius * 0.82, barrelRadius, barrelLength, detailed ? 10 : 6, 0, h * 0.42, -d * 0.52 - barrelLength / 2, mats.steel, { x: Math.PI / 2 });
  if (caliber >= 88 || (tank.features || []).some((f) => f.includes('muzzle'))) {
    addCylinder(gun, barrelRadius * 1.35, barrelRadius * 1.35, 0.32, 8, 0, h * 0.42, -d * 0.52 - barrelLength, mats.darkSteel, { x: Math.PI / 2 });
  }
  if (caliber <= 40) {
    // Automatic cannon barrel and ammunition feed.
    addBox(gun, 0.22, 0.25, 0.65, 0.35, h * 0.35, -d * 0.35, mats.darkSteel);
  }
  group.add(gun);
  group.userData.gun = gun;
  group.userData.casemate = casemate;
  addTankDetails(group, tank, dims, mats, detailed);
  return group;
}

function buildTankHigh(tank, team) {
  const group = new THREE.Group();
  const dims = tankDimensions(tank);
  const baseColor = COLORS[tank.nation] || 0x68705a;
  const mats = {
    hull: material(baseColor, { roughness: 0.88 }),
    darkSteel: material(COLORS.darkSteel, { metalness: 0.35 }),
    steel: material(COLORS.steel, { metalness: 0.55, roughness: 0.48 }),
    track: material(COLORS.track, { metalness: 0.4 }),
    rubber: material(COLORS.rubber, { roughness: 0.95 }),
    glass: material(COLORS.glass, { metalness: 0.25, roughness: 0.2, transparent: true, opacity: 0.8 }),
    black: material(COLORS.black),
  };
  const sloped = ['t34', 'is', 'is3', 't54', 't55', 't62', 't64', 't72', 't80', 't90', 'panther', 'jagd_panther', 'bmp', 'pt76', 'abrams', 'leopard1', 'leopard2'].includes(tank.style);
  const rounded = ['sherman', 'wolverine', 'pershing', 'patton'].includes(tank.style);
  const hullY = dims.trackHeight + dims.hullHeight / 2;
  if (sloped) {
    const hull = new THREE.Mesh(slopedHullGeometry(dims.width, dims.hullHeight, dims.length, dims.length * 0.22), mats.hull);
    hull.position.y = dims.trackHeight;
    group.add(hull);
  } else {
    addBox(group, dims.width, dims.hullHeight, dims.length, 0, hullY, 0, mats.hull);
    if (rounded) addSphere(group, 1, 0, hullY + 0.05, -dims.length * 0.38, mats.hull, { x: dims.width * 0.48, y: dims.hullHeight * 0.48, z: dims.length * 0.18 }, 16);
  }
  // Upper hull and nose plates make the silhouette readable from gameplay distance.
  addBox(group, dims.width * 0.88, 0.16, dims.length * 0.72, 0, dims.trackHeight + dims.hullHeight + 0.03, dims.length * 0.06, mats.hull);
  addRunningGear(group, tank, dims, mats, true);
  addEngineDeck(group, tank, dims, dims.trackHeight + dims.hullHeight, mats, true);
  const turret = makeTurret(tank, dims, mats, true);
  turret.position.set(0, dims.trackHeight + dims.hullHeight + 0.12, tank.style === 't34' || tank.style === 'panther' ? -0.25 : 0.15);
  group.add(turret);
  if ((tank.features || []).some((feature) => feature.includes('schürzen'))) {
    for (const side of [-1, 1]) addBox(group, 0.06, 0.65, dims.length * 0.72, side * (dims.width / 2 + 0.48), dims.trackHeight + 0.65, 0.1, mats.darkSteel);
  }
  // Original team identification panels, deliberately without national insignia.
  const teamColor = team === 'blue' ? 0x5ea7ff : 0xff7b62;
  addBox(group, 0.5, 0.08, 0.35, -dims.width * 0.28, dims.trackHeight + dims.hullHeight + 0.16, dims.length * 0.22, material(teamColor));
  group.userData = { dims, turret, mats };
  return group;
}

function buildTankLow(tank, team) {
  const group = new THREE.Group();
  const dims = tankDimensions(tank);
  const mats = {
    hull: material(COLORS[tank.nation] || 0x68705a),
    darkSteel: material(COLORS.darkSteel),
    steel: material(COLORS.steel),
    track: material(COLORS.track),
    rubber: material(COLORS.rubber),
    glass: material(COLORS.glass),
    black: material(COLORS.black),
  };
  addBox(group, dims.width, dims.hullHeight, dims.length, 0, dims.trackHeight + dims.hullHeight / 2, 0, mats.hull);
  addRunningGear(group, tank, dims, mats, false);
  const turret = makeTurret(tank, dims, mats, false);
  turret.position.set(0, dims.trackHeight + dims.hullHeight + 0.12, 0.15);
  group.add(turret);
  group.userData = { dims, turret, mats };
  return group;
}

export function createTankModel(tank, team = 'blue') {
  const root = new THREE.Group();
  root.name = `tank:${tank.name}`;
  const high = buildTankHigh(tank, team);
  const low = buildTankLow(tank, team);
  const lod = new THREE.LOD();
  lod.addLevel(high, 0);
  lod.addLevel(low, 170);
  root.add(lod);
  root.userData = {
    kind: 'tank', spec: tank, high, low, lod,
    turrets: [high.userData.turret, low.userData.turret],
    dims: high.userData.dims,
  };
  return root;
}

function aircraftDimensions(spec) {
  const bomber = spec.role === 'bomber';
  const large = bomber || spec.tier >= 8;
  return {
    length: large ? 15 : spec.era === 'piston' ? 9 : 12,
    span: large ? 22 : spec.era === 'piston' ? 11 : 9,
    radius: large ? 0.85 : 0.55,
  };
}

function addWing(parent, span, chord, x, y, z, sweep, mat, vertical = false) {
  const wing = addBox(parent, vertical ? 0.12 : span / 2, vertical ? span / 2 : 0.12, chord, x, y, z, mat);
  wing.rotation.y = sweep;
  if (vertical) wing.rotation.z = Math.PI / 2;
  return wing;
}

function buildAircraftHigh(spec, team) {
  const group = new THREE.Group();
  const dims = aircraftDimensions(spec);
  const base = spec.nation === 'USA' ? 0x718078 : spec.nation === 'USSR' ? 0x68765e : 0x7b785f;
  const mats = {
    body: material(base, { metalness: 0.25, roughness: 0.62 }),
    dark: material(COLORS.darkSteel, { metalness: 0.55 }),
    steel: material(COLORS.steel, { metalness: 0.65, roughness: 0.4 }),
    glass: material(COLORS.glass, { transparent: true, opacity: 0.65, roughness: 0.15 }),
    black: material(COLORS.black),
    team: material(team === 'blue' ? 0x5ea7ff : 0xff7b62),
  };
  const length = dims.length;
  const radius = dims.radius;
  addCylinder(group, radius * 0.72, radius, length * 0.78, 12, 0, 0, 0, mats.body, { x: Math.PI / 2 });
  addCylinder(group, 0.03, radius * 0.72, length * 0.22, 12, 0, 0, -length * 0.5, mats.body, { x: -Math.PI / 2 });
  if (spec.era === 'piston') {
    addBox(group, dims.span, 0.14, length * 0.19, 0, -0.05, 0.3, mats.body);
  } else {
    addWing(group, dims.span * 0.48, length * 0.17, -dims.span * 0.25, -0.04, 0.25, -0.28, mats.body);
    addWing(group, dims.span * 0.48, length * 0.17, dims.span * 0.25, -0.04, 0.25, 0.28, mats.body);
  }
  addBox(group, dims.span * 0.36, 0.1, length * 0.12, 0, 0.05, length * 0.39, mats.body);
  addBox(group, 0.12, dims.span * 0.22, length * 0.13, 0, dims.span * 0.1, length * 0.39, mats.body);
  addSphere(group, 0.5, 0, radius * 0.65, -length * 0.17, mats.glass, { x: 0.75, y: 0.55, z: 1.8 }, 12);
  addBox(group, dims.span * 0.7, 0.04, 0.28, 0, 0.02, 0.3, mats.team);
  const propeller = new THREE.Group();
  if (spec.era === 'piston') {
    addCylinder(group, radius * 0.7, radius * 0.85, length * 0.18, 12, 0, 0, -length * 0.42, mats.dark, { x: Math.PI / 2 });
    propeller.position.set(0, 0, -length * 0.59);
    addBox(propeller, 0.16, dims.span * 0.42, 0.08, 0, 0, 0, mats.black);
    addBox(propeller, dims.span * 0.42, 0.16, 0.08, 0, 0, 0, mats.black);
    group.add(propeller);
  } else {
    for (const x of [-radius * 0.48, radius * 0.48]) {
      addCylinder(group, radius * 0.28, radius * 0.38, length * 0.18, 10, x, 0, length * 0.43, mats.dark, { x: Math.PI / 2 });
      addCylinder(group, radius * 0.2, radius * 0.2, 0.08, 10, x, 0, length * 0.53, mats.black, { x: Math.PI / 2 });
    }
  }
  const gear = new THREE.Group();
  for (const x of [-dims.span * 0.18, dims.span * 0.18]) {
    rodBetween(gear, [x, -0.1, 0], [x, -0.85, 0], 0.045, mats.steel);
    addCylinder(gear, 0.18, 0.18, 0.12, 10, x, -0.9, 0, mats.black, { z: Math.PI / 2 });
  }
  gear.visible = false;
  group.add(gear);
  // Underwing stores are original simple geometry and double as visible ordnance hardpoints.
  if (spec.irMissiles || spec.radarMissiles || spec.rockets) {
    for (const side of [-1, 1]) {
      const store = addCylinder(group, 0.1, 0.1, 1.5, 8, side * dims.span * 0.28, -0.28, 0.25, mats.dark, { x: Math.PI / 2 });
      store.rotation.z = side * 0.03;
      addBox(group, 0.04, 0.35, 0.42, side * dims.span * 0.28, -0.28, 0.85, mats.steel);
    }
  }
  group.userData = { dims, propeller, gear, mats };
  return group;
}

function buildAircraftLow(spec, team) {
  const group = new THREE.Group();
  const dims = aircraftDimensions(spec);
  const mats = { body: material(COLORS[spec.nation] || 0x68765e), dark: material(COLORS.darkSteel), steel: material(COLORS.steel), glass: material(COLORS.glass), black: material(COLORS.black), team: material(team === 'blue' ? 0x5ea7ff : 0xff7b62) };
  addCylinder(group, dims.radius * 0.8, dims.radius, dims.length * 0.8, 8, 0, 0, 0, mats.body, { x: Math.PI / 2 });
  addBox(group, dims.span, 0.14, dims.length * 0.2, 0, 0, 0.2, mats.body);
  addBox(group, dims.span * 0.36, 0.1, dims.length * 0.12, 0, 0.05, dims.length * 0.39, mats.body);
  addBox(group, 0.12, dims.span * 0.22, dims.length * 0.13, 0, dims.span * 0.1, dims.length * 0.39, mats.body);
  group.userData = { dims, propeller: null, gear: null, mats };
  return group;
}

export function createAircraftModel(spec, team = 'blue') {
  const root = new THREE.Group();
  root.name = `aircraft:${spec.name}`;
  const high = buildAircraftHigh(spec, team);
  const low = buildAircraftLow(spec, team);
  const lod = new THREE.LOD();
  lod.addLevel(high, 0);
  lod.addLevel(low, 240);
  root.add(lod);
  root.userData = { kind: 'aircraft', spec, high, low, lod, propellers: [high.userData.propeller, low.userData.propeller].filter(Boolean), gears: [high.userData.gear, low.userData.gear].filter(Boolean), dims: high.userData.dims };
  return root;
}

export function createSPAAModel(nation = 'USA', team = 'blue') {
  const root = new THREE.Group();
  const body = material(COLORS[nation] || 0x68705a);
  const dark = material(COLORS.darkSteel, { metalness: 0.4 });
  const steel = material(COLORS.steel, { metalness: 0.6 });
  addBox(root, 2.5, 0.8, 5.5, 0, 0.85, 0, body);
  addBox(root, 2.2, 1.0, 1.7, 0, 1.65, -1.5, body);
  addBox(root, 1.8, 0.45, 0.08, 0, 1.8, -2.38, material(COLORS.glass, { transparent: true, opacity: 0.7 }));
  for (const side of [-1, 1]) for (const z of [-1.7, 1.7]) addCylinder(root, 0.48, 0.48, 0.3, 12, side * 1.35, 0.5, z, material(COLORS.rubber), { z: Math.PI / 2 });
  const turret = new THREE.Group();
  turret.position.set(0, 1.55, 0.7);
  addBox(turret, 1.4, 0.55, 1.4, 0, 0, 0, dark);
  for (const x of [-0.35, 0.35]) addCylinder(turret, 0.07, 0.07, 2.4, 8, x, 0.15, -1.25, steel, { x: Math.PI / 2 });
  const dish = addCylinder(turret, 0.65, 0.65, 0.12, 16, 0, 0.8, 0.3, steel, { x: Math.PI / 2 });
  dish.scale.y = 0.25;
  root.add(turret);
  root.userData = { kind: 'spaa', turret, turrets: [turret], dims: { width: 2.8, length: 5.5 } };
  return root;
}

export function createCaptureMarker(color = 0x69a7ff) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(5.5, 6.0, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  group.add(ring);
  const pole = new THREE.Mesh(cylinderGeometry(0.08, 0.08, 5, 8), material(0x353b40));
  pole.position.y = 2.5;
  group.add(pole);
  const flag = new THREE.Mesh(boxGeometry(1.8, 0.9, 0.06), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  flag.position.set(0.9, 4.3, 0);
  group.add(flag);
  group.userData = { ring, flag };
  return group;
}

export function createTerrainTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#596449';
  context.fillRect(0, 0, 256, 256);
  let seed = 1337;
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 1800; i++) {
    const redNoise = Math.floor(random() * 35);
    const greenNoise = Math.floor(random() * 35);
    context.fillStyle = `rgba(${40 + redNoise},${65 + greenNoise},${35 + redNoise},0.22)`;
    context.fillRect(random() * 256, random() * 256, 1 + random() * 4, 1 + random() * 4);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(80, 80);
  return texture;
}
