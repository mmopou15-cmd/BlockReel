import * as THREE from 'three';
import { SkillId } from '../types';
import { R6Rig } from './r6Rig';

export interface PoseMeta {
  cameraShake: number;
  fovBoost: number;
}

/**
 * Sharpens sinusoidal motion slightly toward hold peaks so R6 joints
 * read as snappy, rigid machinima puppet animation.
 */
function snapPuppet(v: number, power = 0.6): number {
  return Math.sign(v) * Math.pow(Math.abs(v), power);
}

/**
 * Applies crisp procedural R6 keyframe animation directly to rig joints.
 * Uses only scalar math with zero heap allocations inside the render loop.
 */
export function applySkillPose(
  rig: R6Rig,
  skill: SkillId,
  localTime: number,
  clipProgress: number,
  baseX: number,
  baseZ: number,
  baseYaw: number,
  outMeta: PoseMeta
): void {
  const t = localTime;
  outMeta.cameraShake = 0;
  outMeta.fovBoost = 0;

  // Reset defaults
  let bodyY = 2.0;
  let bodyX = baseX;
  let bodyZ = baseZ;
  let bodyRotX = 0;
  let bodyRotY = baseYaw;
  let bodyRotZ = 0;

  let headX = 0;
  let headY = 0;
  let headZ = 0;

  let lArmX = 0;
  let lArmY = 0;
  let lArmZ = -0.05;

  let rArmX = 0;
  let rArmY = 0;
  let rArmZ = 0.05;

  let lLegX = 0;
  let lLegZ = 0;

  let rLegX = 0;
  let rLegZ = 0;

  let auraOpacity = 0;
  let auraScale = 1;
  let slashOpacity = 0;
  let slashRotZ = 0;
  let slashRotX = -Math.PI / 2.2;

  switch (skill) {
    case 'idle': {
      const b = Math.sin(t * 2.4);
      bodyY = 2.0 + b * 0.06;
      lArmX = Math.sin(t * 1.4) * 0.06;
      rArmX = -Math.sin(t * 1.4) * 0.06;
      lArmZ = -0.08 - b * 0.03;
      rArmZ = 0.08 + b * 0.03;
      headY = Math.sin(t * 1.1) * 0.22;
      headX = Math.sin(t * 2.0) * 0.04;
      break;
    }

    case 'wave': {
      const b = Math.sin(t * 3.0);
      bodyY = 2.0 + b * 0.07;
      bodyRotY = baseYaw + Math.sin(t * 1.6) * 0.14;
      rArmX = -2.55;
      rArmZ = 0.45 + Math.sin(t * 11) * 0.35;
      lArmX = 0.12;
      lArmZ = -0.14;
      headZ = 0.12;
      headY = Math.sin(t * 2.2) * 0.18;
      break;
    }

    case 'stretch_pose': {
      // Dramatic comedic stretch / test-move pose (arms sky-high, hip sway, big bounce)
      const phase = Math.sin(t * 2.6);
      const lift = Math.max(0, phase);
      bodyY = 2.0 + lift * 0.25;
      bodyRotZ = Math.sin(t * 2.2) * 0.22;
      bodyRotX = -0.12 * lift;
      lArmX = -2.6 + Math.cos(t * 2.6) * 0.45;
      rArmX = -2.6 - Math.cos(t * 2.6) * 0.45;
      lArmZ = -0.65 - lift * 0.35;
      rArmZ = 0.65 + lift * 0.35;
      lLegZ = -0.18;
      rLegZ = 0.18;
      headZ = -bodyRotZ * 0.8;
      headY = Math.sin(t * 1.8) * 0.25;
      break;
    }

    case 'facepalm_slap': {
      // Wind-up wide swing -> accidental slap / smack -> shocked forehead hold
      const cycle = (t % 2.2) / 2.2;
      if (cycle < 0.28) {
        const p = cycle / 0.28;
        bodyRotY = baseYaw - p * 0.55;
        rArmX = -1.6;
        rArmZ = 1.45 * p;
        lArmZ = -0.35;
        headY = p * 0.35;
      } else if (cycle < 0.46) {
        const p = (cycle - 0.28) / 0.18;
        bodyRotY = baseYaw - 0.55 + p * 1.35;
        bodyRotX = 0.18;
        rArmX = -1.55;
        rArmZ = 1.45 - p * 2.4;
        lArmX = -0.45;
        outMeta.cameraShake = p > 0.6 ? 0.22 : 0;
        auraOpacity = p > 0.6 ? 0.55 : 0;
        auraScale = 1.2 + p;
      } else {
        const p = (cycle - 0.46) / 0.54;
        const shake = Math.sin(p * Math.PI * 6) * 0.08 * (1 - p);
        bodyRotY = baseYaw + 0.15;
        bodyRotX = 0.12;
        rArmX = -2.25;
        rArmZ = -0.52;
        rArmY = -0.55;
        headX = 0.25;
        headY = shake;
      }
      break;
    }

    case 'blush_shy': {
      // Cute shy crush sway with hands raised near cheeks & little tippy bounce
      const s = t * 3.4;
      bodyY = 2.0 + Math.abs(Math.sin(s * 0.7)) * 0.14;
      bodyRotY = baseYaw + Math.sin(s * 0.5) * 0.28;
      bodyRotZ = Math.sin(s * 0.5) * 0.1;
      lArmX = -1.85;
      rArmX = -1.85;
      lArmZ = 0.45;
      rArmZ = -0.45;
      lLegX = Math.sin(s) * 0.12;
      rLegX = -Math.sin(s) * 0.12;
      headZ = Math.sin(s * 0.5) * 0.18;
      headX = 0.12;
      break;
    }

    case 'flex_proud': {
      // Hyper-muscular broad-shouldered double-bicep flex pose with snappy comedic bounces
      const pulse = snapPuppet(Math.sin(t * 7.2), 0.45);
      const lift = Math.max(0, pulse);
      bodyY = 2.0 + lift * 0.2;
      bodyRotX = -0.14 - lift * 0.08;
      bodyRotY = baseYaw + snapPuppet(Math.sin(t * 2.8), 0.5) * 0.28;
      bodyRotZ = snapPuppet(Math.sin(t * 3.6), 0.5) * 0.08;
      // Wide flared shoulder stance + crisp bent-up bicep curl angle
      lArmX = -1.65 - lift * 0.18;
      lArmZ = -1.48 - lift * 0.22;
      lArmY = 0.55;
      rArmX = -1.65 - lift * 0.18;
      rArmZ = 1.48 + lift * 0.22;
      rArmY = -0.55;
      // Planted heroic wide legs
      lLegZ = -0.16;
      rLegZ = 0.16;
      headX = -0.1;
      headY = -bodyRotY * 0.4;
      auraOpacity = 0.22 + lift * 0.35;
      auraScale = 1.15 + lift * 0.45;
      outMeta.fovBoost = lift * 3.5;
      outMeta.cameraShake = lift > 0.85 ? 0.06 : 0;
      break;
    }

    case 'point_react': {
      // Snappy puppet turn & disbelief point right at the scene partner
      const b = snapPuppet(Math.sin(t * 8.5), 0.45);
      bodyY = 2.0 + Math.max(0, b) * 0.22;
      bodyRotY = baseYaw + 0.48;
      bodyRotX = 0.1;
      rArmX = -1.58;
      rArmZ = -0.1 + snapPuppet(Math.sin(t * 10), 0.5) * 0.12;
      lArmX = -1.3;
      lArmZ = -0.68;
      headY = -0.25 + snapPuppet(Math.sin(t * 9), 0.45) * 0.14;
      headZ = 0.09;
      break;
    }

    case 'walk': {
      const w = t * 6.5;
      const swing = Math.sin(w) * 0.72;
      bodyY = 2.0 + Math.abs(Math.sin(w)) * 0.16;
      bodyRotX = 0.06;
      bodyRotZ = Math.sin(w) * 0.05;
      lLegX = swing;
      rLegX = -swing;
      lArmX = -swing * 0.85;
      rArmX = swing * 0.85;
      headY = Math.sin(w * 0.5) * 0.12;
      bodyZ = baseZ + Math.sin(t * 1.4) * 0.6;
      break;
    }

    case 'sprint': {
      const s = t * 13.0;
      const swing = Math.sin(s) * 1.18;
      bodyY = 1.98 + Math.abs(Math.sin(s)) * 0.26;
      bodyRotX = 0.36;
      bodyRotZ = Math.sin(s) * 0.09;
      lLegX = swing;
      rLegX = -swing;
      lArmX = -swing * 1.05;
      rArmX = swing * 1.05;
      lArmZ = -0.22;
      rArmZ = 0.22;
      headX = -0.26;
      bodyZ = baseZ + Math.sin(t * 2.8) * 1.25;
      outMeta.fovBoost = 8;
      outMeta.cameraShake = 0.04;
      break;
    }

    case 'backflip': {
      const cycle = (t % 2.4) / 2.4;
      if (cycle < 0.2) {
        // Crouch anticipation
        const p = cycle / 0.2;
        bodyY = 2.0 - Math.sin(p * Math.PI * 0.5) * 0.62;
        bodyRotX = 0.42 * p;
        lLegX = -0.6 * p;
        rLegX = -0.6 * p;
        lArmX = 0.9 * p;
        rArmX = 0.9 * p;
      } else if (cycle < 0.78) {
        // Airborne tuck backflip
        const p = (cycle - 0.2) / 0.58;
        const arc = Math.sin(p * Math.PI);
        bodyY = 2.0 + arc * 4.4;
        bodyRotX = -p * Math.PI * 2;
        lLegX = -0.95 * arc;
        rLegX = -0.95 * arc;
        lArmX = -2.2 * arc;
        rArmX = -2.2 * arc;
        lArmZ = -0.3;
        rArmZ = 0.3;
        outMeta.fovBoost = arc * 6;
      } else {
        // Hero landing crouch
        const p = (cycle - 0.78) / 0.22;
        const rec = Math.sin(p * Math.PI);
        bodyY = 2.0 - rec * 0.55;
        bodyRotX = rec * 0.35;
        lLegX = -rec * 0.45;
        rLegX = -rec * 0.45;
        lArmZ = -0.45 * rec;
        rArmZ = 0.45 * rec;
        outMeta.cameraShake = rec * 0.22;
        auraOpacity = rec * 0.55;
        auraScale = 1.0 + p * 1.6;
      }
      break;
    }

    case 'sword_combo': {
      const cycle = (t % 2.1) / 2.1;
      if (cycle < 0.32) {
        // Hit 1: Horizontal right-to-left slash
        const p = cycle / 0.32;
        const e = Math.sin(p * Math.PI * 0.5);
        bodyRotY = baseYaw - 0.7 + e * 1.5;
        bodyRotX = 0.18;
        rArmX = -1.45;
        rArmZ = 1.2 - e * 2.1;
        lArmX = 0.5;
        lLegX = -0.35;
        rLegX = 0.45;
        slashOpacity = Math.sin(p * Math.PI) * 0.85;
        slashRotZ = -e * 2.4;
        slashRotX = -Math.PI / 2.1;
        outMeta.cameraShake = p > 0.3 && p < 0.65 ? 0.12 : 0;
      } else if (cycle < 0.65) {
        // Hit 2: Overhead cross chop
        const p = (cycle - 0.32) / 0.33;
        const e = p * p * (3 - 2 * p);
        bodyRotY = baseYaw + 0.8 - e * 1.4;
        bodyRotX = 0.28 * e;
        rArmX = -2.8 + e * 2.3;
        rArmZ = -0.25 + e * 0.6;
        lArmX = -0.6 + e * 0.9;
        slashOpacity = Math.sin(p * Math.PI) * 0.9;
        slashRotX = -Math.PI / 4.2;
        slashRotZ = 1.4 - e * 2.6;
        outMeta.cameraShake = p > 0.45 && p < 0.75 ? 0.16 : 0;
      } else {
        // Hit 3: 360 spinning finisher
        const p = (cycle - 0.65) / 0.35;
        bodyY = 2.0 + Math.sin(p * Math.PI) * 1.3;
        bodyRotY = baseYaw - 0.6 + p * Math.PI * 2.2;
        bodyRotX = 0.15;
        rArmX = -1.55;
        rArmZ = 0.2;
        lArmZ = -0.8;
        lLegX = -0.3;
        rLegX = 0.3;
        slashOpacity = Math.sin(p * Math.PI) * 0.95;
        slashRotZ = p * Math.PI * 3;
        outMeta.cameraShake = Math.sin(p * Math.PI) * 0.18;
        outMeta.fovBoost = Math.sin(p * Math.PI) * 7;
      }
      break;
    }

    case 'spin_kick': {
      const cycle = (t % 2.0) / 2.0;
      const air = Math.sin(cycle * Math.PI);
      bodyY = 2.0 + air * 2.2;
      bodyRotY = baseYaw + cycle * Math.PI * 4;
      bodyRotX = -0.22 * air;
      rLegX = -1.45 * air;
      rLegZ = 0.35 * air;
      lLegX = 0.55 * air;
      rArmZ = 1.1 * air;
      lArmZ = -1.1 * air;
      slashOpacity = air * 0.72;
      slashRotZ = t * 14;
      outMeta.cameraShake = air > 0.75 ? 0.14 : 0;
      break;
    }

    case 'power_charge': {
      const build = Math.min(1, clipProgress * 1.25);
      const jitter = Math.sin(t * 42) * 0.04 * build;
      bodyY = 1.72 + Math.sin(t * 10) * 0.06;
      bodyX = baseX + jitter;
      bodyRotX = 0.24 - build * 0.12;
      lArmX = -0.85 - build * 0.65;
      rArmX = -0.85 - build * 0.65;
      lArmZ = -0.55 - build * 0.25;
      rArmZ = 0.55 + build * 0.25;
      lLegX = -0.35;
      rLegX = 0.35;
      lLegZ = -0.22;
      rLegZ = 0.22;
      headX = -0.28 + Math.sin(t * 18) * 0.05;
      auraOpacity = 0.35 + 0.55 * Math.abs(Math.sin(t * 7));
      auraScale = 1.0 + build * 0.8 + Math.sin(t * 9) * 0.28;
      outMeta.cameraShake = 0.05 * build;
      outMeta.fovBoost = -3 * build;
      break;
    }

    case 'jump_slam': {
      const cycle = (t % 2.5) / 2.5;
      if (cycle < 0.18) {
        const p = cycle / 0.18;
        bodyY = 2.0 - p * 0.6;
        bodyRotX = 0.42 * p;
        lArmX = 0.7 * p;
        rArmX = 0.7 * p;
      } else if (cycle < 0.6) {
        const p = (cycle - 0.18) / 0.42;
        const arc = Math.sin(p * Math.PI);
        bodyY = 2.0 + arc * 5.6;
        bodyRotX = p > 0.5 ? (p - 0.5) * 1.4 : -0.2;
        rArmX = -2.8;
        lArmX = -2.4;
        lLegX = 0.35;
        rLegX = -0.55;
        outMeta.fovBoost = arc * 9;
      } else if (cycle < 0.82) {
        const p = (cycle - 0.6) / 0.22;
        bodyY = 1.42;
        bodyRotX = 0.65;
        rArmX = -0.4;
        rArmZ = 0.45;
        lArmX = 0.6;
        lLegX = -0.8;
        rLegX = 0.5;
        auraOpacity = (1 - p) * 0.9;
        auraScale = 0.9 + p * 2.6;
        outMeta.cameraShake = (1 - p) * 0.36;
      } else {
        const p = (cycle - 0.82) / 0.18;
        bodyY = 1.42 + p * 0.58;
        bodyRotX = 0.65 * (1 - p);
      }
      break;
    }

    case 'victory_dance': {
      const beat = t * 7.5;
      bodyY = 2.0 + Math.abs(Math.sin(beat)) * 0.42;
      bodyRotY = baseYaw + Math.sin(beat * 0.5) * 0.55;
      bodyRotZ = Math.sin(beat * 0.5) * 0.16;
      lArmX = -2.2 + Math.sin(beat) * 0.65;
      rArmX = -2.2 - Math.sin(beat) * 0.65;
      lArmZ = -0.35 - Math.abs(Math.cos(beat)) * 0.35;
      rArmZ = 0.35 + Math.abs(Math.cos(beat)) * 0.35;
      lLegX = Math.sin(beat) * 0.45;
      rLegX = -Math.sin(beat) * 0.45;
      headY = Math.sin(beat * 0.5) * 0.25;
      headZ = Math.sin(beat) * 0.12;
      break;
    }

    case 'fall_rise': {
      const cycle = (t % 3.4) / 3.4;
      if (cycle < 0.22) {
        // Stumble backward
        const p = cycle / 0.22;
        bodyY = 2.0 + Math.sin(p * Math.PI) * 0.6;
        bodyRotX = -p * 1.45;
        lArmX = -1.9 * p;
        rArmX = -1.9 * p;
        lLegX = 0.5 * p;
        rLegX = 0.8 * p;
      } else if (cycle < 0.62) {
        // Flat on back wobble
        bodyY = 0.58;
        bodyRotX = -Math.PI * 0.48;
        lArmZ = -0.6;
        rArmZ = 0.6;
        headX = 0.35 + Math.sin(t * 9) * 0.1;
      } else {
        // Kip-up hero recovery
        const p = (cycle - 0.62) / 0.38;
        const hop = Math.sin(p * Math.PI);
        bodyY = 0.58 + p * 1.42 + hop * 0.8;
        bodyRotX = -Math.PI * 0.48 * (1 - p);
        lArmZ = -0.25;
        rArmZ = 0.25;
      }
      break;
    }

    case 'shocked': {
      const hop = Math.max(0, snapPuppet(Math.sin(t * 7.5), 0.45));
      bodyY = 2.0 + hop * 0.52;
      bodyRotX = -0.26 - snapPuppet(Math.sin(t * 16), 0.5) * 0.06;
      lArmX = -2.45;
      rArmX = -2.45;
      lArmZ = -0.5;
      rArmZ = 0.5;
      headY = snapPuppet(Math.sin(t * 13), 0.45) * 0.34;
      headX = -0.2;
      outMeta.fovBoost = -5;
      outMeta.cameraShake = hop > 0.7 ? 0.07 : 0;
      break;
    }

    case 'sit_chill': {
      bodyY = 1.08 + Math.sin(t * 2.2) * 0.05;
      bodyRotX = -0.08;
      lLegX = -1.45;
      rLegX = -1.45;
      lLegZ = -0.12;
      rLegZ = 0.12;
      lArmX = -0.25;
      rArmX = -0.25;
      lArmZ = -0.25;
      rArmZ = 0.25;
      headY = Math.sin(t * 1.3) * 0.28;
      headZ = Math.sin(t * 0.9) * 0.08;
      break;
    }

    case 'salute': {
      const b = Math.sin(t * 2.2);
      bodyY = 2.0 + b * 0.04;
      bodyRotX = -0.06;
      rArmX = -2.1;
      rArmZ = -0.42;
      rArmY = -0.5;
      lArmX = 0.05;
      lArmZ = -0.06;
      lLegZ = -0.05;
      rLegZ = 0.05;
      auraOpacity = 0.28 + 0.18 * Math.sin(t * 3.4);
      auraScale = 1.0 + Math.sin(t * 2.2) * 0.12;
      break;
    }
  }

  rig.bodyPivot.position.set(bodyX, bodyY, bodyZ);
  rig.bodyPivot.rotation.set(bodyRotX, bodyRotY, bodyRotZ);
  rig.headPivot.rotation.set(headX, headY, headZ);
  rig.leftArmPivot.rotation.set(lArmX, lArmY, lArmZ);
  rig.rightArmPivot.rotation.set(rArmX, rArmY, rArmZ);
  rig.leftLegPivot.rotation.set(lLegX, 0, lLegZ);
  rig.rightLegPivot.rotation.set(rLegX, 0, rLegZ);

  // Ground contact shadow responds to character height
  rig.contactShadow.position.x = bodyX;
  rig.contactShadow.position.z = bodyZ;
  const shadowScale = Math.max(0.45, 1.0 - (bodyY - 2.0) * 0.12);
  rig.contactShadow.scale.set(shadowScale, shadowScale, 1);
  (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(
    0.16,
    0.55 - Math.max(0, bodyY - 2.0) * 0.08
  );

  // Energy aura ring
  rig.auraRing.position.x = bodyX;
  rig.auraRing.position.z = bodyZ;
  rig.auraRing.scale.set(auraScale, auraScale, 1);
  (rig.auraRing.material as THREE.MeshBasicMaterial).opacity = auraOpacity;

  // Slash arc ring
  rig.slashArc.position.set(bodyX, bodyY + 0.65, bodyZ + 0.55);
  rig.slashArc.rotation.set(slashRotX, 0, slashRotZ);
  (rig.slashArc.material as THREE.MeshBasicMaterial).opacity = slashOpacity;
}
