/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanelRightClose, PanelRightOpen, Upload } from 'lucide-react';
import { ExportModal } from './components/ExportModal';
import { InspectorPanel, StudioTab } from './components/InspectorPanel';
import { StageHandle, StageViewport } from './components/StageViewport';
import { TimelineDock } from './components/TimelineDock';
import { sfxEngine } from './audio/sfxEngine';
import {
  createInitialProject,
  createProjectFromTemplate,
  makeClipId,
  scaleClipsToDuration,
} from './presets';
import {
  CharacterConfig,
  DurationPreset,
  SavedStory,
  StoryTemplate,
  TimelineClip,
  VideoProject,
} from './types';
import { buildClipsFromStory, inferStoryCast } from './utils/storyParser';
import { getTotalDuration } from './utils/time';

const STORAGE_KEY = 'blockreel_r6_project_v3';
const SAVED_STORIES_KEY = 'blockreel_saved_stories_v1';

function loadSavedStories(): SavedStory[] {
  try {
    const raw = window.localStorage.getItem(SAVED_STORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedStory[]) : [];
  } catch {
    return [];
  }
}

function loadSavedProject(): VideoProject {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProject();
    const parsed = JSON.parse(raw) as Partial<VideoProject>;
    if (!parsed || !Array.isArray(parsed.clips) || parsed.clips.length === 0) {
      return createInitialProject();
    }
    const base = createInitialProject();
    return {
      ...base,
      ...parsed,
      hero: {
        ...base.hero,
        ...(parsed.hero ?? {}),
        build: parsed.hero?.build ?? base.hero.build,
      },
      rival: {
        ...base.rival,
        ...(parsed.rival ?? {}),
        build: parsed.rival?.build ?? base.rival.build,
      },
      voiceoverEnabled: parsed.voiceoverEnabled ?? base.voiceoverEnabled,
      voiceName: parsed.voiceName ?? base.voiceName,
      voiceStyle: parsed.voiceStyle ?? base.voiceStyle,
    };
  } catch {
    return createInitialProject();
  }
}

const NAV_TABS: { id: StudioTab; label: string }[] = [
  { id: 'story', label: 'Story' },
  { id: 'director', label: 'Director' },
  { id: 'characters', label: 'Characters' },
  { id: 'world', label: 'World' },
  { id: 'captions', label: 'Captions' },
];

export default function App() {
  const [initialProject] = useState<VideoProject>(() => loadSavedProject());
  const [project, setProject] = useState<VideoProject>(initialProject);
  const [savedStories, setSavedStories] = useState<SavedStory[]>(() => loadSavedStories());
  const [activeTab, setActiveTab] = useState<StudioTab>('story');
  const [selectedClipId, setSelectedClipId] = useState<string>(
    initialProject.clips[0]?.id ?? ''
  );
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [voiceReadyIds, setVoiceReadyIds] = useState<Record<string, boolean>>({});
  const [voiceBusyClipId, setVoiceBusyClipId] = useState<string | null>(null);
  const [voiceBatchProgress, setVoiceBatchProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const stageRef = useRef<StageHandle | null>(null);

  // Ensure selectedClipId stays valid
  useEffect(() => {
    if (!project.clips.some((c) => c.id === selectedClipId) && project.clips.length > 0) {
      setSelectedClipId(project.clips[0].id);
    }
  }, [project.clips, selectedClipId]);

  // Persist edits locally
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    } catch {
      // ignore storage quota failures
    }
  }, [project]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORIES_KEY, JSON.stringify(savedStories));
    } catch {
      // ignore storage quota failures
    }
  }, [savedStories]);

  // Sync audio playback with play state & mood
  useEffect(() => {
    sfxEngine.setEnabled(project.sfxEnabled);
    if (isPlaying && project.sfxEnabled && project.musicMood !== 'none' && !exportOpen) {
      sfxEngine.startMusic(project.musicMood);
    } else {
      sfxEngine.stopMusic();
    }
    return () => {
      sfxEngine.stopMusic();
    };
  }, [isPlaying, project.sfxEnabled, project.musicMood, exportOpen]);

  // Keyboard shortcuts (Space: play/pause, H: toggle inspector)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.key === 'h' || e.key === 'H') {
        setPanelOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const totalDuration = useMemo(() => getTotalDuration(project.clips), [project.clips]);

  const selectedClip = useMemo(
    () => project.clips.find((c) => c.id === selectedClipId) ?? project.clips[0] ?? null,
    [project.clips, selectedClipId]
  );

  const handleUpdateProject = useCallback((patch: Partial<VideoProject>) => {
    setProject((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateCharacter = useCallback(
    (which: 'hero' | 'rival', patch: Partial<CharacterConfig>) => {
      setProject((prev) => ({
        ...prev,
        [which]: { ...prev[which], ...patch },
      }));
    },
    []
  );

  const handleUpdateClip = useCallback((clipId: string, patch: Partial<TimelineClip>) => {
    setProject((prev) => ({
      ...prev,
      clips: prev.clips.map((c) => (c.id === clipId ? { ...c, ...patch } : c)),
    }));
  }, []);

  const handleDuplicateClip = useCallback((clipId: string) => {
    setProject((prev) => {
      const idx = prev.clips.findIndex((c) => c.id === clipId);
      if (idx === -1) return prev;
      const clone: TimelineClip = {
        ...prev.clips[idx],
        id: makeClipId(),
        title: `${prev.clips[idx].title} Copy`,
      };
      const next = [...prev.clips];
      next.splice(idx + 1, 0, clone);
      setSelectedClipId(clone.id);
      return { ...prev, clips: next };
    });
  }, []);

  const handleDeleteClip = useCallback((clipId: string) => {
    setProject((prev) => {
      if (prev.clips.length <= 1) return prev;
      const next = prev.clips.filter((c) => c.id !== clipId);
      return { ...prev, clips: next };
    });
  }, []);

  const handleAddClip = useCallback(() => {
    const newClip: TimelineClip = {
      id: makeClipId(),
      title: `Scene ${project.clips.length + 1}`,
      duration: 5,
      heroSkill: 'backflip',
      rivalSkill: 'idle',
      rivalVisible: false,
      camera: 'auto',
      heroFace: 'determined',
      rivalFace: 'fierce',
      vfx: 'shockwave',
      caption: 'Next R6 move incoming',
      accentColor: '#F59E0B',
    };
    setProject((prev) => {
      const next = [...prev.clips, newClip];
      return { ...prev, clips: next };
    });
    setSelectedClipId(newClip.id);
  }, [project.clips.length]);

  const handleFitDuration = useCallback((seconds: DurationPreset) => {
    setProject((prev) => ({
      ...prev,
      targetDuration: seconds,
      clips: scaleClipsToDuration(prev.clips, seconds),
    }));
    setCurrentTime(0);
  }, []);

  const handleApplyTemplate = useCallback((template: StoryTemplate) => {
    sfxEngine.stopVoiceover();
    sfxEngine.clearVoiceover();
    setVoiceReadyIds({});
    setVoiceError(null);
    const fresh = createProjectFromTemplate(template);
    setProject(fresh);
    setSelectedClipId(fresh.clips[0]?.id ?? '');
    setCurrentTime(0);
    setIsPlaying(true);
  }, []);

  const handleOpenCurrentAsScript = useCallback(() => {
    return project.clips
      .map((c) => (c.voiceoverText?.trim() || c.caption.trim()))
      .filter(Boolean)
      .join('\n');
  }, [project.clips]);

  const handleBuildStory = useCallback(
    (
      title: string,
      script: string,
      duration: DurationPreset,
      pace: 'snappy' | 'auto',
      autoStyleCast: boolean
    ) => {
      const clips = buildClipsFromStory({ title, script, targetDuration: duration, pace });
      if (clips.length === 0) return;
      sfxEngine.stopVoiceover();
      sfxEngine.clearVoiceover();
      setVoiceReadyIds({});
      setVoiceError(null);
      const nextDuration = clips.reduce((acc, c) => acc + c.duration, 0);
      const castMatch = autoStyleCast ? inferStoryCast(title, script) : null;
      setProject((prev) => ({
        ...prev,
        title,
        targetDuration: Math.round(nextDuration),
        captionStyle: 'shorts_highlight',
        ...(castMatch
          ? {
              environment: castMatch.environment,
              lightingMood: castMatch.lightingMood,
              musicMood: castMatch.musicMood,
              voiceName: castMatch.voiceName,
              voiceStyle: castMatch.voiceStyle,
              hero: castMatch.hero,
              rival: castMatch.rival,
              extraCast: castMatch.extraCast,
            }
          : {}),
        clips,
      }));
      setSelectedClipId(clips[0].id);
      setCurrentTime(0);
      setIsPlaying(true);
    },
    []
  );

  const handleSaveStory = useCallback(
    (title: string, script: string, duration: DurationPreset) => {
      setSavedStories((prev) => {
        const existingIdx = prev.findIndex(
          (s) => s.title.toLowerCase() === title.toLowerCase()
        );
        const entry: SavedStory = {
          id: existingIdx >= 0 ? prev[existingIdx].id : `story-${Date.now().toString(36)}`,
          title,
          script,
          duration,
          environment: project.environment,
          lightingMood: project.lightingMood,
          updatedAt: Date.now(),
        };
        if (existingIdx >= 0) {
          const next = [...prev];
          next[existingIdx] = entry;
          return next;
        }
        return [entry, ...prev];
      });
    },
    [project.environment, project.lightingMood]
  );

  const handleDeleteStory = useCallback((storyId: string) => {
    setSavedStories((prev) => prev.filter((s) => s.id !== storyId));
  }, []);

  const handleLoadSavedStory = useCallback((story: SavedStory) => {
    setProject((prev) => ({
      ...prev,
      environment: story.environment,
      lightingMood: story.lightingMood,
    }));
  }, []);

  const synthesizeClipVoice = useCallback(
    async (clip: TimelineClip): Promise<void> => {
      const spokenText = (clip.voiceoverText?.trim() || clip.caption.trim());
      if (!spokenText) {
        throw new Error('Add a caption or voiceover line first.');
      }
      const res = await fetch('/api/voiceover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: spokenText,
          voice: project.voiceName,
          style: project.voiceStyle,
        }),
      });
      const data = (await res.json()) as { audioBase64?: string; error?: string };
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'Could not generate voiceover audio.');
      }
      await sfxEngine.storeVoiceoverFromBase64(clip.id, data.audioBase64);
      setVoiceReadyIds((prev) => ({ ...prev, [clip.id]: true }));
    },
    [project.voiceName, project.voiceStyle]
  );

  const handleGenerateClipVoice = useCallback(
    async (clipId: string) => {
      const clip = project.clips.find((c) => c.id === clipId);
      if (!clip) return;
      setVoiceError(null);
      setVoiceBusyClipId(clipId);
      try {
        await synthesizeClipVoice(clip);
        sfxEngine.setEnabled(true);
        sfxEngine.playVoiceover(clip.id);
      } catch (err) {
        setVoiceError(err instanceof Error ? err.message : 'Voiceover generation failed.');
      } finally {
        setVoiceBusyClipId(null);
      }
    },
    [project.clips, synthesizeClipVoice]
  );

  const handleGenerateAllVoices = useCallback(async () => {
    const speakable = project.clips.filter((c) => (c.voiceoverText?.trim() || c.caption.trim()));
    if (speakable.length === 0) {
      setVoiceError('Add captions or voiceover lines to your clips first.');
      return;
    }
    const clipIds = speakable.map((c) => c.id);
    const lines = speakable.map((c) => (c.voiceoverText?.trim() || c.caption.trim()));

    setVoiceError(null);
    setVoiceBatchProgress({ done: 0, total: speakable.length });
    try {
      // Single batched API call avoids hitting the Free Tier 3 RPM / 10 RPD limit!
      const res = await fetch('/api/voiceover/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lines,
          voice: project.voiceName,
          style: project.voiceStyle,
        }),
      });
      const data = (await res.json()) as {
        audioBase64?: string;
        error?: string;
        rateLimited?: boolean;
      };
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'Could not generate voiceover audio.');
      }

      await sfxEngine.storeBatchVoiceoverFromBase64(clipIds, lines, data.audioBase64);
      const readyMap: Record<string, boolean> = {};
      clipIds.forEach((id) => {
        readyMap[id] = true;
      });
      setVoiceReadyIds((prev) => ({ ...prev, ...readyMap }));
      setVoiceBatchProgress({ done: speakable.length, total: speakable.length });
      setProject((prev) => ({ ...prev, voiceoverEnabled: true }));
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'Voiceover generation failed.');
    } finally {
      setVoiceBatchProgress(null);
    }
  }, [project.clips, project.voiceName, project.voiceStyle]);

  const handlePreviewClipVoice = useCallback((clipId: string) => {
    sfxEngine.setEnabled(true);
    sfxEngine.playVoiceover(clipId);
  }, []);

  const handleSelectClip = useCallback(
    (clipId: string, jumpToStart: boolean) => {
      setSelectedClipId(clipId);
      if (jumpToStart) {
        let cursor = 0;
        for (const c of project.clips) {
          if (c.id === clipId) break;
          cursor += c.duration;
        }
        setCurrentTime(cursor);
      }
    },
    [project.clips]
  );

  const handleSnapshot = useCallback(() => {
    const dataUrl = stageRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `blockreel-frame-${Math.round(currentTime)}s.png`;
    link.click();
  }, [currentTime]);

  const handleOpenExport = useCallback(() => {
    setIsPlaying(false);
    setExportOpen(true);
  }, []);

  const handleStartExport = useCallback(
    (
      resolution: '720x1280' | '540x960',
      onProgress: (pct: number, elapsed: number, total: number) => void
    ) => {
      if (!stageRef.current) {
        return Promise.reject(new Error('Viewport not initialized'));
      }
      return stageRef.current.recordFullVideo(resolution, onProgress, (t, p) => {
        setCurrentTime(t);
        setIsPlaying(p);
      });
    },
    []
  );

  const handleCancelExport = useCallback(() => {
    stageRef.current?.cancelRecording();
  }, []);

  const handleActiveClipChange = useCallback(
    (clipId: string) => {
      if (isPlaying) {
        setSelectedClipId(clipId);
      }
    },
    [isPlaying]
  );

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0E1014] text-[#F1F4F8]">
      {/* Exact 3-Zone Top Bar Contract */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-8 border-b border-[#262B36] bg-[#13161C] px-5">
        {/* Zone 1: Single text element wordmark */}
        <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          BlockReel
        </span>

        {/* Zone 2: 4 clean single-line navigation tabs */}
        <nav className="flex items-center gap-6 text-sm font-medium" aria-label="Studio workspace">
          {NAV_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (!panelOpen) setPanelOpen(true);
                  if (window.innerWidth < 1024) setMobileDrawerOpen(true);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-white' : 'text-[#9099AB] hover:text-white'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute right-0 -bottom-[17px] left-0 h-0.5 bg-[#EF4444]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <button
          type="button"
          onClick={handleOpenExport}
          className="flex items-center gap-2 rounded-lg bg-[#EF4444] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#DC2626] whitespace-nowrap shrink-0"
        >
          <Upload className="h-3.5 w-3.5" />
          Export Video
        </button>
      </header>

      {/* Main Workspace: 9:16 3D Stage + Collapsible Inspector */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <main className="relative flex min-w-0 flex-1 flex-col items-center justify-center bg-[#0B0D11] p-4 sm:p-5">
          {/* Quiet stage info top-left */}
          <div className="pointer-events-none absolute top-3.5 left-4 z-10 hidden items-center gap-2 text-xs text-[#7F8899] sm:flex">
            <span className="font-medium text-[#CBD5E1]">{project.title}</span>
            <span aria-hidden="true">·</span>
            <span>9:16 Vertical</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{Math.round(totalDuration)}s</span>
          </div>

          {/* Toggle inspector button top-right */}
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileDrawerOpen((prev) => !prev);
              } else {
                setPanelOpen((prev) => !prev);
              }
            }}
            title={panelOpen ? 'Hide inspector (H)' : 'Show inspector (H)'}
            className="absolute top-3 right-3 z-10 flex items-center gap-1.5 rounded-lg border border-[#262B36] bg-[#161920] px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] transition-colors hover:border-[#3A4252] hover:text-white"
          >
            {panelOpen ? (
              <>
                <PanelRightClose className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Hide panel</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Show panel</span>
              </>
            )}
          </button>

          {/* 9:16 Live 3D Stage */}
          <div className="flex h-full min-h-0 w-full items-center justify-center py-1">
            <StageViewport
              ref={stageRef}
              project={project}
              currentTime={currentTime}
              isPlaying={isPlaying}
              playbackSpeed={playbackSpeed}
              onTimeAdvance={setCurrentTime}
              onActiveClipChange={handleActiveClipChange}
            />
          </div>
        </main>

        {/* Right Inspector Drawer (desktop) */}
        {panelOpen && (
          <div className="hidden h-full w-[312px] shrink-0 lg:block">
            <InspectorPanel
              tab={activeTab}
              project={project}
              selectedClip={selectedClip}
              savedStories={savedStories}
              voiceReadyIds={voiceReadyIds}
              voiceBusyClipId={voiceBusyClipId}
              voiceBatchProgress={voiceBatchProgress}
              voiceError={voiceError}
              onGenerateClipVoice={handleGenerateClipVoice}
              onGenerateAllVoices={handleGenerateAllVoices}
              onPreviewClipVoice={handlePreviewClipVoice}
              onUpdateClip={handleUpdateClip}
              onDuplicateClip={handleDuplicateClip}
              onDeleteClip={handleDeleteClip}
              onUpdateProject={handleUpdateProject}
              onUpdateCharacter={handleUpdateCharacter}
              onApplyTemplate={handleApplyTemplate}
              onBuildStory={handleBuildStory}
              onSaveStory={handleSaveStory}
              onDeleteStory={handleDeleteStory}
              onLoadSavedStory={handleLoadSavedStory}
              onOpenCurrentAsScript={handleOpenCurrentAsScript}
              onSwitchTab={setActiveTab}
            />
          </div>
        )}

        {/* Mobile / tablet slide-over inspector drawer */}
        {mobileDrawerOpen && (
          <div className="absolute inset-y-0 right-0 z-30 flex w-[min(320px,90vw)] flex-col bg-[#13161C] shadow-2xl lg:hidden">
            <div className="flex items-center justify-between border-b border-[#262B36] px-4 py-2.5">
              <span className="text-xs font-semibold text-white capitalize">{activeTab}</span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-md px-2 py-1 text-xs text-[#9099AB] hover:bg-[#222733] hover:text-white"
              >
                Done
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <InspectorPanel
                tab={activeTab}
                project={project}
                selectedClip={selectedClip}
                savedStories={savedStories}
                voiceReadyIds={voiceReadyIds}
                voiceBusyClipId={voiceBusyClipId}
                voiceBatchProgress={voiceBatchProgress}
                voiceError={voiceError}
                onGenerateClipVoice={handleGenerateClipVoice}
                onGenerateAllVoices={handleGenerateAllVoices}
                onPreviewClipVoice={handlePreviewClipVoice}
                onUpdateClip={handleUpdateClip}
                onDuplicateClip={handleDuplicateClip}
                onDeleteClip={handleDeleteClip}
                onUpdateProject={handleUpdateProject}
                onUpdateCharacter={handleUpdateCharacter}
                onApplyTemplate={handleApplyTemplate}
                onBuildStory={handleBuildStory}
                onSaveStory={handleSaveStory}
                onDeleteStory={handleDeleteStory}
                onLoadSavedStory={handleLoadSavedStory}
                onOpenCurrentAsScript={handleOpenCurrentAsScript}
                onSwitchTab={setActiveTab}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Timeline & Duration Dock */}
      <TimelineDock
        clips={project.clips}
        selectedClipId={selectedClip?.id ?? ''}
        currentTime={currentTime}
        isPlaying={isPlaying}
        playbackSpeed={playbackSpeed}
        sfxEnabled={project.sfxEnabled}
        onTogglePlay={() => setIsPlaying((prev) => !prev)}
        onRestart={() => setCurrentTime(0)}
        onSeek={setCurrentTime}
        onSelectClip={handleSelectClip}
        onAddClip={handleAddClip}
        onFitDuration={handleFitDuration}
        onSpeedChange={setPlaybackSpeed}
        onToggleSound={() => handleUpdateProject({ sfxEnabled: !project.sfxEnabled })}
        onSnapshot={handleSnapshot}
      />

      {/* Export Modal */}
      <ExportModal
        open={exportOpen}
        totalDuration={totalDuration}
        projectTitle={project.title}
        onClose={() => setExportOpen(false)}
        onStartExport={handleStartExport}
        onCancelExport={handleCancelExport}
      />
    </div>
  );
}
