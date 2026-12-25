import * as THREE from 'three';
import { EnvironmentId, LightingMood } from '../types';
import {
  createCheckerTexture,
  createConcreteTileTexture,
  createDeckTileTexture,
  createPoolTileTexture,
  createStudTexture,
  createWoodPlankTexture,
} from './textures';

export interface EnvironmentPalette {
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
}

export function getLightingPalette(env: EnvironmentId, mood: LightingMood): EnvironmentPalette {
  if (mood === 'flat_machinima' || (env === 'suburban' && mood === 'golden')) {
    return {
      skyColor: '#7EC8FF',
      fogColor: '#BCE2FF',
      fogNear: 52,
      fogFar: 155,
      hemiSky: '#F0F9FF',
      hemiGround: '#A7D79C',
      hemiIntensity: 1.4,
      keyColor: '#FFFFFF',
      keyIntensity: 1.72,
      rimColor: '#BAE6FD',
      rimIntensity: 0.65,
    };
  }
  if (mood === 'pool_day' || (env === 'school_pool' && mood === 'golden')) {
    return {
      skyColor: '#67B7FF',
      fogColor: '#A6D7FF',
      fogNear: 42,
      fogFar: 130,
      hemiSky: '#DDF2FF',
      hemiGround: '#8FC8D8',
      hemiIntensity: 1.05,
      keyColor: '#FFF9E8',
      keyIntensity: 2.35,
      rimColor: '#90E0FF',
      rimIntensity: 0.95,
    };
  }
  if (mood === 'midnight') {
    return {
      skyColor: '#0f172a',
      fogColor: '#0f172a',
      fogNear: 28,
      fogFar: 90,
      hemiSky: '#3b82f6',
      hemiGround: '#1e1b2e',
      hemiIntensity: 0.72,
      keyColor: '#93c5fd',
      keyIntensity: 2.0,
      rimColor: '#f59e0b',
      rimIntensity: 1.6,
    };
  }
  if (mood === 'sunset') {
    return {
      skyColor: '#c2593f',
      fogColor: '#d97852',
      fogNear: 30,
      fogFar: 95,
      hemiSky: '#fbbf24',
      hemiGround: '#3b2434',
      hemiIntensity: 0.85,
      keyColor: '#ffd2a1',
      keyIntensity: 2.5,
      rimColor: '#60a5fa',
      rimIntensity: 1.2,
    };
  }
  if (mood === 'studio') {
    return {
      skyColor: '#cbd5e1',
      fogColor: '#cbd5e1',
      fogNear: 35,
      fogFar: 100,
      hemiSky: '#f8fafc',
      hemiGround: '#64748b',
      hemiIntensity: 0.95,
      keyColor: '#ffffff',
      keyIntensity: 2.2,
      rimColor: '#93c5fd',
      rimIntensity: 1.1,
    };
  }
  // Golden default tailored per world
  if (env === 'neon_obby') {
    return {
      skyColor: '#1e293b',
      fogColor: '#1e293b',
      fogNear: 26,
      fogFar: 88,
      hemiSky: '#60a5fa',
      hemiGround: '#1e293b',
      hemiIntensity: 0.78,
      keyColor: '#fef08a',
      keyIntensity: 2.1,
      rimColor: '#38bdf8',
      rimIntensity: 1.5,
    };
  }
  if (env === 'city_rooftop') {
    return {
      skyColor: '#d98a5f',
      fogColor: '#e29e74',
      fogNear: 34,
      fogFar: 110,
      hemiSky: '#fde68a',
      hemiGround: '#475569',
      hemiIntensity: 0.9,
      keyColor: '#fff1d6',
      keyIntensity: 2.5,
      rimColor: '#60a5fa',
      rimIntensity: 1.1,
    };
  }
  if (env === 'dojo') {
    return {
      skyColor: '#f3d2b3',
      fogColor: '#e8c4a4',
      fogNear: 30,
      fogFar: 92,
      hemiSky: '#fef3c7',
      hemiGround: '#5c4033',
      hemiIntensity: 0.88,
      keyColor: '#ffdfb0',
      keyIntensity: 2.4,
      rimColor: '#fb7185',
      rimIntensity: 1.1,
    };
  }
  // baseplate golden day
  return {
    skyColor: '#7db9e8',
    fogColor: '#9ccae8',
    fogNear: 36,
    fogFar: 115,
    hemiSky: '#bfe0ff',
    hemiGround: '#4e7d47',
    hemiIntensity: 0.9,
    keyColor: '#fff3d6',
    keyIntensity: 2.4,
    rimColor: '#93c5fd',
    rimIntensity: 1.0,
  };
}

export function buildEnvironment(env: EnvironmentId, maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();

  if (env === 'suburban') {
    // Clean bright low-poly suburban lawn, street, sidewalks, picket fences & houses
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x6ec35e, roughness: 0.92, metalness: 0.0 });
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(160, 1.2, 160), lawnMat);
    lawn.position.set(0, -0.62, 0);
    lawn.receiveShadow = true;
    group.add(lawn);

    // Asphalt suburban road running across the front stage edge
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.88, metalness: 0.02 });
    const road = new THREE.Mesh(new THREE.BoxGeometry(160, 0.08, 10.5), roadMat);
    road.position.set(0, -0.01, 4.8);
    road.receiveShadow = true;
    group.add(road);

    // Crisp dashed yellow center lane markings
    const dashMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.72 });
    for (let dx = -44; dx <= 44; dx += 6.5) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.09, 0.28), dashMat);
      dash.position.set(dx, 0.0, 4.8);
      group.add(dash);
    }

    // Concrete sidewalk slabs separating the street and front yards
    const walkMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.82, metalness: 0.0 });
    const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(160, 0.14, 3.8), walkMat);
    sidewalk.position.set(0, 0.04, -1.6);
    sidewalk.receiveShadow = true;
    group.add(sidewalk);

    // Curb lip
    const curb = new THREE.Mesh(new THREE.BoxGeometry(160, 0.2, 0.35), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 }));
    curb.position.set(0, 0.05, 0.35);
    group.add(curb);

    // Driveways leading to each house garage
    const driveMat = new THREE.MeshStandardMaterial({ color: 0xcfd8e3, roughness: 0.84 });
    const driveL = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 12.5), driveMat);
    driveL.position.set(-14.2, 0.03, -9.2);
    driveL.receiveShadow = true;
    const driveR = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 12.5), driveMat);
    driveR.position.set(14.2, 0.03, -9.2);
    driveR.receiveShadow = true;
    // Front concrete entry path for center hero house
    const centerPath = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 10.6), driveMat);
    centerPath.position.set(0, 0.03, -8.5);
    centerPath.receiveShadow = true;
    group.add(driveL, driveR, centerPath);

    // Helper for clean low-poly suburban houses
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 });
    const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.28, metalness: 0.18 });
    const chimneyMat = new THREE.MeshStandardMaterial({ color: 0x9c5a4c, roughness: 0.85 });

    const makeHouse = (
      hx: number,
      hz: number,
      wallHex: number,
      roofHex: number,
      doorHex: number,
      garageSide: -1 | 1
    ) => {
      const h = new THREE.Group();
      h.position.set(hx, 0, hz);

      const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.78 });
      const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.82 });
      const doorMat = new THREE.MeshStandardMaterial({ color: doorHex, roughness: 0.6 });

      // Main house body
      const body = new THREE.Mesh(new THREE.BoxGeometry(12.2, 7.6, 9.2), wallMat);
      body.position.set(0, 3.8, 0);
      body.castShadow = true;
      body.receiveShadow = true;
      h.add(body);

      // Pitched gabled roof (triangular prism via 4-sided cone stretched or rotated box)
      const roof = new THREE.Mesh(new THREE.ConeGeometry(8.9, 4.4, 4), roofMat);
      roof.scale.set(1.22, 1, 0.94);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(0, 9.6, 0);
      roof.castShadow = true;
      h.add(roof);

      // White fascia eaves band
      const eaves = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.45, 9.9), whiteMat);
      eaves.position.set(0, 7.55, 0);
      h.add(eaves);

      // Attached garage wing
      const garageX = garageSide * 8.1;
      const gBody = new THREE.Mesh(new THREE.BoxGeometry(5.8, 5.2, 7.6), wallMat);
      gBody.position.set(garageX, 2.6, 0.6);
      gBody.castShadow = true;
      gBody.receiveShadow = true;
      const gRoof = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.6, 8.2), roofMat);
      gRoof.position.set(garageX, 5.35, 0.6);
      const gDoor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.6, 0.22), whiteMat);
      gDoor.position.set(garageX, 1.85, 4.42);
      h.add(gBody, gRoof, gDoor);
      // Horizontal garage door grooves
      for (let r = 0; r < 3; r += 1) {
        const groove = new THREE.Mesh(
          new THREE.BoxGeometry(4.2, 0.08, 0.25),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 })
        );
        groove.position.set(garageX, 1.0 + r * 0.95, 4.43);
        h.add(groove);
      }

      // Porch step + awning
      const porch = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 2.0), whiteMat);
      porch.position.set(0, 0.18, 5.2);
      const pAwning = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.35, 2.2), roofMat);
      pAwning.position.set(0, 4.1, 5.3);
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.9, 0.24), whiteMat);
      postL.position.set(-1.9, 2.1, 6.0);
      const postR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.9, 0.24), whiteMat);
      postR.position.set(1.9, 2.1, 6.0);
      h.add(porch, pAwning, postL, postR);

      // Front door
      const door = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.4, 0.24), doorMat);
      door.position.set(0, 1.85, 4.62);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.3 }));
      knob.position.set(0.65, 1.8, 4.8);
      h.add(door, knob);

      // Framed 2x2 windows upstairs & downstairs
      const winPos = [
        [-3.6, 2.5],
        [3.6, 2.5],
        [-3.6, 5.7],
        [0, 5.7],
        [3.6, 5.7],
      ];
      winPos.forEach(([wx, wy]) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.05, 0.2), whiteMat);
        frame.position.set(wx, wy, 4.6);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.65, 0.24), winGlassMat);
        glass.position.set(wx, wy, 4.61);
        const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.11, 0.28), whiteMat);
        crossH.position.set(wx, wy, 4.62);
        const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.7, 0.28), whiteMat);
        crossV.position.set(wx, wy, 4.62);
        h.add(frame, glass, crossH, crossV);
      });

      // Chimney
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.8, 1.4), chimneyMat);
      chimney.position.set(-garageSide * 3.8, 10.6, -1.6);
      chimney.castShadow = true;
      h.add(chimney);

      return h;
    };

    // Main center hero suburban house (warm cream + slate-red door)
    group.add(makeHouse(0, -18.8, 0xfff5e4, 0x475569, 0xb91c1c, 1));
    // Neighbor houses flanking left & right for real street depth
    group.add(makeHouse(-21.5, -19.2, 0xdbeafe, 0x52525b, 0x1d4ed8, 1));
    group.add(makeHouse(23.5, -19.0, 0xfef3c7, 0x6b4f3b, 0x0f766e, -1));

    // Classic white picket fence bordering the front yard
    const addFenceRun = (startX: number, endX: number, z: number) => {
      const len = Math.abs(endX - startX);
      const midX = (startX + endX) / 2;
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.14), whiteMat);
      railTop.position.set(midX, 1.25, z);
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.14), whiteMat);
      railBot.position.set(midX, 0.55, z);
      group.add(railTop, railBot);
      const step = 0.72;
      for (let fx = Math.min(startX, endX); fx <= Math.max(startX, endX); fx += step) {
        const picket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.55, 0.16), whiteMat);
        picket.position.set(fx, 0.78, z);
        picket.castShadow = true;
        group.add(picket);
      }
    };
    addFenceRun(-10.8, -2.1, -4.1);
    addFenceRun(2.1, 10.8, -4.1);

    // Classic red/blue suburban mailbox by the curb
    const mailboxPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 2.1, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.85 })
    );
    mailboxPost.position.set(3.4, 1.05, -0.35);
    mailboxPost.castShadow = true;
    const mailboxBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.52, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 })
    );
    mailboxBody.position.set(3.4, 2.18, -0.35);
    const mailFlag = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.48, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })
    );
    mailFlag.position.set(3.78, 2.38, -0.2);
    group.add(mailboxPost, mailboxBody, mailFlag);

    // Clean low-poly streetlamp on left corner
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 });
    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 7.6, 8), poleMat);
    lampPost.position.set(-7.6, 3.8, -0.6);
    lampPost.castShadow = true;
    const lampArm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.18), poleMat);
    lampArm.position.set(-6.9, 7.55, -0.6);
    const lampBulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.35, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.35 })
    );
    lampBulb.position.set(-6.2, 7.35, -0.6);
    group.add(lampPost, lampArm, lampBulb);

    // Crisp low-poly suburban trees & shrubs
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x785032, roughness: 0.9 });
    const foliageA = new THREE.MeshStandardMaterial({ color: 0x3fa34d, roughness: 0.8 });
    const foliageB = new THREE.MeshStandardMaterial({ color: 0x52b768, roughness: 0.78 });
    [
      [-9.5, -9.2, 1.05],
      [9.4, -9.0, 1.15],
      [-17.8, -6.2, 0.92],
      [19.2, -6.5, 1.0],
    ].forEach(([tx, tz, ts], i) => {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(ts);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 3.8, 7), trunkMat);
      trunk.position.y = 1.9;
      trunk.castShadow = true;
      const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), i % 2 === 0 ? foliageA : foliageB);
      crown1.position.y = 4.9;
      crown1.castShadow = true;
      const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), i % 2 === 0 ? foliageB : foliageA);
      crown2.position.set(0.6, 6.2, -0.3);
      tree.add(trunk, crown1, crown2);
      group.add(tree);
    });

    // Neat front-yard shrubs along the picket fence
    [
      [-5.6, -5.2],
      [-3.9, -5.2],
      [3.9, -5.2],
      [5.8, -5.2],
    ].forEach(([sx, sz], i) => {
      const bush = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.95, 1.05),
        i % 2 === 0 ? foliageA : foliageB
      );
      bush.position.set(sx, 0.48, sz);
      bush.castShadow = true;
      group.add(bush);
    });

    // Fluffy blocky clouds across the bright sky
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    [
      [-20, 21, -34, 1.45],
      [15, 24, -38, 1.6],
      [-2, 27, -42, 1.9],
      [30, 19, -32, 1.2],
    ].forEach(([cx, cy, cz, cs]) => {
      const c = new THREE.Group();
      c.position.set(cx, cy, cz);
      c.scale.setScalar(cs);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.1, 3.2), cloudMat);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.8, 2.4), cloudMat);
      b2.position.set(0.8, 1.4, 0);
      c.add(b1, b2);
      group.add(c);
    });
  } else if (env === 'school_pool') {
    // Bright sunlit poolside deck courtyard (front stage where characters act)
    const deckTex = createDeckTileTexture(14, maxAnisotropy);
    const deckMat = new THREE.MeshStandardMaterial({
      map: deckTex,
      roughness: 0.62,
      metalness: 0.04,
    });
    const frontDeck = new THREE.Mesh(new THREE.BoxGeometry(64, 1.2, 42), deckMat);
    frontDeck.position.set(0, -0.6, 4);
    frontDeck.receiveShadow = true;
    group.add(frontDeck);

    // Sparkling turquoise school swimming pool directly behind characters
    const poolTex = createPoolTileTexture(6, 3, maxAnisotropy);
    const waterMat = new THREE.MeshStandardMaterial({
      map: poolTex,
      color: 0x38d2ff,
      roughness: 0.14,
      metalness: 0.18,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.18,
    });
    const poolWater = new THREE.Mesh(new THREE.BoxGeometry(22, 0.2, 9), waterMat);
    poolWater.name = 'pool_water';
    poolWater.position.set(0, -0.02, -7.2);
    poolWater.receiveShadow = true;
    group.add(poolWater);

    // Raised white pool coping border around the water
    const copingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const cFront = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.22, 0.8), copingMat);
    cFront.position.set(0, 0.06, -2.6);
    cFront.receiveShadow = true;
    const cBack = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.22, 0.8), copingMat);
    cBack.position.set(0, 0.06, -11.8);
    const cLeft = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 10), copingMat);
    cLeft.position.set(-11.2, 0.06, -7.2);
    const cRight = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 10), copingMat);
    cRight.position.set(11.2, 0.06, -7.2);
    group.add(cFront, cBack, cLeft, cRight);

    // Cute pink/white inflatable pool ring floating on water
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xff4d8d, roughness: 0.25 });
    const floatRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.42, 12, 24), ringMat);
    floatRing.rotation.x = Math.PI / 2;
    floatRing.position.set(-4.2, 0.25, -6.8);
    floatRing.castShadow = true;
    group.add(floatRing);

    const floatRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.34, 12, 24),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25 })
    );
    floatRing2.rotation.x = Math.PI / 2;
    floatRing2.position.set(5.2, 0.22, -7.8);
    floatRing2.castShadow = true;
    group.add(floatRing2);

    // Sunny School Building facade behind the pool
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.72 });
    const brickTrimMat = new THREE.MeshStandardMaterial({ color: 0xe66445, roughness: 0.68 });
    const winMat = new THREE.MeshStandardMaterial({
      color: 0x67b7ff,
      roughness: 0.16,
      metalness: 0.65,
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42 });

    const schoolMain = new THREE.Mesh(new THREE.BoxGeometry(44, 13, 8), wallMat);
    schoolMain.position.set(0, 6.5, -18.5);
    schoolMain.receiveShadow = true;
    group.add(schoolMain);

    const roofBand = new THREE.Mesh(new THREE.BoxGeometry(45.2, 1.4, 8.8), brickTrimMat);
    roofBand.position.set(0, 13.2, -18.5);
    group.add(roofBand);

    const baseBand = new THREE.Mesh(new THREE.BoxGeometry(44.4, 1.6, 8.3), brickTrimMat);
    baseBand.position.set(0, 0.8, -18.5);
    group.add(baseBand);

    // School hallway entrance door + awning
    const door = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 0.3), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 }));
    door.position.set(0, 2.6, -14.4);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.6, 2.8), brickTrimMat);
    awning.position.set(0, 5.6, -13.4);
    group.add(door, awning);

    // Large school windows
    [-13, -7.2, 7.2, 13].forEach((wx) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.8, 0.25), frameMat);
      f.position.set(wx, 8.4, -14.42);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(3.3, 3.3, 0.3), winMat);
      pane.position.set(wx, 8.4, -14.4);
      const fLow = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.4, 0.25), frameMat);
      fLow.position.set(wx, 3.8, -14.42);
      const paneLow = new THREE.Mesh(new THREE.BoxGeometry(3.3, 2.9, 0.3), winMat);
      paneLow.position.set(wx, 3.8, -14.4);
      group.add(f, pane, fLow, paneLow);
    });

    // Colorful beach umbrellas & lounge chairs flanking the stage
    const umbrellaConfigs = [
      { x: -8.8, z: -2.2, color: 0xff4d8d },
      { x: 8.8, z: -2.2, color: 0x2563eb },
      { x: -13.6, z: -9.8, color: 0xfacc15 },
      { x: 13.6, z: -9.8, color: 0x10b981 },
    ];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.38, metalness: 0.45 });
    umbrellaConfigs.forEach(({ x, z, color }) => {
      const u = new THREE.Group();
      u.position.set(x, 0, z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.2, 8), poleMat);
      pole.position.y = 2.6;
      pole.castShadow = true;
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(3.1, 1.5, 8),
        new THREE.MeshStandardMaterial({ color, roughness: 0.55 })
      );
      canopy.position.y = 5.4;
      canopy.castShadow = true;
      u.add(pole, canopy);
      group.add(u);
    });

    // Poolside colorful party bunting string flags between umbrellas
    const flagColors = [0xff4d8d, 0xfacc15, 0x38bdf8, 0x4ade80, 0xfb923c];
    for (let i = -8; i <= 8; i += 1) {
      const f = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 0.9, 3),
        new THREE.MeshStandardMaterial({ color: flagColors[Math.abs(i) % flagColors.length], roughness: 0.5 })
      );
      f.rotation.x = Math.PI;
      f.position.set(i * 1.1, 5.2 - Math.cos(i * 0.2) * 0.5, -2.2);
      group.add(f);
    }

    // Green lawn & palm/blocky trees on outer flanks
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.MeshStandardMaterial({ color: 0x56b95e, roughness: 0.88 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -1.25;
    group.add(grass);

    // Blocky sunny clouds
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    [
      [-18, 22, -32, 1.4],
      [14, 24, -36, 1.6],
      [0, 26, -42, 1.8],
    ].forEach(([x, y, z, s]) => {
      const c = new THREE.Group();
      c.position.set(x, y, z);
      c.scale.setScalar(s);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(7, 2.2, 3.2), cloudMat);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.0, 2.4), cloudMat);
      b2.position.set(0.6, 1.4, 0);
      c.add(b1, b2);
      group.add(c);
    });
  } else if (env === 'baseplate') {
    const grassTex = createStudTexture('#4d9e53', '#6bc070', '#35733a', 36, maxAnisotropy);
    const groundMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.82,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.BoxGeometry(120, 2, 120), groundMat);
    ground.position.y = -1;
    ground.receiveShadow = true;
    group.add(ground);

    // Classic gray studded center stage pad
    const padTex = createStudTexture('#9aa3b2', '#bac2cf', '#6e7685', 8, maxAnisotropy);
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.16, 16),
      new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.65, metalness: 0.08 })
    );
    pad.position.y = -0.07;
    pad.receiveShadow = true;
    group.add(pad);

    // Classic blocky trees around perimeter
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.88 });
    const leafMatA = new THREE.MeshStandardMaterial({ color: 0x2f7a38, roughness: 0.78 });
    const leafMatB = new THREE.MeshStandardMaterial({ color: 0x3f9646, roughness: 0.76 });
    const treeCoords = [
      [-14, -10, 1.1],
      [-18, 2, 0.95],
      [15, -11, 1.2],
      [17, 4, 1.0],
      [-8, -20, 1.3],
      [9, -22, 1.15],
      [-22, -16, 1.4],
      [23, -15, 1.25],
    ];
    treeCoords.forEach(([x, z, s], idx) => {
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);
      tree.scale.setScalar(s);
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.2, 1.4), trunkMat);
      trunk.position.y = 2.6;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tree.add(trunk);
      const c1 = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 3.0, 4.6),
        idx % 2 === 0 ? leafMatA : leafMatB
      );
      c1.position.y = 6.2;
      c1.castShadow = true;
      tree.add(c1);
      const c2 = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 2.2, 3.2),
        idx % 2 === 0 ? leafMatB : leafMatA
      );
      c2.position.y = 8.4;
      c2.castShadow = true;
      tree.add(c2);
      group.add(tree);
    });

    // Distant rolling hills
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x418248, roughness: 0.92 });
    const hills = [
      [-34, 8, -42, 24, 16, 18],
      [0, 11, -50, 32, 22, 20],
      [36, 9, -40, 26, 18, 18],
    ];
    hills.forEach(([x, y, z, w, h, d]) => {
      const hill = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hillMat);
      hill.position.set(x, y - 2, z);
      group.add(hill);
    });

    // Blocky puffy clouds floating overhead
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
    });
    const cloudPos = [
      [-18, 22, -26, 1.2],
      [14, 24, -30, 1.5],
      [0, 28, -38, 1.8],
      [-28, 20, -14, 1.0],
      [26, 21, -18, 1.1],
    ];
    cloudPos.forEach(([x, y, z, s]) => {
      const cloud = new THREE.Group();
      cloud.position.set(x, y, z);
      cloud.scale.setScalar(s);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(6, 2, 3.2), cloudMat);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 2.6), cloudMat);
      b2.position.set(0.6, 1.4, 0);
      cloud.add(b1, b2);
      group.add(cloud);
    });
  } else if (env === 'neon_obby') {
    const darkTex = createStudTexture('#1e2538', '#334155', '#0f172a', 10, maxAnisotropy);
    const mainPad = new THREE.Mesh(
      new THREE.BoxGeometry(18, 1.5, 18),
      new THREE.MeshStandardMaterial({ map: darkTex, roughness: 0.42, metalness: 0.25 })
    );
    mainPad.position.y = -0.75;
    mainPad.receiveShadow = true;
    group.add(mainPad);

    // Glowing border rails
    const railMatA = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const railMatB = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const rFront = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.25, 0.35), railMatA);
    rFront.position.set(0, 0.02, 9.0);
    const rBack = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.25, 0.35), railMatA);
    rBack.position.set(0, 0.02, -9.0);
    const rLeft = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 18.2), railMatB);
    rLeft.position.set(-9.0, 0.02, 0);
    const rRight = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 18.2), railMatB);
    rRight.position.set(9.0, 0.02, 0);
    group.add(rFront, rBack, rLeft, rRight);

    // Checkered obby finish arch behind character
    const checkerTex = createCheckerTexture(6, maxAnisotropy);
    const archPillarMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.38,
      metalness: 0.6,
    });
    const leftP = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10, 1.1), archPillarMat);
    leftP.position.set(-5.8, 5, -7.2);
    leftP.castShadow = true;
    const rightP = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10, 1.1), archPillarMat);
    rightP.position.set(5.8, 5, -7.2);
    rightP.castShadow = true;
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(12.8, 1.5, 1.2),
      new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.45 })
    );
    banner.position.set(0, 9.6, -7.2);
    group.add(leftP, rightP, banner);

    // Floating obby stepping blocks around background
    const blockColors = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0xeab308];
    for (let i = 0; i < 14; i += 1) {
      const ang = (i / 14) * Math.PI * 1.3 + Math.PI * 0.85;
      const dist = 16 + (i % 3) * 6;
      const mat = new THREE.MeshStandardMaterial({
        color: blockColors[i % blockColors.length],
        roughness: 0.32,
        metalness: 0.15,
      });
      const blk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 3.6), mat);
      blk.position.set(Math.cos(ang) * dist, -0.5 + (i % 4) * 2.2, Math.sin(ang) * dist);
      blk.castShadow = true;
      blk.receiveShadow = true;
      group.add(blk);
    }

    // Lower safety floor in deep slate so nothing feels like empty void
    const abyssFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ color: 0x0b1020, roughness: 0.9 })
    );
    abyssFloor.rotation.x = -Math.PI / 2;
    abyssFloor.position.y = -12;
    group.add(abyssFloor);
  } else if (env === 'city_rooftop') {
    const concTex = createConcreteTileTexture(10, maxAnisotropy);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(24, 14, 24),
      new THREE.MeshStandardMaterial({ map: concTex, roughness: 0.84, metalness: 0.06 })
    );
    roof.position.y = -7;
    roof.receiveShadow = true;
    group.add(roof);

    // Parapet wall ledges
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3f4654, roughness: 0.78 });
    const wBack = new THREE.Mesh(new THREE.BoxGeometry(24, 1.4, 1), wallMat);
    wBack.position.set(0, 0.7, -11.5);
    wBack.castShadow = true;
    wBack.receiveShadow = true;
    const wLeft = new THREE.Mesh(new THREE.BoxGeometry(1, 1.4, 24), wallMat);
    wLeft.position.set(-11.5, 0.7, 0);
    const wRight = new THREE.Mesh(new THREE.BoxGeometry(1, 1.4, 24), wallMat);
    wRight.position.set(11.5, 0.7, 0);
    group.add(wBack, wLeft, wRight);

    // HVAC unit & rooftop antenna props
    const hvacMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.45,
      metalness: 0.55,
    });
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 3.0), hvacMat);
    hvac.position.set(-7.5, 1.2, -7.8);
    hvac.castShadow = true;
    group.add(hvac);

    // Classic water tower silhouette
    const legMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.5, metalness: 0.7 });
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.4, 3.6, 12),
      new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.85 })
    );
    tank.position.set(7.6, 6.4, -7.8);
    tank.castShadow = true;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.8, 12), legMat);
    cone.position.set(7.6, 9.1, -7.8);
    group.add(tank, cone);
    [
      [-1.3, -1.3],
      [1.3, -1.3],
      [-1.3, 1.3],
      [1.3, 1.3],
    ].forEach(([ox, oz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.8, 0.32), legMat);
      leg.position.set(7.6 + ox, 2.4, -7.8 + oz);
      group.add(leg);
    });

    // Surrounding city skyline towers with warm lit window strips
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x262b38, roughness: 0.7, metalness: 0.2 });
    const winMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });
    const skyline = [
      [-28, -32, 12, 34, 10],
      [-14, -40, 14, 48, 12],
      [4, -36, 12, 42, 12],
      [20, -30, 13, 32, 11],
      [34, -22, 11, 26, 10],
      [-34, -14, 11, 28, 11],
    ];
    skyline.forEach(([x, z, w, h, d]) => {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldgMat);
      tower.position.set(x, h / 2 - 22, z);
      group.add(tower);
      for (let r = 0; r < 5; r += 1) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.65, 0.2), winMat);
        strip.position.set(x, h / 2 - 12 + r * 3.8, z + d / 2 + 0.05);
        group.add(strip);
      }
    });
  } else {
    // Dojo Courtyard
    const woodTex = createWoodPlankTexture(8, maxAnisotropy);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.8, 22),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62, metalness: 0.05 })
    );
    deck.position.y = -0.4;
    deck.receiveShadow = true;
    group.add(deck);

    // Outer courtyard gravel ground
    const gravel = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: 0xc2b29f, roughness: 0.94 })
    );
    gravel.rotation.x = -Math.PI / 2;
    gravel.position.y = -0.82;
    gravel.receiveShadow = true;
    group.add(gravel);

    // Red Torii gate framing behind character
    const toriiMat = new THREE.MeshStandardMaterial({
      color: 0xc82b24,
      roughness: 0.42,
      metalness: 0.08,
    });
    const darkBeamMat = new THREE.MeshStandardMaterial({ color: 0x1e1e24, roughness: 0.55 });
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 11.2, 12), toriiMat);
    pL.position.set(-5.6, 5.6, -8.5);
    pL.castShadow = true;
    const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 11.2, 12), toriiMat);
    pR.position.set(5.6, 5.6, -8.5);
    pR.castShadow = true;
    const beamTop = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.05, 1.2), toriiMat);
    beamTop.position.set(0, 11.4, -8.5);
    beamTop.castShadow = true;
    const capTop = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.45, 1.45), darkBeamMat);
    capTop.position.set(0, 12.1, -8.5);
    const beamSub = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.72, 0.85), toriiMat);
    beamSub.position.set(0, 9.2, -8.5);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.9, 0.9), darkBeamMat);
    plaque.position.set(0, 10.3, -8.4);
    group.add(pL, pR, beamTop, capTop, beamSub, plaque);

    // Stone lanterns
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8b8e93, roughness: 0.86 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    });
    [
      [-7.8, -5.2],
      [7.8, -5.2],
    ].forEach(([x, z]) => {
      const lan = new THREE.Group();
      lan.position.set(x, 0, z);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.4), stoneMat);
      base.position.y = 0.6;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.0, 0.85), stoneMat);
      post.position.y = 2.0;
      const core = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 1.1), glowMat);
      core.position.y = 3.4;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.0, 4), stoneMat);
      roof.position.y = 4.4;
      roof.rotation.y = Math.PI / 4;
      lan.add(base, post, core, roof);
      group.add(lan);
    });

    // Blocky sakura blossom trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3629, roughness: 0.9 });
    const blossomMatA = new THREE.MeshStandardMaterial({ color: 0xf4a7b9, roughness: 0.72 });
    const blossomMatB = new THREE.MeshStandardMaterial({ color: 0xf9cbd6, roughness: 0.74 });
    [
      [-14, -12, 1.2],
      [15, -13, 1.15],
      [-18, -2, 0.95],
      [18, -4, 1.0],
    ].forEach(([x, z, s]) => {
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);
      tree.scale.setScalar(s);
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6.2, 1.3), trunkMat);
      trunk.position.y = 3.1;
      trunk.castShadow = true;
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.6, 5.2), blossomMatA);
      b1.position.y = 6.9;
      b1.castShadow = true;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.0, 3.8), blossomMatB);
      b2.position.set(0.8, 8.8, -0.4);
      tree.add(trunk, b1, b2);
      group.add(tree);
    });
  }

  return group;
}

export function disposeObjectTree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mat) => {
        if (!mat) return;
        const std = mat as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.dispose();
      });
    }
  });
}
