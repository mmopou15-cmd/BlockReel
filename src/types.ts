export type DurationPreset = 30 | 45 | 60 | 90 | 120 | 180;

export type SkillId =
  | 'idle'
  | 'wave'
  | 'flex_proud'
  | 'stretch_pose'
  | 'facepalm_slap'
  | 'blush_shy'
  | 'point_react'
  | 'walk'
  | 'sprint'
  | 'backflip'
  | 'sword_combo'
  | 'spin_kick'
  | 'power_charge'
  | 'jump_slam'
  | 'victory_dance'
  | 'fall_rise'
  | 'shocked'
  | 'sit_chill'
  | 'salute';

export type CameraShotId =
  | 'auto'
  | 'snap_zoom'
  | 'wide'
  | 'hero_low'
  | 'closeup'
  | 'orbit'
  | 'tracking_side'
  | 'overhead'
  | 'dutch_action';

export type EnvironmentId = 'suburban' | 'school_pool' | 'baseplate' | 'neon_obby' | 'city_rooftop' | 'dojo';

export type LightingMood = 'flat_machinima' | 'pool_day' | 'golden' | 'studio' | 'midnight' | 'sunset';

export type FaceId = 'smile' | 'blush' | 'determined' | 'shocked' | 'shades' | 'laugh' | 'fierce';

export type HatId =
  | 'none'
  | 'fluffy_hair'
  | 'bob_bow'
  | 'cap'
  | 'helm'
  | 'headphones'
  | 'crown'
  | 'hair_spike';

export type PropId = 'none' | 'blade' | 'hammer' | 'boombox' | 'trophy' | 'board';

export type CaptionStyle = 'shorts_highlight' | 'bold_impact' | 'subtitle_bar' | 'minimal_bottom' | 'none';

export type VfxType = 'none' | 'snow' | 'sparkles' | 'hearts' | 'splash' | 'sparks' | 'shockwave' | 'confetti' | 'aura' | 'dust';

export type MusicMood = 'none' | 'upbeat' | 'epic' | 'chill';

export type VoiceName = 'Puck' | 'Kore' | 'Fenrir' | 'Zephyr' | 'Charon';

export type CharacterBuild = 'standard' | 'kid' | 'mom' | 'muscular_dad';

export interface CharacterConfig {
  id: 'hero' | 'rival';
  name: string;
  enabled: boolean;
  build?: CharacterBuild;
  skinColor: string;
  torsoColor: string;
  legColor: string;
  accentColor: string;
  face: FaceId;
  hat: HatId;
  prop: PropId;
}

export interface TimelineClip {
  id: string;
  title: string;
  duration: number; // seconds
  heroSkill: SkillId;
  rivalSkill: SkillId;
  rivalVisible: boolean;
  copyMirror?: boolean; // Rose mirrors Peter's exact move with comedic delay
  copyDelay?: number; // seconds delay when mirroring
  showFriends?: boolean; // Shows Leo & Ash in the school pool crush chain
  matchOutfit?: boolean; // Rose magically matches Peter's outfit colors
  camera: CameraShotId;
  heroFace: FaceId;
  rivalFace: FaceId;
  vfx: VfxType;
  caption: string;
  voiceoverText?: string; // Optional spoken script (defaults to caption)
  highlightWord?: string; // Highlighted word in yellow/pink Shorts caption
  environment?: EnvironmentId;
  accentColor: string;
}

export interface VideoProject {
  title: string;
  targetDuration: number; // 30 to 180 seconds
  environment: EnvironmentId;
  lightingMood: LightingMood;
  captionStyle: CaptionStyle;
  musicMood: MusicMood;
  sfxEnabled: boolean;
  voiceoverEnabled: boolean;
  voiceName: VoiceName;
  voiceStyle: string;
  showSafeZones: boolean;
  showWatermark: boolean;
  showNameTags: boolean;
  watermarkText: string;
  hero: CharacterConfig;
  rival: CharacterConfig;
  extraCast?: [CharacterConfig, CharacterConfig];
  clips: TimelineClip[];
}

export interface SkillMeta {
  id: SkillId;
  label: string;
  category: 'Action' | 'Movement' | 'Emote';
  defaultVfx: VfxType;
  defaultCamera: CameraShotId;
  description: string;
  color: string;
}

export interface CameraMeta {
  id: CameraShotId;
  label: string;
  description: string;
}

export interface EnvironmentMeta {
  id: EnvironmentId;
  label: string;
  description: string;
  swatch: string;
}

export interface CharacterPreset {
  id: string;
  name: string;
  build?: CharacterBuild;
  skinColor: string;
  torsoColor: string;
  legColor: string;
  accentColor: string;
  face: FaceId;
  hat: HatId;
  prop: PropId;
}

export interface StoryTemplate {
  id: string;
  label: string;
  duration: DurationPreset;
  summary: string;
  environment: EnvironmentId;
  lightingMood: LightingMood;
  musicMood: MusicMood;
  clips: Omit<TimelineClip, 'id'>[];
}

export interface SavedStory {
  id: string;
  title: string;
  script: string;
  duration: DurationPreset;
  environment: EnvironmentId;
  lightingMood: LightingMood;
  updatedAt: number;
}
