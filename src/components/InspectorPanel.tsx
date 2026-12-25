import { Copy, Loader2, Mic, Play, Trash2, Users } from 'lucide-react';
import {
  CAMERA_PRESETS,
  CHARACTER_PRESETS,
  ENVIRONMENT_PRESETS,
  FACE_OPTIONS,
  HAT_OPTIONS,
  LIGHTING_MOODS,
  MUSIC_OPTIONS,
  PROP_OPTIONS,
  SKILL_LIBRARY,
  STORY_TEMPLATES,
  VFX_OPTIONS,
  VOICE_OPTIONS,
  VOICE_STYLES,
} from '../presets';
import {
  CaptionStyle,
  CharacterBuild,
  CharacterConfig,
  DurationPreset,
  EnvironmentId,
  FaceId,
  HatId,
  LightingMood,
  MusicMood,
  PropId,
  SavedStory,
  SkillId,
  StoryTemplate,
  TimelineClip,
  VfxType,
  VideoProject,
  VoiceName,
} from '../types';
import { StoryPanel } from './StoryPanel';

export type StudioTab = 'story' | 'director' | 'characters' | 'world' | 'captions';

interface InspectorPanelProps {
  tab: StudioTab;
  project: VideoProject;
  selectedClip: TimelineClip | null;
  savedStories: SavedStory[];
  voiceReadyIds: Record<string, boolean>;
  voiceBusyClipId: string | null;
  voiceBatchProgress: { done: number; total: number } | null;
  voiceError: string | null;
  onGenerateClipVoice: (clipId: string) => void;
  onGenerateAllVoices: () => void;
  onPreviewClipVoice: (clipId: string) => void;
  onUpdateClip: (clipId: string, patch: Partial<TimelineClip>) => void;
  onDuplicateClip: (clipId: string) => void;
  onDeleteClip: (clipId: string) => void;
  onUpdateProject: (patch: Partial<VideoProject>) => void;
  onUpdateCharacter: (which: 'hero' | 'rival', patch: Partial<CharacterConfig>) => void;
  onApplyTemplate: (template: StoryTemplate) => void;
  onBuildStory: (
    title: string,
    script: string,
    duration: DurationPreset,
    pace: 'snappy' | 'auto',
    autoStyleCast: boolean
  ) => void;
  onSaveStory: (title: string, script: string, duration: DurationPreset) => void;
  onDeleteStory: (storyId: string) => void;
  onLoadSavedStory: (story: SavedStory) => void;
  onOpenCurrentAsScript: () => string;
  onSwitchTab: (tab: StudioTab) => void;
}

const SWATCH_COLORS = [
  '#F5CD30',
  '#F3C69F',
  '#D9A781',
  '#0D69AC',
  '#EF4444',
  '#10B981',
  '#F59E0B',
  '#1E293B',
  '#475569',
  '#A4BD47',
  '#EC4899',
  '#F8FAFC',
];

const CAPTION_STYLES: { id: CaptionStyle; label: string }[] = [
  { id: 'shorts_highlight', label: 'Shorts Pop' },
  { id: 'bold_impact', label: 'Bold Impact' },
  { id: 'subtitle_bar', label: 'Dark Bar' },
  { id: 'minimal_bottom', label: 'Minimal' },
  { id: 'none', label: 'Hidden' },
];

const BUILD_OPTIONS: { id: CharacterBuild; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'kid', label: 'Kid' },
  { id: 'mom', label: 'Mom' },
  { id: 'muscular_dad', label: 'Muscular Dad' },
];

export function InspectorPanel({
  tab,
  project,
  selectedClip,
  savedStories,
  voiceReadyIds,
  voiceBusyClipId,
  voiceBatchProgress,
  voiceError,
  onGenerateClipVoice,
  onGenerateAllVoices,
  onPreviewClipVoice,
  onUpdateClip,
  onDuplicateClip,
  onDeleteClip,
  onUpdateProject,
  onUpdateCharacter,
  onApplyTemplate,
  onBuildStory,
  onSaveStory,
  onDeleteStory,
  onLoadSavedStory,
  onOpenCurrentAsScript,
  onSwitchTab,
}: InspectorPanelProps) {
  return (
    <aside className="studio-scroll flex h-full w-full flex-col overflow-y-auto border-l border-[#262B36] bg-[#13161C] p-4">
      {tab === 'story' && (
        <StoryPanel
          currentTitle={project.title}
          currentDuration={
            ([30, 45, 60, 90, 120, 180].includes(Math.round(project.targetDuration))
              ? Math.round(project.targetDuration)
              : 30) as DurationPreset
          }
          savedStories={savedStories}
          onBuildStory={onBuildStory}
          onSaveStory={onSaveStory}
          onDeleteStory={onDeleteStory}
          onLoadSavedStory={onLoadSavedStory}
          onOpenCurrentAsScript={onOpenCurrentAsScript}
        />
      )}

      {tab === 'director' && (
        <div className="flex flex-col gap-5">
          {/* Quick Story Templates */}
          <section>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[#9099AB]">Story templates</h2>
              <button
                type="button"
                onClick={() => onSwitchTab('story')}
                className="text-[11px] font-medium text-[#EF4444] transition-colors hover:text-[#F87171]"
              >
                + Write story
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {STORY_TEMPLATES.map((tpl) => {
                const active = project.title === tpl.label && project.targetDuration === tpl.duration;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onApplyTemplate(tpl)}
                    className={`flex flex-col items-start rounded-lg border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'border-[#EF4444] bg-[#EF4444]/12 text-white'
                        : 'border-[#262B36] bg-[#191D26] text-[#CBD5E1] hover:border-[#3A4252]'
                    }`}
                  >
                    <span className="truncate text-xs font-semibold">{tpl.label}</span>
                    <span className="font-mono-num mt-0.5 text-[11px] text-[#9099AB]">
                      {tpl.duration === 180 ? '3:00' : `${tpl.duration}s`} · {tpl.clips.length} cuts
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-[#262B36]" />

          {selectedClip ? (
            <>
              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="truncate text-xs font-semibold text-[#9099AB]">Selected clip</h2>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onDuplicateClip(selectedClip.id)}
                      title="Duplicate clip"
                      className="rounded-md p-1.5 text-[#9099AB] hover:bg-[#222733] hover:text-white"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteClip(selectedClip.id)}
                      disabled={project.clips.length <= 1}
                      title="Delete clip"
                      className="rounded-md p-1.5 text-[#9099AB] hover:bg-[#EF4444]/15 hover:text-[#EF4444] disabled:opacity-35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={selectedClip.title}
                  onChange={(e) => onUpdateClip(selectedClip.id, { title: e.target.value })}
                  className="w-full rounded-lg border border-[#262B36] bg-[#0E1014] px-3 py-2 text-xs font-medium text-white outline-none focus:border-[#EF4444]"
                  placeholder="Clip label"
                />

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#9099AB]">Duration</span>
                    <span className="font-mono-num font-medium text-white">
                      {selectedClip.duration.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={30}
                    step={0.5}
                    value={selectedClip.duration}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, { duration: Number(e.target.value) })
                    }
                    className="studio-range mt-2 w-full"
                  />
                </div>
              </section>

              {/* Hero Skill Picker */}
              <section>
                <h3 className="text-xs font-semibold text-[#9099AB]">Hero skill</h3>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {SKILL_LIBRARY.map((sk) => {
                    const active = selectedClip.heroSkill === sk.id;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() =>
                          onUpdateClip(selectedClip.id, {
                            heroSkill: sk.id as SkillId,
                            vfx: sk.defaultVfx,
                            accentColor: sk.color,
                          })
                        }
                        className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs font-medium transition-colors whitespace-nowrap truncate ${
                          active
                            ? 'border-[#EF4444] bg-[#EF4444]/15 text-white'
                            : 'border-[#262B36] bg-[#191D26] text-[#CBD5E1] hover:border-[#3A4252]'
                        }`}
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: sk.color }}
                        />
                        <span className="truncate">{sk.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Camera & VFX */}
              <section className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-medium text-[#9099AB]">Camera shot</label>
                  <select
                    value={selectedClip.camera}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, {
                        camera: e.target.value as TimelineClip['camera'],
                      })
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#262B36] bg-[#0E1014] px-2.5 py-2 text-xs text-white outline-none focus:border-[#EF4444]"
                  >
                    {CAMERA_PRESETS.map((cam) => (
                      <option key={cam.id} value={cam.id}>
                        {cam.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-[#9099AB]">Particle effect</label>
                  <select
                    value={selectedClip.vfx}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, { vfx: e.target.value as VfxType })
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#262B36] bg-[#0E1014] px-2.5 py-2 text-xs text-white outline-none focus:border-[#EF4444]"
                  >
                    {VFX_OPTIONS.map((fx) => (
                      <option key={fx.id} value={fx.id}>
                        {fx.label}
                      </option>
                    ))}
                  </select>
                </div>
              </section>

              {/* Face Expression & Rival Toggle */}
              <section className="flex flex-col gap-3">
                <div>
                  <label className="text-xs font-medium text-[#9099AB]">Hero expression</label>
                  <select
                    value={selectedClip.heroFace}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, { heroFace: e.target.value as FaceId })
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#262B36] bg-[#0E1014] px-2.5 py-2 text-xs text-white outline-none focus:border-[#EF4444]"
                  >
                    {FACE_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-lg border border-[#262B36] bg-[#191D26] p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <Users className="h-3.5 w-3.5 text-[#9099AB]" />
                      Include Rival in shot
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateClip(selectedClip.id, { rivalVisible: !selectedClip.rivalVisible })
                      }
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        selectedClip.rivalVisible
                          ? 'bg-[#EF4444] text-white'
                          : 'bg-[#262B36] text-[#9099AB] hover:text-white'
                      }`}
                    >
                      {selectedClip.rivalVisible ? 'On' : 'Off'}
                    </button>
                  </div>
                  {selectedClip.rivalVisible && (
                    <div className="mt-2.5 flex flex-col gap-2.5">
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateClip(selectedClip.id, { copyMirror: !selectedClip.copyMirror })
                          }
                          className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
                            selectedClip.copyMirror
                              ? 'bg-[#FF4D8D] text-white'
                              : 'bg-[#262B36] text-[#9099AB] hover:text-white'
                          }`}
                        >
                          Copy Chain
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateClip(selectedClip.id, { showFriends: !selectedClip.showFriends })
                          }
                          className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
                            selectedClip.showFriends
                              ? 'bg-[#38BDF8] text-[#090D16]'
                              : 'bg-[#262B36] text-[#9099AB] hover:text-white'
                          }`}
                        >
                          + Extra Cast
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateClip(selectedClip.id, { matchOutfit: !selectedClip.matchOutfit })
                          }
                          className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
                            selectedClip.matchOutfit
                              ? 'bg-[#FACC15] text-[#090D16]'
                              : 'bg-[#262B36] text-[#9099AB] hover:text-white'
                          }`}
                        >
                          Match Fit
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-[#9099AB]">Co-star skill</label>
                          <select
                            value={selectedClip.rivalSkill}
                            onChange={(e) =>
                              onUpdateClip(selectedClip.id, {
                                rivalSkill: e.target.value as SkillId,
                              })
                            }
                            className="mt-1 w-full rounded-md border border-[#262B36] bg-[#0E1014] px-2 py-1.5 text-xs text-white outline-none focus:border-[#EF4444]"
                          >
                            {SKILL_LIBRARY.map((sk) => (
                              <option key={sk.id} value={sk.id}>
                                {sk.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[11px] text-[#9099AB]">Co-star face</label>
                          <select
                            value={selectedClip.rivalFace}
                            onChange={(e) =>
                              onUpdateClip(selectedClip.id, { rivalFace: e.target.value as FaceId })
                            }
                            className="mt-1 w-full rounded-md border border-[#262B36] bg-[#0E1014] px-2 py-1.5 text-xs text-white outline-none focus:border-[#EF4444]"
                          >
                            {FACE_OPTIONS.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Per-clip caption & voiceover */}
                <div>
                  <label className="text-xs font-medium text-[#9099AB]">Shot caption</label>
                  <textarea
                    rows={2}
                    value={selectedClip.caption}
                    onChange={(e) => onUpdateClip(selectedClip.id, { caption: e.target.value })}
                    placeholder="Type on-screen text for this clip..."
                    className="mt-1.5 w-full resize-none rounded-lg border border-[#262B36] bg-[#0E1014] px-3 py-2 text-xs text-white outline-none focus:border-[#EF4444]"
                  />
                </div>

                <div className="rounded-lg border border-[#262B36] bg-[#191D26] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <Mic className="h-3.5 w-3.5 text-[#EF4444]" />
                      Clip voiceover
                    </span>
                    <span className="font-mono-num text-[10px] text-[#9099AB]">
                      {voiceReadyIds[selectedClip.id] ? 'Ready' : 'Not generated'}
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    value={selectedClip.voiceoverText ?? ''}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, { voiceoverText: e.target.value })
                    }
                    placeholder={`Speaks caption: "${selectedClip.caption || 'Add text...'}"`}
                    className="mt-2 w-full resize-none rounded-md border border-[#262B36] bg-[#0E1014] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#EF4444]"
                  />
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={Boolean(voiceBusyClipId) || Boolean(voiceBatchProgress)}
                      onClick={() => onGenerateClipVoice(selectedClip.id)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#EF4444] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#DC2626] disabled:opacity-50"
                    >
                      {voiceBusyClipId === selectedClip.id ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Generating…
                        </>
                      ) : voiceReadyIds[selectedClip.id] ? (
                        'Regenerate'
                      ) : (
                        'Generate voice'
                      )}
                    </button>
                    {voiceReadyIds[selectedClip.id] && (
                      <button
                        type="button"
                        onClick={() => onPreviewClipVoice(selectedClip.id)}
                        title="Play voiceover preview"
                        className="flex items-center justify-center rounded-md border border-[#262B36] bg-[#0E1014] px-2.5 py-1.5 text-[#CBD5E1] hover:border-[#3A4252] hover:text-white"
                      >
                        <Play className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  {voiceError && (
                    <p className="mt-2 text-[11px] leading-snug text-[#F87171]">{voiceError}</p>
                  )}
                </div>
              </section>
            </>
          ) : (
            <p className="text-xs text-[#9099AB]">Select a clip on the timeline to edit it.</p>
          )}
        </div>
      )}

      {tab === 'characters' && (
        <div className="flex flex-col gap-6">
          {(['hero', 'rival'] as const).map((which) => {
            const cfg = project[which];
            return (
              <section key={which} className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-white">
                    {which === 'hero' ? 'Main R6 Character' : 'Rival Character'}
                  </h2>
                  {which === 'rival' && (
                    <button
                      type="button"
                      onClick={() => onUpdateCharacter('rival', { enabled: !cfg.enabled })}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                        cfg.enabled ? 'bg-[#EF4444] text-white' : 'bg-[#262B36] text-[#9099AB]'
                      }`}
                    >
                      {cfg.enabled ? 'Enabled' : 'Hidden'}
                    </button>
                  )}
                </div>

                {/* Editable character name */}
                <input
                  type="text"
                  value={cfg.name}
                  onChange={(e) => onUpdateCharacter(which, { name: e.target.value })}
                  placeholder={which === 'hero' ? 'Hero name' : 'Co-star name'}
                  className="w-full rounded-md border border-[#262B36] bg-[#0E1014] px-2.5 py-1.5 text-xs font-medium text-white outline-none focus:border-[#EF4444]"
                />

                {/* Presets */}
                <div className="grid grid-cols-2 gap-1.5">
                  {CHARACTER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdateCharacter(which, {
                          name: preset.name,
                          build: preset.build ?? 'standard',
                          skinColor: preset.skinColor,
                          torsoColor: preset.torsoColor,
                          legColor: preset.legColor,
                          accentColor: preset.accentColor,
                          face: preset.face,
                          hat: preset.hat,
                          prop: preset.prop,
                        })
                      }
                      className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors ${
                        cfg.name === preset.name
                          ? 'border-[#EF4444] bg-[#EF4444]/12 text-white'
                          : 'border-[#262B36] bg-[#191D26] text-[#CBD5E1] hover:border-[#3A4252]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-sm border border-white/15"
                        style={{ backgroundColor: preset.torsoColor }}
                      />
                      <span className="truncate">{preset.name}</span>
                    </button>
                  ))}
                </div>

                {/* Body build contrast selector */}
                <div>
                  <label className="text-[11px] text-[#9099AB]">Body build</label>
                  <select
                    value={cfg.build ?? 'standard'}
                    onChange={(e) =>
                      onUpdateCharacter(which, { build: e.target.value as CharacterBuild })
                    }
                    className="mt-1 w-full rounded-md border border-[#262B36] bg-[#0E1014] px-2 py-1.5 text-xs text-white outline-none focus:border-[#EF4444]"
                  >
                    {BUILD_OPTIONS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Hat & Prop */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-[#9099AB]">Hat / Hair</label>
                    <select
                      value={cfg.hat}
                      onChange={(e) =>
                        onUpdateCharacter(which, { hat: e.target.value as HatId })
                      }
                      className="mt-1 w-full rounded-md border border-[#262B36] bg-[#0E1014] px-2 py-1.5 text-xs text-white outline-none focus:border-[#EF4444]"
                    >
                      {HAT_OPTIONS.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-[#9099AB]">Hand prop</label>
                    <select
                      value={cfg.prop}
                      onChange={(e) =>
                        onUpdateCharacter(which, { prop: e.target.value as PropId })
                      }
                      className="mt-1 w-full rounded-md border border-[#262B36] bg-[#0E1014] px-2 py-1.5 text-xs text-white outline-none focus:border-[#EF4444]"
                    >
                      {PROP_OPTIONS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Color Swatches */}
                <div className="flex flex-col gap-2">
                  {(
                    [
                      ['skinColor', 'Skin tone'],
                      ['torsoColor', 'Shirt'],
                      ['legColor', 'Pants'],
                      ['accentColor', 'Trim & VFX'],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field} className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#9099AB]">{label}</span>
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        {SWATCH_COLORS.slice(0, 7).map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => onUpdateCharacter(which, { [field]: hex })}
                            className={`h-4 w-4 rounded-sm border transition-transform ${
                              cfg[field].toLowerCase() === hex.toLowerCase()
                                ? 'scale-110 border-white'
                                : 'border-white/15 hover:scale-105'
                            }`}
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {which === 'hero' && <hr className="mt-2 border-[#262B36]" />}
              </section>
            );
          })}
        </div>
      )}

      {tab === 'world' && (
        <div className="flex flex-col gap-5">
          <section>
            <h2 className="text-xs font-semibold text-[#9099AB]">Stage environment</h2>
            <div className="mt-2.5 flex flex-col gap-2">
              {ENVIRONMENT_PRESETS.map((env) => {
                const active = project.environment === env.id;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => {
                      // Apply globally and clear clip overrides so user sees immediate change
                      onUpdateProject({
                        environment: env.id as EnvironmentId,
                        clips: project.clips.map((c) => ({ ...c, environment: undefined })),
                      });
                    }}
                    className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#EF4444] bg-[#EF4444]/12'
                        : 'border-[#262B36] bg-[#191D26] hover:border-[#3A4252]'
                    }`}
                  >
                    <span
                      className="h-8 w-8 shrink-0 rounded-md border border-white/15"
                      style={{ backgroundColor: env.swatch }}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-white">{env.label}</div>
                      <div className="truncate text-[11px] text-[#9099AB]">{env.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-[#262B36]" />

          <section>
            <h2 className="text-xs font-semibold text-[#9099AB]">Lighting mood</h2>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {LIGHTING_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateProject({ lightingMood: m.id as LightingMood })}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                    project.lightingMood === m.id
                      ? 'border-[#EF4444] bg-[#EF4444]/12 text-white'
                      : 'border-[#262B36] bg-[#191D26] text-[#CBD5E1] hover:border-[#3A4252]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: m.color }}
                  />
                  <span className="truncate">{m.label}</span>
                </button>
              ))}
            </div>
          </section>

          {selectedClip && (
            <>
              <hr className="border-[#262B36]" />
              <section>
                <label className="text-xs font-semibold text-[#9099AB]">
                  Scene override for “{selectedClip.title}”
                </label>
                <select
                  value={selectedClip.environment ?? ''}
                  onChange={(e) =>
                    onUpdateClip(selectedClip.id, {
                      environment: (e.target.value || undefined) as EnvironmentId | undefined,
                    })
                  }
                  className="mt-2 w-full rounded-lg border border-[#262B36] bg-[#0E1014] px-2.5 py-2 text-xs text-white outline-none focus:border-[#EF4444]"
                >
                  <option value="">Use stage default</option>
                  {ENVIRONMENT_PRESETS.map((env) => (
                    <option key={env.id} value={env.id}>
                      {env.label}
                    </option>
                  ))}
                </select>
              </section>
            </>
          )}
        </div>
      )}

      {tab === 'captions' && (
        <div className="flex flex-col gap-5">
          <section>
            <h2 className="text-xs font-semibold text-[#9099AB]">Caption style</h2>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {CAPTION_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onUpdateProject({ captionStyle: st.id })}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                    project.captionStyle === st.id
                      ? 'border-[#EF4444] bg-[#EF4444]/12 text-white'
                      : 'border-[#262B36] bg-[#191D26] text-[#CBD5E1] hover:border-[#3A4252]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </section>

          <hr className="border-[#262B36]" />

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#9099AB]">Creator watermark</span>
              <button
                type="button"
                onClick={() => onUpdateProject({ showWatermark: !project.showWatermark })}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                  project.showWatermark ? 'bg-[#EF4444] text-white' : 'bg-[#262B36] text-[#9099AB]'
                }`}
              >
                {project.showWatermark ? 'On' : 'Off'}
              </button>
            </div>
            {project.showWatermark && (
              <input
                type="text"
                value={project.watermarkText}
                onChange={(e) => onUpdateProject({ watermarkText: e.target.value })}
                placeholder="@yourhandle"
                className="w-full rounded-lg border border-[#262B36] bg-[#0E1014] px-3 py-2 text-xs text-white outline-none focus:border-[#EF4444]"
              />
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-[#9099AB]">Overhead name tags</span>
              <button
                type="button"
                onClick={() => onUpdateProject({ showNameTags: !project.showNameTags })}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                  project.showNameTags ? 'bg-[#EF4444] text-white' : 'bg-[#262B36] text-[#9099AB]'
                }`}
              >
                {project.showNameTags ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-[#9099AB]">9:16 Safe zone guides</span>
              <button
                type="button"
                onClick={() => onUpdateProject({ showSafeZones: !project.showSafeZones })}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                  project.showSafeZones ? 'bg-[#F59E0B] text-black' : 'bg-[#262B36] text-[#9099AB]'
                }`}
              >
                {project.showSafeZones ? 'Shown' : 'Hidden'}
              </button>
            </div>
          </section>

          <hr className="border-[#262B36]" />

          {/* Narrator Voiceover Section */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <Mic className="h-3.5 w-3.5 text-[#EF4444]" />
                Voiceover narrator
              </span>
              <button
                type="button"
                onClick={() => onUpdateProject({ voiceoverEnabled: !project.voiceoverEnabled })}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                  project.voiceoverEnabled ? 'bg-[#EF4444] text-white' : 'bg-[#262B36] text-[#9099AB]'
                }`}
              >
                {project.voiceoverEnabled ? 'On' : 'Muted'}
              </button>
            </div>

            <div>
              <label className="text-[11px] text-[#9099AB]">Narrator voice</label>
              <select
                value={project.voiceName}
                onChange={(e) =>
                  onUpdateProject({ voiceName: e.target.value as VoiceName })
                }
                className="mt-1.5 w-full rounded-lg border border-[#262B36] bg-[#0E1014] px-2.5 py-2 text-xs text-white outline-none focus:border-[#EF4444]"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} — {v.tone}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] text-[#9099AB]">Delivery style</label>
              <select
                value={project.voiceStyle}
                onChange={(e) => onUpdateProject({ voiceStyle: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#262B36] bg-[#0E1014] px-2.5 py-2 text-xs text-white outline-none focus:border-[#EF4444]"
              >
                {VOICE_STYLES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={Boolean(voiceBatchProgress) || Boolean(voiceBusyClipId)}
              onClick={onGenerateAllVoices}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#EF4444] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#DC2626] disabled:opacity-50"
            >
              {voiceBatchProgress ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating {voiceBatchProgress.total} clips…
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" />
                  Generate all voiceovers
                </>
              )}
            </button>

            <p className="font-mono-num text-[11px] text-[#9099AB]">
              {Object.values(voiceReadyIds).filter(Boolean).length} / {project.clips.length} clips
              voiced · 1 batch request · auto-ducks music
            </p>
            {voiceError && (
              <p className="text-[11px] leading-snug text-[#F87171]">{voiceError}</p>
            )}
          </section>

          <hr className="border-[#262B36]" />

          <section className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold text-[#9099AB]">Audio & Music</h2>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#CBD5E1]">Skill sound effects</span>
              <button
                type="button"
                onClick={() => onUpdateProject({ sfxEnabled: !project.sfxEnabled })}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                  project.sfxEnabled ? 'bg-[#EF4444] text-white' : 'bg-[#262B36] text-[#9099AB]'
                }`}
              >
                {project.sfxEnabled ? 'On' : 'Muted'}
              </button>
            </div>
            <div>
              <label className="text-[11px] text-[#9099AB]">Background beat</label>
              <select
                value={project.musicMood}
                onChange={(e) =>
                  onUpdateProject({ musicMood: e.target.value as MusicMood })
                }
                className="mt-1.5 w-full rounded-lg border border-[#262B36] bg-[#0E1014] px-2.5 py-2 text-xs text-white outline-none focus:border-[#EF4444]"
              >
                {MUSIC_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </section>
        </div>
      )}
    </aside>
  );
}
