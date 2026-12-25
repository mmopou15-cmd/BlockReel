import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SKILL_MAP } from '../presets';
import { CameraShotId, CharacterConfig, EnvironmentId, LightingMood, VideoProject } from '../types';
import { drawCaptionOnCanvas } from '../utils/captionDraw';
import { findClipAtTime, getTotalDuration } from '../utils/time';
import { buildEnvironment, disposeObjectTree, getLightingPalette } from '../scene/environments';
import { createR6Rig, R6Rig } from '../scene/r6Rig';
import { applySkillPose, PoseMeta } from '../scene/skills';
import { createParticleSystem, ParticleSystem } from '../scene/vfx';
import { sfxEngine } from '../audio/sfxEngine';

export interface StageHandle {
  captureSnapshot: () => string | null;
  recordFullVideo: (
    resolution: '720x1280' | '540x960',
    onProgress: (pct: number, elapsed: number, total: number) => void,
    onStateReset: (time: number, playing: boolean) => void
  ) => Promise<Blob>;
  cancelRecording: () => void;
}

interface StageViewportProps {
  project: VideoProject;
  currentTime: number;
  isPlaying: boolean;
  playbackSpeed: number;
  onTimeAdvance: (nextTime: number) => void;
  onActiveClipChange?: (clipId: string) => void;
}

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _poseMetaHero: PoseMeta = { cameraShake: 0, fovBoost: 0 };
const _poseMetaRival: PoseMeta = { cameraShake: 0, fovBoost: 0 };
const _poseMetaLeo: PoseMeta = { cameraShake: 0, fovBoost: 0 };
const _poseMetaAsh: PoseMeta = { cameraShake: 0, fovBoost: 0 };

const LEO_CONFIG: CharacterConfig = {
  id: 'rival',
  name: 'Kid',
  enabled: true,
  build: 'kid',
  skinColor: '#F3C7A1',
  torsoColor: '#F59E0B',
  legColor: '#1E293B',
  accentColor: '#38BDF8',
  face: 'laugh',
  hat: 'fluffy_hair',
  prop: 'none',
};

const ASH_CONFIG: CharacterConfig = {
  id: 'rival',
  name: 'Neighbor',
  enabled: true,
  build: 'standard',
  skinColor: '#E5B48F',
  torsoColor: '#10B981',
  legColor: '#334155',
  accentColor: '#FDE68A',
  face: 'smile',
  hat: 'cap',
  prop: 'none',
};

function computeCameraTarget(
  shot: CameraShotId,
  skillId: string,
  t: number,
  clipProgress: number,
  hasRival: boolean,
  hasFriends: boolean,
  heroBaseX: number,
  heroBuild: CharacterConfig['build'],
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3
): number {
  let effective: CameraShotId = shot;
  if (effective === 'auto') {
    const meta = SKILL_MAP[skillId as keyof typeof SKILL_MAP];
    effective = meta ? meta.defaultCamera : 'hero_low';
  }

  let roll = 0;
  const pullBack = hasFriends ? 1.56 : hasRival ? 1.28 : 1.0;
  const faceY = heroBuild === 'muscular_dad' ? 4.35 : heroBuild === 'kid' ? 3.1 : 3.95;

  switch (effective) {
    case 'snap_zoom': {
      // Dramatic punch-in zoom directly onto the hero's cylindrical head & expression
      const punch = 1 - Math.pow(1 - Math.min(1, clipProgress * 2.4), 3);
      const dist = THREE.MathUtils.lerp(9.2, 4.15, punch);
      outPos.set(heroBaseX + Math.sin(t * 2.2) * 0.25, faceY + 0.12, dist);
      outTarget.set(heroBaseX, faceY - 0.1, 0.2);
      roll = Math.sin(clipProgress * Math.PI) * 0.04;
      break;
    }
    case 'closeup':
      outPos.set(Math.sin(t * 0.45) * 1.1 * pullBack, faceY + 0.35, 7.6 * pullBack);
      outTarget.set(0, faceY - 0.25, 0);
      break;
    case 'hero_low':
      outPos.set(Math.sin(t * 0.5) * 2.2 * pullBack, 2.2, 10.6 * pullBack);
      outTarget.set(0, 3.2, 0);
      break;
    case 'orbit': {
      const ang = clipProgress * Math.PI * 1.4 - 0.7;
      const dist = 11.4 * pullBack;
      outPos.set(Math.sin(ang) * dist, 4.2 + Math.sin(t * 0.8) * 0.6, Math.cos(ang) * dist);
      outTarget.set(0, 3.0, 0);
      break;
    }
    case 'tracking_side':
      outPos.set(10.5 * pullBack, 3.4, 4.2 + Math.sin(t * 0.9) * 2.2);
      outTarget.set(0, 2.9, Math.sin(t * 1.4) * 0.5);
      break;
    case 'overhead':
      outPos.set(Math.sin(t * 0.35) * 3.0, 11.5 * pullBack, 9.2 * pullBack);
      outTarget.set(0, 2.2, 0);
      break;
    case 'dutch_action':
      outPos.set(-4.2 * pullBack + Math.sin(t * 0.9) * 1.5, 2.9, 10.2 * pullBack);
      outTarget.set(0, 3.0, 0);
      roll = 0.14 * Math.sin(clipProgress * Math.PI);
      break;
    case 'wide':
    default:
      outPos.set(Math.sin(t * 0.3) * 1.8 * pullBack, 4.2, 13.8 * pullBack);
      outTarget.set(0, 3.1, -0.5);
      break;
  }

  return roll;
}

export const StageViewport = forwardRef<StageHandle, StageViewportProps>(function StageViewport(
  { project, currentTime, isPlaying, playbackSpeed, onTimeAdvance, onActiveClipChange },
  ref
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const projectRef = useRef(project);
  const timeRef = useRef(currentTime);
  const playingRef = useRef(isPlaying);
  const speedRef = useRef(playbackSpeed);
  const onTimeAdvanceRef = useRef(onTimeAdvance);
  const onActiveClipChangeRef = useRef(onActiveClipChange);
  const userOrbitingRef = useRef(false);
  const recordingCancelRef = useRef(false);
  const recordingRef = useRef(false);

  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    heroRig: R6Rig;
    rivalRig: R6Rig;
    particles: ParticleSystem;
    renderFrame: (t: number, dt: number, forceScriptedCam: boolean) => void;
    syncEnvironment: (env: EnvironmentId, mood: LightingMood) => void;
    resetLastClip: () => void;
  } | null>(null);

  const [contextLost, setContextLost] = useState(false);

  // Sync mutable refs cleanly without tearing down WebGL
  projectRef.current = project;
  timeRef.current = currentTime;
  playingRef.current = isPlaying;
  speedRef.current = playbackSpeed;
  onTimeAdvanceRef.current = onTimeAdvance;
  onActiveClipChangeRef.current = onActiveClipChange;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly for rendering cost / pacing
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(426, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // needed for clean snapshot & composite capture
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();

    // Procedural studio environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, 9 / 16, 0.2, 220);
    camera.position.set(0, 4.2, 13.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 4.5;
    controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 2.8, 0);
    controls.addEventListener('start', () => {
      userOrbitingRef.current = true;
    });

    // Warm/cool 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xbfe0ff, 0x4e7d47, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3d6, 2.4);
    keyLight.position.set(14, 22, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 65;
    const d = 16;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.1);
    rimLight.position.set(-14, 10, -16);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    let currentEnv: EnvironmentId | null = null;
    let currentMood: LightingMood | null = null;
    let envGroup: THREE.Group | null = null;

    const syncEnvironment = (env: EnvironmentId, mood: LightingMood) => {
      if (env !== currentEnv) {
        if (envGroup) {
          scene.remove(envGroup);
          disposeObjectTree(envGroup);
        }
        envGroup = buildEnvironment(env, maxAniso);
        scene.add(envGroup);
        currentEnv = env;
      }
      if (mood !== currentMood || env === currentEnv) {
        const pal = getLightingPalette(env, mood);
        scene.background = new THREE.Color(pal.skyColor);
        scene.fog = new THREE.Fog(pal.fogColor, pal.fogNear, pal.fogFar);
        hemiLight.color.set(pal.hemiSky);
        hemiLight.groundColor.set(pal.hemiGround);
        hemiLight.intensity = pal.hemiIntensity;
        keyLight.color.set(pal.keyColor);
        keyLight.intensity = pal.keyIntensity;
        rimLight.color.set(pal.rimColor);
        rimLight.intensity = pal.rimIntensity;
        currentMood = mood;
      }
    };

    const heroRig = createR6Rig(projectRef.current.hero);
    const rivalRig = createR6Rig(projectRef.current.rival);
    const leoRig = createR6Rig(LEO_CONFIG);
    const ashRig = createR6Rig(ASH_CONFIG);
    scene.add(heroRig.root);
    scene.add(rivalRig.root);
    scene.add(leoRig.root);
    scene.add(ashRig.root);

    const particles = createParticleSystem();
    scene.add(particles.group);

    let lastClipId = '';
    let smoothedShake = 0;

    const renderFrame = (t: number, dt: number, forceScriptedCam: boolean) => {
      const proj = projectRef.current;
      const lookup = findClipAtTime(proj.clips, t);
      if (!lookup) {
        renderer.render(scene, camera);
        return;
      }

      const { clip, localTime, progress } = lookup;
      const targetEnv = clip.environment ?? proj.environment;
      if (targetEnv !== currentEnv || proj.lightingMood !== currentMood) {
        syncEnvironment(targetEnv, proj.lightingMood);
      }

      // Trigger clip-start sound & voiceover cue
      if (clip.id !== lastClipId) {
        lastClipId = clip.id;
        userOrbitingRef.current = false;
        onActiveClipChangeRef.current?.(clip.id);
        if (playingRef.current || recordingRef.current) {
          if (proj.sfxEnabled) {
            sfxEngine.playSkillCue(clip.heroSkill);
          }
          if (proj.voiceoverEnabled) {
            sfxEngine.playVoiceover(clip.id);
          }
        }
      }

      const showRival = clip.rivalVisible && proj.rival.enabled;
      const showFriends = Boolean(clip.showFriends && showRival);
      rivalRig.root.visible = showRival;
      heroRig.root.visible = proj.hero.enabled;
      leoRig.root.visible = showFriends;
      ashRig.root.visible = showFriends;

      const rivalDisplayCfg = clip.matchOutfit
        ? {
            ...proj.rival,
            torsoColor: proj.hero.torsoColor,
            legColor: proj.hero.legColor,
            accentColor: proj.hero.accentColor,
          }
        : proj.rival;

      heroRig.updateConfig(proj.hero, clip.heroFace, proj.showNameTags);
      rivalRig.updateConfig(rivalDisplayCfg, clip.rivalFace, proj.showNameTags);

      const heroBaseX = showFriends ? -1.45 : showRival ? -2.1 : 0;
      const heroBaseZ = showFriends ? 1.1 : 0;
      const heroBaseYaw = showRival ? 0.22 : 0;
      applySkillPose(
        heroRig,
        clip.heroSkill,
        localTime,
        progress,
        heroBaseX,
        heroBaseZ,
        heroBaseYaw,
        _poseMetaHero
      );

      let maxShake = _poseMetaHero.cameraShake;
      let maxFov = _poseMetaHero.fovBoost;

      const copyDelay = clip.copyDelay ?? 0.22;

      if (showRival) {
        const roseSkill = clip.copyMirror ? clip.heroSkill : clip.rivalSkill;
        const roseTime = clip.copyMirror ? Math.max(0, localTime - copyDelay) : localTime;
        applySkillPose(
          rivalRig,
          roseSkill,
          roseTime,
          progress,
          showFriends ? 1.55 : 2.1,
          showFriends ? 0.85 : -0.2,
          -0.25,
          _poseMetaRival
        );
        maxShake = Math.max(maxShake, _poseMetaRival.cameraShake);
        maxFov = Math.max(maxFov, _poseMetaRival.fovBoost);
      }

      if (showFriends) {
        const extraA = proj.extraCast?.[0] ?? LEO_CONFIG;
        const extraB = proj.extraCast?.[1] ?? ASH_CONFIG;
        const extraAFace = clip.heroSkill === 'facepalm_slap' ? ('shocked' as const) : extraA.face;
        const extraBFace = clip.copyMirror ? ('smile' as const) : extraB.face;
        leoRig.updateConfig(extraA, extraAFace, proj.showNameTags);
        ashRig.updateConfig(extraB, extraBFace, proj.showNameTags);

        const friendSkill = clip.copyMirror ? clip.heroSkill : 'idle';
        applySkillPose(
          leoRig,
          friendSkill,
          Math.max(0, localTime - copyDelay * 2.0),
          progress,
          -3.65,
          -1.4,
          0.35,
          _poseMetaLeo
        );
        applySkillPose(
          ashRig,
          friendSkill,
          Math.max(0, localTime - copyDelay * 3.0),
          progress,
          3.75,
          -1.5,
          -0.38,
          _poseMetaAsh
        );
      }

      // Particle VFX centered on hero / clash midpoint
      const vfxCenterX = showRival ? 0 : heroBaseX;
      particles.update(clip.vfx, t, dt, vfxCenterX, 0, clip.accentColor || proj.hero.accentColor);

      // Scripted camera choreography
      const allowScripted = forceScriptedCam || playingRef.current || !userOrbitingRef.current;
      if (allowScripted) {
        const roll = computeCameraTarget(
          clip.camera,
          clip.heroSkill,
          t,
          progress,
          showRival,
          showFriends,
          heroBaseX,
          proj.hero.build,
          _desiredPos,
          _desiredTarget
        );
        smoothedShake = THREE.MathUtils.damp(smoothedShake, maxShake, 14, Math.max(0.016, dt));
        if (smoothedShake > 0.005) {
          _desiredPos.x += Math.sin(t * 53) * smoothedShake;
          _desiredPos.y += Math.cos(t * 61) * smoothedShake * 0.7;
        }
        // Snappy jump-cut damping for dramatic zooms & rapid 2-second cuts
        const isSnappyCut = clip.camera === 'snap_zoom' || clip.duration <= 2.5;
        const dampFactor = isSnappyCut ? 15.0 : forceScriptedCam ? 7.5 : 5.5;
        const alpha = 1 - Math.exp(-dampFactor * Math.max(0.016, dt));
        camera.position.lerp(_desiredPos, alpha);
        controls.target.lerp(_desiredTarget, alpha);
        const targetFov = 42 + maxFov;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, alpha);
          camera.updateProjectionMatrix();
        }
        camera.lookAt(controls.target);
        if (Math.abs(roll) > 0.002) {
          camera.rotation.z += roll;
        }
      } else {
        controls.update();
      }

      renderer.render(scene, camera);
    };

    syncEnvironment(projectRef.current.environment, projectRef.current.lightingMood);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      controls,
      heroRig,
      rivalRig,
      particles,
      renderFrame,
      syncEnvironment,
      resetLastClip: () => {
        lastClipId = '';
      },
    };

    // Handle responsive sizing cleanly
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(355, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = 9 / 16;
      camera.updateProjectionMatrix();
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let lastStamp = performance.now();
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastStamp) / 1000);
      lastStamp = now;

      if (!recordingRef.current) {
        if (playingRef.current) {
          const total = getTotalDuration(projectRef.current.clips);
          const next = timeRef.current + dt * speedRef.current;
          const wrapped = next >= total ? 0 : next;
          timeRef.current = wrapped;
          onTimeAdvanceRef.current(wrapped);
        }
        renderFrame(timeRef.current, dt, false);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Draw initial frame synchronously once, then enter paced loop
    renderFrame(timeRef.current, 0.016, true);
    frameId = isSoftwareGl ? window.setTimeout(tick, 80) : requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      controls.dispose();
      heroRig.dispose();
      rivalRig.dispose();
      leoRig.dispose();
      ashRig.dispose();
      particles.dispose();
      if (envGroup) disposeObjectTree(envGroup);
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRefs.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    captureSnapshot: () => {
      const s = sceneRefs.current;
      if (!s) return null;
      const proj = projectRef.current;
      s.renderFrame(timeRef.current, 0.016, false);

      const outW = 1080;
      const outH = 1920;
      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const ctx = outCanvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(s.renderer.domElement, 0, 0, outW, outH);

      const lookup = findClipAtTime(proj.clips, timeRef.current);
      if (lookup) {
        drawCaptionOnCanvas(
          ctx,
          outW,
          outH,
          lookup.clip.caption,
          proj.captionStyle,
          proj.showWatermark,
          proj.watermarkText,
          lookup.clip.accentColor || proj.hero.accentColor,
          lookup.clip.highlightWord
        );
      }
      return outCanvas.toDataURL('image/png');
    },

    cancelRecording: () => {
      recordingCancelRef.current = true;
    },

    recordFullVideo: async (resolution, onProgress, onStateReset) => {
      const s = sceneRefs.current;
      if (!s) throw new Error('3D viewport not ready');

      const [outW, outH] = resolution === '720x1280' ? [720, 1280] : [540, 960];
      const compCanvas = document.createElement('canvas');
      compCanvas.width = outW;
      compCanvas.height = outH;
      const ctx = compCanvas.getContext('2d');
      if (!ctx) throw new Error('Unable to create export canvas');

      const total = getTotalDuration(projectRef.current.clips);
      const videoStream = compCanvas.captureStream(30);

      // Attach synchronized Web Audio stream if sound, voiceover, or music is active
      if (
        projectRef.current.sfxEnabled ||
        projectRef.current.voiceoverEnabled ||
        projectRef.current.musicMood !== 'none'
      ) {
        const audioStream = sfxEngine.getAudioStream();
        if (audioStream) {
          audioStream.getAudioTracks().forEach((track) => videoStream.addTrack(track));
        }
      }

      const mimeCandidates = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp9',
        'video/webm',
      ];
      const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

      const recorder = new MediaRecorder(videoStream, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: resolution === '720x1280' ? 4_500_000 : 2_600_000,
      });

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
        };
        recorder.onerror = (ev) => reject(ev);
      });

      recordingCancelRef.current = false;
      recordingRef.current = true;
      s.resetLastClip();
      onStateReset(0, true);
      sfxEngine.setEnabled(projectRef.current.sfxEnabled || projectRef.current.voiceoverEnabled);
      if (projectRef.current.musicMood !== 'none') {
        sfxEngine.startMusic(projectRef.current.musicMood);
      }

      recorder.start(200);
      const startMs = performance.now();
      let lastMs = startMs;

      await new Promise<void>((resolve) => {
        const pump = () => {
          const nowMs = performance.now();
          const elapsed = (nowMs - startMs) / 1000;
          const dt = Math.min(0.08, (nowMs - lastMs) / 1000);
          lastMs = nowMs;

          if (recordingCancelRef.current || elapsed >= total) {
            onProgress(100, total, total);
            resolve();
            return;
          }

          timeRef.current = elapsed;
          onTimeAdvanceRef.current(elapsed);
          s.renderFrame(elapsed, dt, true);

          ctx.drawImage(s.renderer.domElement, 0, 0, outW, outH);
          const lookup = findClipAtTime(projectRef.current.clips, elapsed);
          if (lookup) {
            drawCaptionOnCanvas(
              ctx,
              outW,
              outH,
              lookup.clip.caption,
              projectRef.current.captionStyle,
              projectRef.current.showWatermark,
              projectRef.current.watermarkText,
              lookup.clip.accentColor || projectRef.current.hero.accentColor,
              lookup.clip.highlightWord
            );
          }

          onProgress(Math.min(99, Math.round((elapsed / total) * 100)), elapsed, total);
          requestAnimationFrame(pump);
        };
        requestAnimationFrame(pump);
      });

      sfxEngine.stopMusic();
      sfxEngine.stopVoiceover();
      recordingRef.current = false;
      recorder.stop();
      return donePromise;
    },
  }));

  const lookup = findClipAtTime(project.clips, currentTime);
  const activeCaption = lookup?.clip.caption?.trim() ?? '';
  const activeAccent = lookup?.clip.accentColor ?? project.hero.accentColor;

  return (
    <div
      className="relative flex items-center justify-center overflow-hidden rounded-xl border border-[#262B36] bg-[#08090C] shadow-2xl"
      style={{ aspectRatio: '9 / 16', height: '100%', maxHeight: '100%', width: 'auto' }}
    >
      {/* Dedicated isolated WebGL mount node */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* WebGL fallback state */}
      {contextLost && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0E1014] px-6 text-center">
          <p className="font-display text-sm font-semibold text-white">Display context paused</p>
          <p className="mt-1 text-xs text-[#9099AB]">
            Waiting for graphics hardware to restore the 3D stage.
          </p>
        </div>
      )}

      {/* Optional Shorts / Reels / TikTok 9:16 Safe Zone Guides */}
      {project.showSafeZones && (
        <div className="pointer-events-none absolute inset-0 z-10 border border-white/20">
          <div className="absolute top-[10%] left-0 right-0 border-t border-dashed border-amber-400/50" />
          <div className="absolute bottom-[20%] left-0 right-0 border-t border-dashed border-amber-400/50" />
          <div className="absolute top-[10%] bottom-[20%] right-[14%] border-l border-dashed border-amber-400/50" />
          <span className="absolute top-[10.8%] left-2 text-[10px] font-medium text-amber-300/80">
            Top UI Safe
          </span>
          <span className="absolute bottom-[20.8%] left-2 text-[10px] font-medium text-amber-300/80">
            Caption Safe Zone
          </span>
        </div>
      )}

      {/* Live watermark overlay */}
      {project.showWatermark && project.watermarkText.trim() && (
        <div className="pointer-events-none absolute top-[3.5%] right-[5%] z-10 text-xs font-semibold tracking-tight text-white/85 drop-shadow">
          {project.watermarkText}
        </div>
      )}

      {/* Live caption overlay (matches burned-in export position) */}
      {activeCaption && project.captionStyle !== 'none' && (
        <div
          className="pointer-events-none absolute left-[6%] right-[6%] z-20 flex flex-col items-center text-center"
          style={{
            bottom:
              project.captionStyle === 'shorts_highlight'
                ? '20%'
                : project.captionStyle === 'bold_impact'
                ? '16%'
                : project.captionStyle === 'subtitle_bar'
                ? '14%'
                : '9%',
          }}
        >
          {project.captionStyle === 'shorts_highlight' && (
            <div
              className="font-display flex flex-wrap items-center justify-center gap-x-1.5 text-xl leading-tight font-extrabold sm:text-2xl"
              style={{
                textShadow:
                  '0 3px 0 #090A0E, 0 -2px 0 #090A0E, 2px 0 0 #090A0E, -2px 0 0 #090A0E, 2px 2px 0 #090A0E, -2px 2px 0 #090A0E, 0 6px 14px rgba(0,0,0,0.65)',
              }}
            >
              {activeCaption.split(/\s+/).map((word, idx) => {
                const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
                const hl = (lookup?.clip.highlightWord || '')
                  .toLowerCase()
                  .replace(/[^a-z0-9]/g, '');
                const isPop = hl ? clean === hl : word === word.toUpperCase() && word.length > 2;
                return (
                  <span key={`${word}-${idx}`} className={isPop ? 'text-[#FFE500]' : 'text-white'}>
                    {word}
                  </span>
                );
              })}
            </div>
          )}
          {project.captionStyle === 'subtitle_bar' && (
            <div className="rounded-lg bg-[#0C0E12]/85 px-3.5 py-2 text-sm font-semibold leading-snug text-white">
              {activeCaption}
            </div>
          )}
          {project.captionStyle === 'bold_impact' && (
            <>
              <div
                className="font-display text-lg leading-tight font-bold text-white sm:text-xl"
                style={{
                  textShadow:
                    '0 2px 0 #090A0D, 0 -2px 0 #090A0D, 2px 0 0 #090A0D, -2px 0 0 #090A0D, 0 4px 10px rgba(0,0,0,0.7)',
                }}
              >
                {activeCaption}
              </div>
              <div
                className="mt-1.5 h-1 w-10 rounded-full"
                style={{ backgroundColor: activeAccent }}
              />
            </>
          )}
          {project.captionStyle === 'minimal_bottom' && (
            <div
              className="text-sm font-semibold leading-snug text-slate-100"
              style={{ textShadow: '0 2px 6px rgba(0,0,0,0.85)' }}
            >
              {activeCaption}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
