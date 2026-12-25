import * as THREE from 'three';
import { VfxType } from '../types';

export interface ParticleSystem {
  group: THREE.Group;
  update: (vfx: VfxType, time: number, dt: number, centerX: number, centerZ: number, accentHex: string) => void;
  dispose: () => void;
}

const COUNT = 48;

export function createParticleSystem(): ParticleSystem {
  const group = new THREE.Group();
  const geo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  group.add(mesh);

  const seeds = new Float32Array(COUNT * 4);
  for (let i = 0; i < COUNT; i += 1) {
    seeds[i * 4 + 0] = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    seeds[i * 4 + 1] = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1);
    seeds[i * 4 + 2] = (i / COUNT) * Math.PI * 2;
    seeds[i * 4 + 3] = 0.6 + ((i * 37) % 10) * 0.08;
  }

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = [0xef4444, 0xf59e0b, 0x3b82f6, 0x10b981, 0xec4899, 0xfef08a];

  function update(
    vfx: VfxType,
    time: number,
    _dt: number,
    centerX: number,
    centerZ: number,
    accentHex: string
  ) {
    if (vfx === 'none') {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;

    for (let i = 0; i < COUNT; i += 1) {
      const s0 = seeds[i * 4 + 0];
      const s1 = seeds[i * 4 + 1];
      const angle = seeds[i * 4 + 2];
      const speed = seeds[i * 4 + 3];

      let x = centerX;
      let y = 0;
      let z = centerZ;
      let scale = 1;

      if (vfx === 'snow') {
        const fall = (time * speed * 1.15 + s1 * 12.0) % 12.0;
        const driftX = Math.sin(time * 0.9 + angle) * 1.15;
        const driftZ = Math.cos(time * 0.7 + s0 * 6) * 0.75;
        x = centerX + (s0 - 0.5) * 18.0 + driftX;
        z = centerZ + (Math.sin(angle * 3) * 6.5) + driftZ;
        y = 11.5 - fall;
        dummy.rotation.set(time * 1.2 + s0 * 4, time * 1.6 + angle, time * 0.9);
        scale = 0.45 + (i % 3) * 0.22;
        color.setHex(i % 4 === 0 ? 0xe0f2fe : 0xffffff);
      } else if (vfx === 'sparkles') {
        const cycle = (time * speed * 1.85 + s1) % 1;
        const pop = Math.sin(cycle * Math.PI);
        const radius = 1.6 + s0 * 4.2;
        x = centerX + Math.cos(angle + Math.floor(time * 0.8 + i) * 0.4) * radius;
        z = centerZ + Math.sin(angle) * (1.2 + s1 * 3.0);
        y = 1.4 + s1 * 5.2 + Math.sin(time * 2.5 + i) * 0.35;
        dummy.rotation.set(Math.PI / 4, time * 3.5 + angle, Math.PI / 4);
        scale = Math.pow(pop, 1.4) * 1.55;
        color.setHex(i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xfef08a : 0x7dd3fc);
      } else if (vfx === 'hearts') {
        const rise = (time * speed * 1.45 + s1 * 7) % 6.8;
        const sway = Math.sin(time * 2.4 + angle) * 0.55;
        x = centerX + Math.cos(angle) * (1.2 + s0 * 2.6) + sway;
        z = centerZ + Math.sin(angle) * (1.2 + s0 * 2.0);
        y = 1.4 + rise;
        dummy.rotation.set(0, time * 2.2 + angle, Math.PI / 4);
        scale = Math.sin((rise / 6.8) * Math.PI) * 1.45;
        color.setHex(i % 3 === 0 ? 0xff4d8d : i % 3 === 1 ? 0xfb7185 : 0xfef08a);
      } else if (vfx === 'splash') {
        const cycle = (time * speed * 1.9 + s1) % 1;
        const spread = 0.7 + cycle * 4.8;
        x = centerX + Math.cos(angle) * spread;
        z = centerZ + Math.sin(angle) * spread - 1.2;
        y = 0.35 + Math.sin(cycle * Math.PI) * (2.6 + s1 * 1.8);
        dummy.rotation.set(cycle * 5, angle, cycle * 4);
        scale = (1 - cycle * 0.55) * 1.5;
        color.setHex(i % 3 === 0 ? 0xffffff : i % 2 === 0 ? 0x38d2ff : 0x7dd3fc);
      } else if (vfx === 'confetti') {
        const fall = ((time * speed * 1.4 + s1 * 8) % 9.5);
        y = 9.5 - fall;
        const swirl = time * 1.6 + angle;
        x = centerX + Math.cos(swirl) * (1.2 + s1 * 3.8);
        z = centerZ + Math.sin(swirl) * (1.2 + s1 * 3.8);
        dummy.rotation.set(time * 4 + s0 * 6, time * 3 + angle, 0);
        scale = 0.9 + (i % 3) * 0.25;
        color.setHex(palette[i % palette.length]);
      } else if (vfx === 'sparks') {
        const cycle = (time * speed * 2.2 + s1) % 1;
        const radius = cycle * 4.2;
        x = centerX + Math.cos(angle + time * 1.2) * radius;
        z = centerZ + Math.sin(angle + time * 1.2) * radius;
        y = 2.6 + (s0 - 0.2) * 2.4 + Math.sin(cycle * Math.PI) * 1.4;
        dummy.rotation.set(cycle * 6, angle, 0);
        scale = (1 - cycle) * 1.35;
        color.set(i % 3 === 0 ? '#fffbeb' : accentHex);
      } else if (vfx === 'shockwave') {
        const cycle = (time * 1.3 + s1 * 0.25) % 1;
        const radius = 0.8 + cycle * 6.5;
        x = centerX + Math.cos(angle) * radius;
        z = centerZ + Math.sin(angle) * radius;
        y = 0.25 + Math.sin(cycle * Math.PI) * (0.4 + s1 * 0.8);
        dummy.rotation.set(0, angle, cycle * 3);
        scale = (1 - cycle * 0.7) * 1.5;
        color.set(i % 2 === 0 ? '#f8fafc' : accentHex);
      } else if (vfx === 'aura') {
        const rise = (time * speed * 1.8 + s1 * 5) % 5.8;
        const swirl = angle + time * 2.8;
        const radius = 1.4 + Math.sin(rise * 0.9) * 0.5;
        x = centerX + Math.cos(swirl) * radius;
        z = centerZ + Math.sin(swirl) * radius;
        y = rise + 0.2;
        dummy.rotation.set(0, swirl, time * 2);
        scale = (1 - rise / 6.2) * 1.15;
        color.set(i % 3 === 0 ? '#fef08a' : accentHex);
      } else {
        // dust puffs
        const cycle = (time * speed * 1.5 + s1) % 1;
        const spread = 0.6 + cycle * 3.8;
        x = centerX + Math.cos(angle) * spread;
        z = centerZ + Math.sin(angle) * spread;
        y = 0.25 + cycle * 1.4;
        dummy.rotation.set(cycle * 2, angle, cycle);
        scale = Math.sin(cycle * Math.PI) * 1.8;
        color.setHex(0xd6d3d1);
      }

      dummy.position.set(x, y, z);
      dummy.scale.setScalar(Math.max(0.01, scale));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  return {
    group,
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
