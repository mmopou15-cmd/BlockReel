import * as THREE from 'three';
import { CharacterBuild, CharacterConfig, FaceId, HatId, PropId } from '../types';
import { createContactShadowTexture, createFaceTexture, createNameTagTexture } from './textures';

/**
 * Authentic classic R6 proportions in world units (1 unit = 1 stud)
 * upgraded with smooth cylindrical Roblox heads, curved cartoon face decals,
 * layered 3D hair, and dramatic body-build contrast (kid / mom / standard / muscular_dad).
 */
export interface R6Rig {
  root: THREE.Group;
  bodyPivot: THREE.Group; // Positioned at hip center relative to root
  torsoGroup: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  contactShadow: THREE.Mesh;
  auraRing: THREE.Mesh;
  slashArc: THREE.Mesh;
  nameTagSprite: THREE.Sprite;
  propAnchor: THREE.Group;
  updateConfig: (cfg: CharacterConfig, faceOverride?: FaceId, showNameTag?: boolean) => void;
  setFace: (face: FaceId) => void;
  dispose: () => void;
}

export function createR6Rig(initialConfig: CharacterConfig): R6Rig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 2, 0);
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: initialConfig.skinColor,
    roughness: 0.56,
    metalness: 0.02,
  });
  const torsoMat = new THREE.MeshStandardMaterial({
    color: initialConfig.torsoColor,
    roughness: 0.72,
    metalness: 0.04,
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: initialConfig.legColor,
    roughness: 0.78,
    metalness: 0.02,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: initialConfig.accentColor,
    roughness: 0.42,
    metalness: 0.25,
  });
  const trimDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.52,
    metalness: 0.25,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.28,
    metalness: 0.78,
  });

  let faceTex = createFaceTexture(initialConfig.face, initialConfig.skinColor);
  const headFaceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.48,
    metalness: 0.02,
  });

  // TORSO (standard base block + detail trims + muscular dad shoulder/chest pads)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1, 0);
  bodyPivot.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 1), torsoMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Waist belt & buckle
  const beltMesh = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.26, 1.06), trimDarkMat);
  beltMesh.position.set(0, -0.82, 0);
  beltMesh.castShadow = true;
  torsoGroup.add(beltMesh);

  const buckleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 1.12), goldMat);
  buckleMesh.position.set(0, -0.82, 0.01);
  torsoGroup.add(buckleMesh);

  // Casual shirt front detail (plaid/collar/stripe)
  const stripeMesh = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 0.06), accentMat);
  stripeMesh.position.set(0, 0.32, 0.51);
  torsoGroup.add(stripeMesh);

  const collarMesh = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.92), trimDarkMat);
  collarMesh.position.set(0, 0.97, 0);
  torsoGroup.add(collarMesh);

  // Hyper-muscular broad-shouldered dad upper-torso augmentation group
  const muscleGroup = new THREE.Group();
  const pecLeft = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.12, 1.46), torsoMat);
  pecLeft.position.set(-0.78, 0.42, 0.08);
  pecLeft.castShadow = true;
  const pecRight = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.12, 1.46), torsoMat);
  pecRight.position.set(0.78, 0.42, 0.08);
  pecRight.castShadow = true;
  // Subtle flannel chest pocket + shirt placket line
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.9, 0.08), accentMat);
  placket.position.set(0, 0.02, 0.8);
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.09), accentMat);
  pocket.position.set(-0.76, 0.38, 0.82);
  // Broad trapezius/neck muscles
  const traps = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.44, 1.24), torsoMat);
  traps.position.set(0, 1.05, -0.02);
  traps.castShadow = true;
  // Cross-flannel horizontal workwear stripe
  const chestBand = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.24, 1.5), accentMat);
  chestBand.position.set(0, 0.26, 0.08);
  muscleGroup.add(pecLeft, pecRight, placket, pocket, traps, chestBand);
  torsoGroup.add(muscleGroup);

  // HEAD: True authentic cylindrical Roblox head with beveled top/bottom & curved face decal
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.06, 0);
  torsoGroup.add(headPivot);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.22, 16), skinMat);
  neckMesh.position.set(0, 0.06, 0);
  headPivot.add(neckMesh);

  // Cylindrical core
  const cylHead = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.96, 28), skinMat);
  cylHead.position.set(0, 0.66, 0);
  cylHead.castShadow = true;
  cylHead.receiveShadow = true;
  headPivot.add(cylHead);

  // Smooth rounded top cap
  const topCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.64, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    skinMat
  );
  topCap.scale.set(1, 0.34, 1);
  topCap.position.set(0, 1.14, 0);
  topCap.castShadow = true;
  headPivot.add(topCap);

  // Smooth rounded bottom jaw cap
  const botCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.64, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    skinMat
  );
  botCap.scale.set(1, 0.28, 1);
  botCap.position.set(0, 0.18, 0);
  headPivot.add(botCap);

  // Curved front cartoon face patch wrapped cleanly around +Z face of cylinder
  const faceArcGeo = new THREE.CylinderGeometry(
    0.652,
    0.652,
    0.92,
    24,
    1,
    true,
    -Math.PI * 0.42,
    Math.PI * 0.84
  );
  const faceArcMesh = new THREE.Mesh(faceArcGeo, headFaceMat);
  faceArcMesh.position.set(0, 0.65, 0);
  headPivot.add(faceArcMesh);

  // Hat / Layered 3D Hair anchor
  const hatAnchor = new THREE.Group();
  hatAnchor.position.set(0, 0.66, 0);
  headPivot.add(hatAnchor);

  // LEFT ARM (with optional muscular deltoid & massive forearm)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-1.5, 0.8, 0);
  torsoGroup.add(leftArmPivot);

  const leftArmMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), skinMat);
  leftArmMesh.position.set(0, -0.8, 0);
  leftArmMesh.castShadow = true;
  leftArmMesh.receiveShadow = true;
  leftArmPivot.add(leftArmMesh);

  const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.92, 1.06), torsoMat);
  leftSleeve.position.set(0, -0.26, 0);
  leftSleeve.castShadow = true;
  leftArmPivot.add(leftSleeve);

  const leftCuff = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.18, 1.04), accentMat);
  leftCuff.position.set(0, -1.42, 0);
  leftArmPivot.add(leftCuff);

  // Bulging muscular left shoulder + bicep pad (visible only for muscular_dad)
  const leftDeltoid = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.02, 1.24), torsoMat);
  leftDeltoid.position.set(-0.18, -0.18, 0);
  leftDeltoid.castShadow = true;
  const leftBicep = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 1.18), skinMat);
  leftBicep.position.set(-0.14, -1.16, 0.04);
  leftBicep.castShadow = true;
  leftArmPivot.add(leftDeltoid, leftBicep);

  // RIGHT ARM
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(1.5, 0.8, 0);
  torsoGroup.add(rightArmPivot);

  const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), skinMat);
  rightArmMesh.position.set(0, -0.8, 0);
  rightArmMesh.castShadow = true;
  rightArmMesh.receiveShadow = true;
  rightArmPivot.add(rightArmMesh);

  const rightSleeve = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.92, 1.06), torsoMat);
  rightSleeve.position.set(0, -0.26, 0);
  rightSleeve.castShadow = true;
  rightArmPivot.add(rightSleeve);

  const rightCuff = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.18, 1.04), accentMat);
  rightCuff.position.set(0, -1.42, 0);
  rightArmPivot.add(rightCuff);

  const rightDeltoid = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.02, 1.24), torsoMat);
  rightDeltoid.position.set(0.18, -0.18, 0);
  rightDeltoid.castShadow = true;
  const rightBicep = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 1.18), skinMat);
  rightBicep.position.set(0.14, -1.16, 0.04);
  rightBicep.castShadow = true;
  rightArmPivot.add(rightDeltoid, rightBicep);

  // PROP ANCHOR
  const propAnchor = new THREE.Group();
  propAnchor.position.set(0, -1.62, 0.35);
  rightArmPivot.add(propAnchor);

  // LEFT LEG
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.5, 0, 0);
  bodyPivot.add(leftLegPivot);

  const leftLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2, 1), legMat);
  leftLegMesh.position.set(0, -1, 0);
  leftLegMesh.castShadow = true;
  leftLegMesh.receiveShadow = true;
  leftLegPivot.add(leftLegMesh);

  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.38, 1.18), trimDarkMat);
  leftShoe.position.set(0, -1.82, 0.08);
  leftShoe.castShadow = true;
  leftLegPivot.add(leftShoe);

  // RIGHT LEG
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.5, 0, 0);
  bodyPivot.add(rightLegPivot);

  const rightLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2, 1), legMat);
  rightLegMesh.position.set(0, -1, 0);
  rightLegMesh.castShadow = true;
  rightLegMesh.receiveShadow = true;
  rightLegPivot.add(rightLegMesh);

  const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.38, 1.18), trimDarkMat);
  rightShoe.position.set(0, -1.82, 0.08);
  rightShoe.castShadow = true;
  rightLegPivot.add(rightShoe);

  // Contact shadow
  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.46,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  // Aura ring
  const auraMat = new THREE.MeshBasicMaterial({
    color: initialConfig.accentColor,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(1.3, 2.2, 32), auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.08;
  root.add(auraRing);

  // Slash arc
  const slashMat = new THREE.MeshBasicMaterial({
    color: initialConfig.accentColor,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const slashArc = new THREE.Mesh(new THREE.RingGeometry(2.1, 3.4, 24, 1, 0, Math.PI * 1.1), slashMat);
  slashArc.rotation.x = -Math.PI / 2.2;
  slashArc.position.set(0, 2.8, 0.6);
  root.add(slashArc);

  // Overhead name tag sprite
  let tagLabel = initialConfig.name;
  let tagAccent = initialConfig.accentColor;
  let tagTex = createNameTagTexture(tagLabel, tagAccent);
  const tagMat = new THREE.SpriteMaterial({
    map: tagTex,
    transparent: true,
    depthTest: false,
  });
  const nameTagSprite = new THREE.Sprite(tagMat);
  nameTagSprite.scale.set(2.3, 0.65, 1);
  nameTagSprite.position.set(0, 6.25, 0);
  root.add(nameTagSprite);

  let currentFace: FaceId = initialConfig.face;
  let currentSkin: string = initialConfig.skinColor;
  let currentHat: HatId = 'none';
  let currentProp: PropId = 'none';
  let currentBuild: CharacterBuild | undefined;

  function applyBuild(build: CharacterBuild) {
    if (build === currentBuild) return;
    currentBuild = build;
    const isBuff = build === 'muscular_dad';

    muscleGroup.visible = isBuff;
    leftDeltoid.visible = isBuff;
    rightDeltoid.visible = isBuff;
    leftBicep.visible = isBuff;
    rightBicep.visible = isBuff;

    if (isBuff) {
      root.scale.setScalar(1.08);
      leftArmPivot.position.set(-2.02, 0.86, 0);
      rightArmPivot.position.set(2.02, 0.86, 0);
      leftLegPivot.scale.set(1.18, 1.0, 1.18);
      rightLegPivot.scale.set(1.18, 1.0, 1.18);
      leftLegPivot.position.set(-0.62, 0, 0);
      rightLegPivot.position.set(0.62, 0, 0);
      headPivot.position.set(0, 1.14, 0);
      nameTagSprite.position.set(0, 6.55, 0);
      contactShadow.scale.set(1.38, 1.38, 1);
    } else if (build === 'kid') {
      root.scale.setScalar(0.76);
      leftArmPivot.position.set(-1.5, 0.8, 0);
      rightArmPivot.position.set(1.5, 0.8, 0);
      leftLegPivot.scale.set(1, 1, 1);
      rightLegPivot.scale.set(1, 1, 1);
      leftLegPivot.position.set(-0.5, 0, 0);
      rightLegPivot.position.set(0.5, 0, 0);
      headPivot.position.set(0, 1.04, 0);
      nameTagSprite.position.set(0, 6.25, 0);
      contactShadow.scale.set(0.95, 0.95, 1);
    } else if (build === 'mom') {
      root.scale.setScalar(0.95);
      leftArmPivot.position.set(-1.44, 0.8, 0);
      rightArmPivot.position.set(1.44, 0.8, 0);
      leftLegPivot.scale.set(0.96, 1, 0.96);
      rightLegPivot.scale.set(0.96, 1, 0.96);
      leftLegPivot.position.set(-0.48, 0, 0);
      rightLegPivot.position.set(0.48, 0, 0);
      headPivot.position.set(0, 1.04, 0);
      nameTagSprite.position.set(0, 6.25, 0);
      contactShadow.scale.set(1.0, 1.0, 1);
    } else {
      root.scale.setScalar(1.0);
      leftArmPivot.position.set(-1.5, 0.8, 0);
      rightArmPivot.position.set(1.5, 0.8, 0);
      leftLegPivot.scale.set(1, 1, 1);
      rightLegPivot.scale.set(1, 1, 1);
      leftLegPivot.position.set(-0.5, 0, 0);
      rightLegPivot.position.set(0.5, 0, 0);
      headPivot.position.set(0, 1.04, 0);
      nameTagSprite.position.set(0, 6.25, 0);
      contactShadow.scale.set(1.0, 1.0, 1);
    }
  }

  function clearGroup(group: THREE.Group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          const m = node as THREE.Mesh;
          m.geometry?.dispose();
          const mat = m.material;
          if (mat && mat !== accentMat && mat !== trimDarkMat && mat !== goldMat && mat !== torsoMat) {
            if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
            else mat.dispose();
          }
        }
      });
    }
  }

  function buildHat(hat: HatId) {
    clearGroup(hatAnchor);
    currentHat = hat;
    if (hat === 'none') return;

    if (hat === 'fluffy_hair') {
      const hairMat = new THREE.MeshStandardMaterial({
        color: 0x4b2e1f,
        roughness: 0.72,
        metalness: 0.03,
      });
      const highlightHair = new THREE.MeshStandardMaterial({
        color: 0x613c29,
        roughness: 0.68,
        metalness: 0.03,
      });
      // Layered rounded-cylinder hair shell + sculpted front swoop + top tufts
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.71, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat
      );
      shell.position.set(0, 0.2, -0.04);
      shell.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.78, 0.36), hairMat);
      back.position.set(0, 0.02, -0.54);
      const swoopL = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.48), highlightHair);
      swoopL.position.set(-0.34, 0.62, 0.28);
      swoopL.rotation.z = 0.22;
      const swoopC = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.38, 0.56), hairMat);
      swoopC.position.set(0.08, 0.7, 0.34);
      swoopC.rotation.x = 0.16;
      swoopC.rotation.z = -0.08;
      const swoopR = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.3, 0.44), highlightHair);
      swoopR.position.set(0.44, 0.58, 0.22);
      swoopR.rotation.z = -0.26;
      const sideLockL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.46), hairMat);
      sideLockL.position.set(-0.62, 0.16, 0.06);
      const sideLockR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.46), hairMat);
      sideLockR.position.set(0.62, 0.16, 0.06);
      hatAnchor.add(shell, back, swoopL, swoopC, swoopR, sideLockL, sideLockR);
    } else if (hat === 'bob_bow') {
      const hairMat = new THREE.MeshStandardMaterial({
        color: 0x3b2229,
        roughness: 0.58,
        metalness: 0.06,
      });
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.72, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
        hairMat
      );
      crown.position.set(0, 0.2, -0.03);
      crown.castShadow = true;
      const backLong = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.44, 0.44), hairMat);
      backLong.position.set(0, -0.22, -0.54);
      backLong.castShadow = true;
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.24, 0.82), hairMat);
      sideL.position.set(-0.64, -0.14, 0.06);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.24, 0.82), hairMat);
      sideR.position.set(0.64, -0.14, 0.06);
      const bangs = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.22), hairMat);
      bangs.position.set(0, 0.42, 0.58);
      // Cute layered bow
      const bowMat = new THREE.MeshStandardMaterial({ color: 0xff4d8d, roughness: 0.35 });
      const bowL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.16), bowMat);
      bowL.position.set(0.28, 0.78, 0.36);
      bowL.rotation.z = 0.25;
      const bowR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.16), bowMat);
      bowR.position.set(0.6, 0.74, 0.36);
      bowR.rotation.z = -0.25;
      const bowCenter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.2), goldMat);
      bowCenter.position.set(0.44, 0.76, 0.38);
      hatAnchor.add(crown, backLong, sideL, sideR, bangs, bowL, bowR, bowCenter);
    } else if (hat === 'cap') {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.69, 0.48, 20), accentMat);
      crown.position.set(0, 0.52, 0);
      crown.castShadow = true;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 0.78), trimDarkMat);
      brim.position.set(0, 0.32, 0.64);
      brim.castShadow = true;
      const patch = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.08), goldMat);
      patch.position.set(0, 0.52, 0.66);
      hatAnchor.add(crown, brim, patch);
    } else if (hat === 'helm') {
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.88, 12), trimDarkMat);
      dome.position.set(0, 0.38, -0.02);
      dome.castShadow = true;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.22, 0.3), goldMat);
      visor.position.set(0, 0.34, 0.62);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 1.32), accentMat);
      crest.position.set(0, 0.96, 0);
      hatAnchor.add(dome, visor, crest);
    } else if (hat === 'headphones') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 10, 24, Math.PI), trimDarkMat);
      band.position.set(0, 0.14, 0);
      band.castShadow = true;
      const leftCup = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 16), accentMat);
      leftCup.rotation.z = Math.PI / 2;
      leftCup.position.set(-0.74, 0.02, 0);
      const rightCup = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 16), accentMat);
      rightCup.rotation.z = Math.PI / 2;
      rightCup.position.set(0.74, 0.02, 0);
      hatAnchor.add(band, leftCup, rightCup);
    } else if (hat === 'crown') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.58, 0.32, 8), goldMat);
      base.position.set(0, 0.72, 0);
      hatAnchor.add(base);
      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 4), goldMat);
        spike.position.set(Math.cos(angle) * 0.52, 1.0, Math.sin(angle) * 0.52);
        hatAnchor.add(spike);
      }
    } else if (hat === 'hair_spike') {
      const hairMat = new THREE.MeshStandardMaterial({
        color: 0x261d19,
        roughness: 0.74,
        metalness: 0.04,
      });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.68, 0.36, 16), hairMat);
      base.position.set(0, 0.52, -0.02);
      hatAnchor.add(base);
      const spikes = [
        { x: -0.34, y: 0.86, z: 0.16, rz: 0.28 },
        { x: 0.05, y: 0.96, z: 0.22, rz: -0.1 },
        { x: 0.38, y: 0.84, z: 0.1, rz: -0.35 },
        { x: -0.14, y: 0.9, z: -0.24, rz: 0.15 },
      ];
      spikes.forEach((s) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 5), hairMat);
        cone.position.set(s.x, s.y, s.z);
        cone.rotation.z = s.rz;
        cone.rotation.x = 0.25;
        cone.castShadow = true;
        hatAnchor.add(cone);
      });
    }
  }

  function buildProp(prop: PropId) {
    clearGroup(propAnchor);
    currentProp = prop;
    if (prop === 'none') return;

    if (prop === 'blade') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.75, 10), trimDarkMat);
      handle.rotation.x = Math.PI / 2;
      propAnchor.add(handle);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.22), goldMat);
      guard.position.set(0, 0, 0.36);
      propAnchor.add(guard);
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0xe2f1ff,
        emissive: new THREE.Color(accentMat.color),
        emissiveIntensity: 0.8,
        roughness: 0.18,
        metalness: 0.78,
      });
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 3.0), bladeMat);
      blade.position.set(0, 0, 1.9);
      propAnchor.add(blade);
    } else if (prop === 'hammer') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 10), trimDarkMat);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.set(0, 0, 1.0);
      propAnchor.add(shaft);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.9), accentMat);
      head.position.set(0, 0, 2.35);
      propAnchor.add(head);
    } else if (prop === 'boombox') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.95, 0.65), trimDarkMat);
      box.position.set(0, 0.15, 0.35);
      propAnchor.add(box);
    } else if (prop === 'trophy') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.56), trimDarkMat);
      base.position.set(0, 0.2, 0.2);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.24, 0.68, 12), goldMat);
      cup.position.set(0, 0.82, 0.2);
      propAnchor.add(base, cup);
    } else if (prop === 'board') {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 3.2), accentMat);
      deck.position.set(0, 0.15, 0.6);
      propAnchor.add(deck);
    }
  }

  function setFace(face: FaceId) {
    if (face === currentFace && headFaceMat.map) return;
    currentFace = face;
    const nextTex = createFaceTexture(face, currentSkin);
    faceTex.dispose();
    faceTex = nextTex;
    headFaceMat.map = faceTex;
    headFaceMat.needsUpdate = true;
  }

  function updateConfig(cfg: CharacterConfig, faceOverride?: FaceId, showNameTag = true) {
    const nextFace = faceOverride ?? cfg.face;
    const skinChanged = cfg.skinColor !== currentSkin;
    currentSkin = cfg.skinColor;
    skinMat.color.set(cfg.skinColor);
    torsoMat.color.set(cfg.torsoColor);
    legMat.color.set(cfg.legColor);
    accentMat.color.set(cfg.accentColor);
    auraMat.color.set(cfg.accentColor);
    slashMat.color.set(cfg.accentColor);

    applyBuild(cfg.build ?? 'standard');

    if (skinChanged || nextFace !== currentFace) {
      currentFace = nextFace;
      const nextTex = createFaceTexture(nextFace, currentSkin);
      faceTex.dispose();
      faceTex = nextTex;
      headFaceMat.map = faceTex;
      headFaceMat.needsUpdate = true;
    }

    if (cfg.name !== tagLabel || cfg.accentColor !== tagAccent) {
      tagLabel = cfg.name;
      tagAccent = cfg.accentColor;
      const nextTag = createNameTagTexture(tagLabel, tagAccent);
      tagTex.dispose();
      tagTex = nextTag;
      tagMat.map = tagTex;
      tagMat.needsUpdate = true;
    }
    nameTagSprite.visible = showNameTag;

    if (cfg.hat !== currentHat) buildHat(cfg.hat);
    if (cfg.prop !== currentProp) buildProp(cfg.prop);
  }

  applyBuild(initialConfig.build ?? 'standard');
  buildHat(initialConfig.hat);
  buildProp(initialConfig.prop);

  return {
    root,
    bodyPivot,
    torsoGroup,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    contactShadow,
    auraRing,
    slashArc,
    nameTagSprite,
    propAnchor,
    updateConfig,
    setFace,
    dispose: () => {
      faceTex.dispose();
      tagTex.dispose();
      tagMat.dispose();
      shadowTex.dispose();
      clearGroup(hatAnchor);
      clearGroup(propAnchor);
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
    },
  };
}
