import {
  CameraShotId,
  CharacterConfig,
  DurationPreset,
  EnvironmentId,
  FaceId,
  LightingMood,
  MusicMood,
  SkillId,
  TimelineClip,
  VfxType,
  VoiceName,
} from '../types';
import { makeClipId, scaleClipsToDuration } from '../presets';

export interface StoryBuildOptions {
  title: string;
  script: string;
  targetDuration: DurationPreset;
  pace: 'snappy' | 'auto';
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'your', 'just', 'into',
  'when', 'then', 'they', 'them', 'were', 'was', 'are', 'but', 'not', 'have',
  'has', 'had', 'out', 'all', 'our', 'who', 'why', 'what', 'how', 'his', 'her',
  'she', 'him', 'you', 'too', 'very', 'now', 'here', 'there', 'about', 'after',
]);

/**
 * Splits free-form story text into clean per-scene lines (one beat per clip).
 * Respects explicit line breaks; falls back to sentence splitting for paragraphs.
 */
export function splitStoryLines(script: string): string[] {
  const rawLines = script
    .split(/\r?\n+/)
    .map((l) => l.trim().replace(/^[-*•\d.)]+\s*/, ''))
    .filter(Boolean);

  if (rawLines.length === 0) return [];

  const expanded: string[] = [];
  for (const line of rawLines) {
    // If a single line is a long paragraph with multiple sentences, split it into beats
    if (line.length > 72 && /[.!?]\s+/.test(line)) {
      const parts = line
        .split(/(?<=[.!?])\s+/)
        .map((p) => p.trim())
        .filter(Boolean);
      expanded.push(...parts);
    } else {
      expanded.push(line);
    }
  }

  return expanded.slice(0, 60);
}

function pickHighlightWord(line: string): string | undefined {
  const words = line.split(/\s+/).filter(Boolean);
  if (words.length === 0) return undefined;
  // Prefer an already-ALL-CAPS emphasis word
  const caps = words.find((w) => {
    const clean = w.replace(/[^a-zA-Z]/g, '');
    return clean.length >= 2 && clean === clean.toUpperCase();
  });
  if (caps) return caps.replace(/[^a-zA-Z0-9!?']/g, '');

  // Otherwise pick the punchiest content word
  let best = words[words.length - 1];
  let bestScore = -1;
  for (const w of words) {
    const clean = w.replace(/[^a-zA-Z0-9]/g, '');
    const lower = clean.toLowerCase();
    if (clean.length < 3 || STOP_WORDS.has(lower)) continue;
    const score = clean.length + (/[!?]/.test(w) ? 3 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = clean;
    }
  }
  return best.replace(/[^a-zA-Z0-9!?']/g, '') || undefined;
}

function inferBeat(
  line: string,
  index: number,
  total: number
): {
  heroSkill: SkillId;
  rivalSkill: SkillId;
  rivalVisible: boolean;
  showFriends: boolean;
  camera: CameraShotId;
  heroFace: FaceId;
  rivalFace: FaceId;
  vfx: VfxType;
  accentColor: string;
} {
  const lower = line.toLowerCase();

  let heroSkill: SkillId = index === 0 ? 'wave' : index === total - 1 ? 'salute' : 'idle';
  let rivalSkill: SkillId = 'idle';
  let rivalVisible = true;
  let showFriends = /everyone|family|kids|squad|friends|neighbors|school|block|street|everyone/.test(lower);
  let camera: CameraShotId = index === 0 ? 'wide' : 'auto';
  let heroFace: FaceId = 'smile';
  let rivalFace: FaceId = 'smile';
  let vfx: VfxType = 'none';
  let accentColor = '#38BDF8';

  if (/snow|winter|cold|freeze|ice|storm/.test(lower)) {
    vfx = 'snow';
    accentColor = '#7DD3FC';
  } else if (/sparkle|shine|glow|magic|wow|amazing|huge|giant|strong/.test(lower)) {
    vfx = 'sparkles';
    accentColor = '#FACC15';
  } else if (/crush|love|blush|cute|heart|rose|kiss|like/.test(lower)) {
    vfx = 'hearts';
    accentColor = '#FF4D8D';
  } else if (/pool|splash|water|swim|beach/.test(lower)) {
    vfx = 'splash';
    accentColor = '#22B8E8';
  } else if (/party|win|victory|dance|celebrate|subscribe|follow/.test(lower)) {
    vfx = 'confetti';
    accentColor = '#EC4899';
  } else if (/slap|punch|hit|clash|sword|blade|fight|battle/.test(lower)) {
    vfx = 'sparks';
    accentColor = '#EF4444';
  } else if (/slam|explode|boom|crash|drop/.test(lower)) {
    vfx = 'shockwave';
    accentColor = '#DC2626';
  }

  // Action & emotion detection
  if (/flex|muscle|buff|strong|dad|gym|lift/.test(lower)) {
    heroSkill = 'flex_proud';
    rivalSkill = 'shocked';
    heroFace = 'determined';
    rivalFace = 'shocked';
    camera = index % 2 === 0 ? 'hero_low' : 'snap_zoom';
    if (vfx === 'none') vfx = 'sparkles';
    accentColor = '#EF4444';
  } else if (/shock|wait|what|omg|whoa|no way|scream|gasp|huge|crazy|\?!|!!/.test(lower)) {
    heroSkill = 'shocked';
    rivalSkill = 'shocked';
    heroFace = 'shocked';
    rivalFace = 'shocked';
    camera = 'snap_zoom';
    accentColor = '#EF4444';
  } else if (/slap|smack|bonk|oops|forgot|facepalm|broke|fail/.test(lower)) {
    heroSkill = 'facepalm_slap';
    rivalSkill = 'shocked';
    heroFace = 'shocked';
    rivalFace = 'shocked';
    camera = 'dutch_action';
    if (vfx === 'none') vfx = 'sparks';
    accentColor = '#F43F5E';
  } else if (/point|blame|look|stop|who |copy|stole|hey/.test(lower)) {
    heroSkill = 'point_react';
    rivalSkill = 'shocked';
    heroFace = 'determined';
    rivalFace = 'shocked';
    camera = index % 2 === 0 ? 'snap_zoom' : 'dutch_action';
    accentColor = '#F59E0B';
  } else if (/backflip|flip|trick|jump|stunt/.test(lower)) {
    heroSkill = 'backflip';
    rivalSkill = 'shocked';
    heroFace = 'determined';
    rivalFace = 'shocked';
    camera = 'wide';
    if (vfx === 'none') vfx = 'sparkles';
    accentColor = '#F59E0B';
  } else if (/sword|blade|slash|fight|attack|battle/.test(lower)) {
    heroSkill = 'sword_combo';
    rivalSkill = 'spin_kick';
    heroFace = 'fierce';
    rivalFace = 'fierce';
    camera = 'dutch_action';
    if (vfx === 'none') vfx = 'sparks';
    accentColor = '#EF4444';
  } else if (/power|charge|energy|angry|mad|boss|max/.test(lower)) {
    heroSkill = 'power_charge';
    rivalSkill = 'shocked';
    heroFace = 'fierce';
    rivalFace = 'shocked';
    camera = 'hero_low';
    if (vfx === 'none') vfx = 'aura';
    accentColor = '#EAB308';
  } else if (/run|sprint|chase|fast|race|escape|late/.test(lower)) {
    heroSkill = 'sprint';
    rivalSkill = 'sprint';
    heroFace = 'determined';
    rivalFace = 'shocked';
    camera = 'tracking_side';
    if (vfx === 'none') vfx = 'dust';
    accentColor = '#06B6D4';
  } else if (/walk|morning|arrive|home|street|house/.test(lower)) {
    heroSkill = 'walk';
    rivalSkill = 'idle';
    heroFace = 'smile';
    rivalFace = 'smile';
    camera = 'wide';
    accentColor = '#10B981';
  } else if (/fall|slip|trip|ouch|knock/.test(lower)) {
    heroSkill = 'fall_rise';
    rivalSkill = 'victory_dance';
    heroFace = 'shocked';
    rivalFace = 'laugh';
    camera = 'wide';
    if (vfx === 'none') vfx = 'dust';
    accentColor = '#8B5CF6';
  } else if (/dance|party|win|happy|celebrate|yay|best|laugh|funny/.test(lower)) {
    heroSkill = 'victory_dance';
    rivalSkill = 'victory_dance';
    heroFace = 'laugh';
    rivalFace = 'laugh';
    camera = 'orbit';
    showFriends = true;
    if (vfx === 'none') vfx = 'confetti';
    accentColor = '#EC4899';
  } else if (/shy|blush|crush|cute|love/.test(lower)) {
    heroSkill = 'blush_shy';
    rivalSkill = 'blush_shy';
    heroFace = 'blush';
    rivalFace = 'blush';
    camera = 'closeup';
    accentColor = '#FF4D8D';
  } else if (/sit|chill|relax|couch|eat|pancake/.test(lower)) {
    heroSkill = 'sit_chill';
    rivalSkill = 'wave';
    heroFace = 'smile';
    rivalFace = 'smile';
    camera = 'wide';
    accentColor = '#14B8A6';
  } else if (/stretch|warmup|ready/.test(lower)) {
    heroSkill = 'stretch_pose';
    rivalSkill = 'idle';
    heroFace = 'laugh';
    rivalFace = 'smile';
    camera = 'wide';
    accentColor = '#FACC15';
  } else if (/slam|smash|ground/.test(lower)) {
    heroSkill = 'jump_slam';
    rivalSkill = 'fall_rise';
    heroFace = 'fierce';
    rivalFace = 'shocked';
    camera = 'overhead';
    accentColor = '#DC2626';
  } else if (index === total - 1) {
    heroSkill = 'flex_proud';
    rivalSkill = 'wave';
    heroFace = 'shades';
    rivalFace = 'smile';
    camera = 'hero_low';
    showFriends = true;
    if (vfx === 'none') vfx = 'sparkles';
    accentColor = '#EF4444';
  }

  // Alternate camera angles subtly so consecutive cuts feel dynamic
  if (camera === 'auto') {
    const cycle: CameraShotId[] = ['wide', 'closeup', 'hero_low', 'snap_zoom', 'dutch_action', 'orbit'];
    camera = cycle[index % cycle.length];
  }

  if (/alone|only me|solo/.test(lower)) {
    rivalVisible = false;
    showFriends = false;
  }

  return {
    heroSkill,
    rivalSkill,
    rivalVisible,
    showFriends,
    camera,
    heroFace,
    rivalFace,
    vfx,
    accentColor,
  };
}

export function buildClipsFromStory(options: StoryBuildOptions): TimelineClip[] {
  const lines = splitStoryLines(options.script);
  if (lines.length === 0) return [];

  const rawClips: TimelineClip[] = lines.map((line, i) => {
    const beat = inferBeat(line, i, lines.length);
    const shortTitle =
      line.length > 22 ? `${line.slice(0, 20).trim()}…` : line.replace(/[.!?]+$/, '');
    return {
      id: makeClipId(),
      title: shortTitle || `Scene ${i + 1}`,
      duration: 2,
      heroSkill: beat.heroSkill,
      rivalSkill: beat.rivalSkill,
      rivalVisible: beat.rivalVisible,
      showFriends: beat.showFriends,
      camera: beat.camera,
      heroFace: beat.heroFace,
      rivalFace: beat.rivalFace,
      vfx: beat.vfx,
      caption: line,
      voiceoverText: line,
      highlightWord: pickHighlightWord(line),
      accentColor: beat.accentColor,
    };
  });

  if (options.pace === 'snappy') {
    return rawClips;
  }

  return scaleClipsToDuration(rawClips, options.targetDuration);
}

export interface StoryCastMatch {
  themeLabel: string;
  environment: EnvironmentId;
  lightingMood: LightingMood;
  musicMood: MusicMood;
  voiceName: VoiceName;
  voiceStyle: string;
  hero: CharacterConfig;
  rival: CharacterConfig;
  extraCast: [CharacterConfig, CharacterConfig];
}

/**
 * Picks matching character builds, outfits, hats, props, world, lighting, and voice
 * directly from the user's story title and script so every story feels tailor-made.
 */
export function inferStoryCast(title: string, script: string): StoryCastMatch {
  const text = `${title} ${script}`.toLowerCase();

  let match: StoryCastMatch;

  if (/pool|crush|rose|peter|swim|beach|splash|school/.test(text)) {
    match = {
      themeLabel: 'School Pool',
      environment: 'school_pool',
      lightingMood: 'pool_day',
      musicMood: 'upbeat',
      voiceName: 'Puck',
      voiceStyle: 'Energetic, playful short-form storyteller',
      hero: {
        id: 'hero',
        name: 'Peter',
        enabled: true,
        build: 'standard',
        skinColor: '#F6CCA8',
        torsoColor: '#2563EB',
        legColor: '#1E293B',
        accentColor: '#38BDF8',
        face: 'smile',
        hat: 'fluffy_hair',
        prop: 'none',
      },
      rival: {
        id: 'rival',
        name: 'Rose',
        enabled: true,
        build: 'mom',
        skinColor: '#FAD3BA',
        torsoColor: '#FF4D8D',
        legColor: '#F8FAFC',
        accentColor: '#FF85B3',
        face: 'blush',
        hat: 'bob_bow',
        prop: 'none',
      },
      extraCast: [
        {
          id: 'rival',
          name: 'Leo',
          enabled: true,
          build: 'kid',
          skinColor: '#F3C7A1',
          torsoColor: '#10B981',
          legColor: '#334155',
          accentColor: '#FACC15',
          face: 'laugh',
          hat: 'fluffy_hair',
          prop: 'none',
        },
        {
          id: 'rival',
          name: 'Ash',
          enabled: true,
          build: 'standard',
          skinColor: '#E5B48F',
          torsoColor: '#EF4444',
          legColor: '#111827',
          accentColor: '#38BDF8',
          face: 'determined',
          hat: 'headphones',
          prop: 'none',
        },
      ],
    };
  } else if (/king|queen|royal|castle|knight|dragon|crown|sword|magic|kingdom|prince|princess/.test(text)) {
    match = {
      themeLabel: 'Royal Quest',
      environment: 'dojo',
      lightingMood: 'golden',
      musicMood: 'epic',
      voiceName: 'Charon',
      voiceStyle: 'Dramatic cinematic movie trailer',
      hero: {
        id: 'hero',
        name: 'Royal Knight',
        enabled: true,
        build: 'muscular_dad',
        skinColor: '#E8B88A',
        torsoColor: '#475569',
        legColor: '#1E293B',
        accentColor: '#F59E0B',
        face: 'fierce',
        hat: 'helm',
        prop: 'blade',
      },
      rival: {
        id: 'rival',
        name: 'Monarch',
        enabled: true,
        build: 'mom',
        skinColor: '#FAD3BA',
        torsoColor: '#B45309',
        legColor: '#1E293B',
        accentColor: '#FACC15',
        face: 'determined',
        hat: 'crown',
        prop: 'trophy',
      },
      extraCast: [
        {
          id: 'rival',
          name: 'Squire',
          enabled: true,
          build: 'kid',
          skinColor: '#F6CCA8',
          torsoColor: '#1D4ED8',
          legColor: '#334155',
          accentColor: '#FBBF24',
          face: 'smile',
          hat: 'cap',
          prop: 'none',
        },
        {
          id: 'rival',
          name: 'Guard',
          enabled: true,
          build: 'standard',
          skinColor: '#D9A781',
          torsoColor: '#334155',
          legColor: '#0F172A',
          accentColor: '#EF4444',
          face: 'fierce',
          hat: 'helm',
          prop: 'hammer',
        },
      ],
    };
  } else if (/ninja|dojo|samurai|sensei|martial|train|katana|blade|slash|fight/.test(text)) {
    match = {
      themeLabel: 'Dojo Action',
      environment: 'dojo',
      lightingMood: 'golden',
      musicMood: 'epic',
      voiceName: 'Fenrir',
      voiceStyle: 'Dramatic cinematic movie trailer',
      hero: {
        id: 'hero',
        name: 'Blade Master',
        enabled: true,
        build: 'standard',
        skinColor: '#F3C69F',
        torsoColor: '#1E293B',
        legColor: '#0F172A',
        accentColor: '#EF4444',
        face: 'fierce',
        hat: 'hair_spike',
        prop: 'blade',
      },
      rival: {
        id: 'rival',
        name: 'Sensei',
        enabled: true,
        build: 'muscular_dad',
        skinColor: '#D9A781',
        torsoColor: '#7F1D1D',
        legColor: '#1E293B',
        accentColor: '#F59E0B',
        face: 'determined',
        hat: 'helm',
        prop: 'blade',
      },
      extraCast: [
        {
          id: 'rival',
          name: 'Apprentice',
          enabled: true,
          build: 'kid',
          skinColor: '#F6CCA8',
          torsoColor: '#F8FAFC',
          legColor: '#1E293B',
          accentColor: '#EF4444',
          face: 'determined',
          hat: 'fluffy_hair',
          prop: 'none',
        },
        {
          id: 'rival',
          name: 'Student',
          enabled: true,
          build: 'standard',
          skinColor: '#E8B88A',
          torsoColor: '#334155',
          legColor: '#0F172A',
          accentColor: '#FACC15',
          face: 'smile',
          hat: 'hair_spike',
          prop: 'none',
        },
      ],
    };
  } else if (/obby|parkour|speedrun|lava|checkpoint|race|tower|portal|neon|gamer/.test(text)) {
    match = {
      themeLabel: 'Obby Speedrun',
      environment: 'neon_obby',
      lightingMood: 'midnight',
      musicMood: 'upbeat',
      voiceName: 'Fenrir',
      voiceStyle: 'Fast, excited gaming Shorts narrator',
      hero: {
        id: 'hero',
        name: 'Speed Runner',
        enabled: true,
        build: 'standard',
        skinColor: '#F5CD30',
        torsoColor: '#0D69AC',
        legColor: '#0F172A',
        accentColor: '#38BDF8',
        face: 'determined',
        hat: 'headphones',
        prop: 'board',
      },
      rival: {
        id: 'rival',
        name: 'Pro Jumper',
        enabled: true,
        build: 'standard',
        skinColor: '#F6CCA8',
        torsoColor: '#F59E0B',
        legColor: '#1E293B',
        accentColor: '#EF4444',
        face: 'shades',
        hat: 'cap',
        prop: 'trophy',
      },
      extraCast: [
        {
          id: 'rival',
          name: 'Noob',
          enabled: true,
          build: 'kid',
          skinColor: '#F5CD30',
          torsoColor: '#0D69AC',
          legColor: '#A4BD47',
          accentColor: '#38BDF8',
          face: 'shocked',
          hat: 'none',
          prop: 'none',
        },
        {
          id: 'rival',
          name: 'Racer',
          enabled: true,
          build: 'mom',
          skinColor: '#FAD3BA',
          torsoColor: '#EC4899',
          legColor: '#1E293B',
          accentColor: '#FACC15',
          face: 'laugh',
          hat: 'headphones',
          prop: 'none',
        },
      ],
    };
  } else if (/city|rooftop|boss|villain|superhero|clash|battle|police|chase|heist|night/.test(text)) {
    match = {
      themeLabel: 'City Showdown',
      environment: 'city_rooftop',
      lightingMood: 'sunset',
      musicMood: 'epic',
      voiceName: 'Charon',
      voiceStyle: 'Dramatic cinematic movie trailer',
      hero: {
        id: 'hero',
        name: 'Sky Hero',
        enabled: true,
        build: 'muscular_dad',
        skinColor: '#F3C69F',
        torsoColor: '#1D4ED8',
        legColor: '#0F172A',
        accentColor: '#EF4444',
        face: 'determined',
        hat: 'hair_spike',
        prop: 'blade',
      },
      rival: {
        id: 'rival',
        name: 'Boss',
        enabled: true,
        build: 'muscular_dad',
        skinColor: '#D9A781',
        torsoColor: '#18181B',
        legColor: '#09090B',
        accentColor: '#F59E0B',
        face: 'fierce',
        hat: 'helm',
        prop: 'hammer',
      },
      extraCast: [
        {
          id: 'rival',
          name: 'Sidekick',
          enabled: true,
          build: 'kid',
          skinColor: '#F6CCA8',
          torsoColor: '#EF4444',
          legColor: '#1E293B',
          accentColor: '#FACC15',
          face: 'laugh',
          hat: 'cap',
          prop: 'none',
        },
        {
          id: 'rival',
          name: 'Scout',
          enabled: true,
          build: 'standard',
          skinColor: '#E5B48F',
          torsoColor: '#475569',
          legColor: '#1E293B',
          accentColor: '#38BDF8',
          face: 'determined',
          hat: 'headphones',
          prop: 'none',
        },
      ],
    };
  } else if (/snow|winter|ice|freeze|cold|santa|christmas/.test(text)) {
    match = {
      themeLabel: 'Winter Suburban',
      environment: 'suburban',
      lightingMood: 'flat_machinima',
      musicMood: 'upbeat',
      voiceName: 'Fenrir',
      voiceStyle: 'Warm, funny comedic friend',
      hero: {
        id: 'hero',
        name: 'Winter Dad',
        enabled: true,
        build: 'muscular_dad',
        skinColor: '#F3C69F',
        torsoColor: '#B91C1C',
        legColor: '#1E293B',
        accentColor: '#F8FAFC',
        face: 'determined',
        hat: 'cap',
        prop: 'none',
      },
      rival: {
        id: 'rival',
        name: 'Mom',
        enabled: true,
        build: 'mom',
        skinColor: '#FAD3BA',
        torsoColor: '#0EA5E9',
        legColor: '#334155',
        accentColor: '#F8FAFC',
        face: 'smile',
        hat: 'bob_bow',
        prop: 'none',
      },
      extraCast: [
        {
          id: 'rival',
          name: 'Kid',
          enabled: true,
          build: 'kid',
          skinColor: '#F6CCA8',
          torsoColor: '#F59E0B',
          legColor: '#1E293B',
          accentColor: '#FFFFFF',
          face: 'laugh',
          hat: 'fluffy_hair',
          prop: 'none',
        },
        {
          id: 'rival',
          name: 'Neighbor',
          enabled: true,
          build: 'standard',
          skinColor: '#E5B48F',
          torsoColor: '#0F766E',
          legColor: '#1E293B',
          accentColor: '#E0F2FE',
          face: 'shocked',
          hat: 'cap',
          prop: 'none',
        },
      ],
    };
  } else {
    // Classic clean suburban family machinima cast
    match = {
      themeLabel: 'Suburban Family',
      environment: 'suburban',
      lightingMood: 'flat_machinima',
      musicMood: 'upbeat',
      voiceName: 'Fenrir',
      voiceStyle: 'Fast, excited gaming Shorts narrator',
      hero: {
        id: 'hero',
        name: 'Buff Dad',
        enabled: true,
        build: 'muscular_dad',
        skinColor: '#F3C69F',
        torsoColor: '#B9382C',
        legColor: '#2B4C7E',
        accentColor: '#1E293B',
        face: 'determined',
        hat: 'fluffy_hair',
        prop: 'none',
      },
      rival: {
        id: 'rival',
        name: 'Mom',
        enabled: true,
        build: 'mom',
        skinColor: '#FAD3BA',
        torsoColor: '#E879A3',
        legColor: '#334155',
        accentColor: '#FDE68A',
        face: 'smile',
        hat: 'bob_bow',
        prop: 'none',
      },
      extraCast: [
        {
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
        },
        {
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
        },
      ],
    };
  }

  // Fine-grained prop & accessory overrides based on story words
  if (/music|dj|party|boombox|concert|beat/.test(text) && match.hero.prop === 'none') {
    match.hero.prop = 'boombox';
  } else if (/trophy|champion|winner|medal|cup/.test(text) && match.hero.prop === 'none') {
    match.hero.prop = 'trophy';
  } else if (/hammer|ban hammer|smash/.test(text)) {
    match.hero.prop = 'hammer';
  } else if (/skate|hoverboard|board/.test(text)) {
    match.hero.prop = 'board';
  } else if (/sword|blade|katana/.test(text)) {
    match.hero.prop = 'blade';
  }

  if (/cool|shades|sunglasses|swag/.test(text)) {
    match.hero.face = 'shades';
  }
  if (/noob/.test(text) && match.themeLabel === 'Suburban Family') {
    match.hero = {
      ...match.hero,
      name: 'Noob Classic',
      build: 'standard',
      skinColor: '#F5CD30',
      torsoColor: '#0D69AC',
      legColor: '#A4BD47',
      accentColor: '#EF4444',
      hat: 'cap',
    };
  }

  return match;
}

export const STORY_STARTERS: { label: string; title: string; script: string }[] = [
  {
    label: 'Funny Dad Day',
    title: 'Dad vs Snow Shovel',
    script: [
      'Normal morning on our quiet street.',
      'Then it started SNOWING in the middle of July!',
      'Dad walked out flexing his giant muscles.',
      'Mom stared in total SHOCK at the driveway.',
      'Dad forgot to open the garage door oops!',
      'Time for maximum dad STRENGTH!',
      'He did a casual front-yard BACKFLIP.',
      'Everyone on the block cheered and danced!',
      'Subscribe or Dad shovels your lawn next!',
    ].join('\n'),
  },
  {
    label: 'Dojo Ninja',
    title: 'Sensei Blade Trial',
    script: [
      'Welcome to the silent mountain dojo.',
      'The student walked in holding a training blade.',
      'Sensei stepped forward to test his strength!',
      'Wait... that sword slash was SO FAST!',
      'Charging full ninja energy now.',
      'Sparks exploded across the courtyard!',
      'Final backflip win before sunset!',
    ].join('\n'),
  },
  {
    label: 'Obby Speedrun',
    title: 'Neon Obby Race',
    script: [
      'Can I beat this crazy neon obby speedrun?',
      'Full sprint past the first checkpoint!',
      'Wait—I almost fell off the tower!',
      'Backflip shortcut straight over the jump!',
      'Even the noob racer stopped in shock!',
      'Victory dance at the finish line!',
    ].join('\n'),
  },
  {
    label: 'Royal Kingdom',
    title: 'Knight vs Monarch',
    script: [
      'A royal tournament began inside the kingdom.',
      'The golden monarch lifted the shiny crown trophy.',
      'Our brave knight marched forward ready for battle!',
      'Huge shockwave across the stone floor!',
      'Victory celebration with confetti everywhere!',
    ].join('\n'),
  },
];
