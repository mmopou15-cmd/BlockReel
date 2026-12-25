import { Camera, Pause, Play, Plus, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { DURATION_PRESETS, SKILL_MAP } from '../presets';
import { DurationPreset, TimelineClip } from '../types';
import { formatTimecode, getTotalDuration } from '../utils/time';

interface TimelineDockProps {
  clips: TimelineClip[];
  selectedClipId: string;
  currentTime: number;
  isPlaying: boolean;
  playbackSpeed: number;
  sfxEnabled: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (time: number) => void;
  onSelectClip: (clipId: string, jumpToStart: boolean) => void;
  onAddClip: () => void;
  onFitDuration: (seconds: DurationPreset) => void;
  onSpeedChange: (speed: number) => void;
  onToggleSound: () => void;
  onSnapshot: () => void;
}

export function TimelineDock({
  clips,
  selectedClipId,
  currentTime,
  isPlaying,
  playbackSpeed,
  sfxEnabled,
  onTogglePlay,
  onRestart,
  onSeek,
  onSelectClip,
  onAddClip,
  onFitDuration,
  onSpeedChange,
  onToggleSound,
  onSnapshot,
}: TimelineDockProps) {
  const total = Math.max(1, getTotalDuration(clips));
  const playheadPct = Math.min(100, Math.max(0, (currentTime / total) * 100));

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek(pct * total);
  };

  return (
    <div className="flex shrink-0 flex-col border-t border-[#262B36] bg-[#13161C]">
      {/* Transport & Duration Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#20242E] px-4 py-2">
        {/* Left: Playback */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRestart}
            title="Jump to start"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#262B36] bg-[#191D26] text-[#CBD5E1] transition-colors hover:border-[#3A4252] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            title={isPlaying ? 'Pause' : 'Play'}
            className="flex h-8 items-center gap-1.5 rounded-lg bg-[#EF4444] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#DC2626] whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <span className="font-mono-num ml-1 text-xs text-[#CBD5E1] whitespace-nowrap shrink-0">
            {formatTimecode(currentTime)}{' '}
            <span className="text-[#6B7280]">/ {formatTimecode(total)}</span>
          </span>
        </div>

        {/* Center: Target Duration Auto-Fit Presets (30s, 45s, 60s, 1:30, 2:00, 3:00) */}
        <div className="flex items-center gap-1 rounded-lg bg-[#0E1014] p-1">
          {DURATION_PRESETS.map((preset) => {
            const active = Math.abs(Math.round(total) - preset.value) <= 1;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => onFitDuration(preset.value)}
                title={`Scale timeline to ${preset.label} (${preset.tag})`}
                className={`rounded-md px-2.5 py-1 font-mono-num text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#262B36] text-white'
                    : 'text-[#9099AB] hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Right: Speed, Audio, Snapshot */}
        <div className="flex items-center gap-1.5">
          <select
            value={playbackSpeed}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            aria-label="Playback speed"
            className="h-8 rounded-lg border border-[#262B36] bg-[#191D26] px-2 font-mono-num text-[11px] text-[#CBD5E1] outline-none hover:border-[#3A4252]"
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1.0x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2.0x</option>
          </select>
          <button
            type="button"
            onClick={onToggleSound}
            title={sfxEnabled ? 'Mute audio' : 'Unmute audio'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#262B36] bg-[#191D26] text-[#CBD5E1] transition-colors hover:border-[#3A4252] hover:text-white"
          >
            {sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onSnapshot}
            title="Save 9:16 PNG frame"
            className="flex h-8 items-center gap-1.5 rounded-lg border border-[#262B36] bg-[#191D26] px-2.5 text-[11px] font-medium text-[#CBD5E1] transition-colors hover:border-[#3A4252] hover:text-white whitespace-nowrap shrink-0"
          >
            <Camera className="h-3.5 w-3.5" />
            Frame
          </button>
        </div>
      </div>

      {/* Multi-Clip Story Track */}
      <div className="flex items-center gap-2.5 px-4 py-3">
        <div
          className="relative flex h-16 flex-1 cursor-pointer items-stretch gap-1 overflow-hidden rounded-lg bg-[#0E1014] p-1.5"
          onClick={handleTrackClick}
        >
          {clips.map((clip, idx) => {
            const widthPct = Math.max(4, (clip.duration / total) * 100);
            const isSelected = clip.id === selectedClipId;
            const skillLabel = SKILL_MAP[clip.heroSkill]?.label ?? clip.heroSkill;
            return (
              <button
                key={clip.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectClip(clip.id, true);
                }}
                style={{ width: `${widthPct}%` }}
                className={`group relative flex min-w-[44px] flex-col justify-between overflow-hidden rounded-md border px-2 py-1.5 text-left transition-colors ${
                  isSelected
                    ? 'border-[#EF4444] bg-[#232836]'
                    : 'border-[#262B36] bg-[#191D26] hover:border-[#3E4658]'
                }`}
              >
                <div
                  className="absolute inset-x-0 top-0 h-0.5"
                  style={{ backgroundColor: clip.accentColor }}
                />
                <span className="truncate text-[11px] font-semibold text-white">
                  {idx + 1}. {clip.title}
                </span>
                <span className="flex items-center justify-between gap-1 text-[10px] text-[#9099AB]">
                  <span className="truncate">{skillLabel}</span>
                  <span className="font-mono-num shrink-0">{clip.duration.toFixed(0)}s</span>
                </span>
              </button>
            );
          })}

          {/* Scrubber Playhead */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 bg-[#EF4444]"
            style={{ left: `${playheadPct}%` }}
          >
            <div className="absolute -top-0.5 -left-1.5 h-2.5 w-3.5 rounded-b-sm bg-[#EF4444]" />
          </div>
        </div>

        <button
          type="button"
          onClick={onAddClip}
          className="flex h-16 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#363D4D] bg-[#161922] px-3.5 text-[11px] font-medium text-[#CBD5E1] transition-colors hover:border-[#EF4444] hover:text-white"
        >
          <Plus className="h-4 w-4" />
          <span className="whitespace-nowrap">Add clip</span>
        </button>
      </div>
    </div>
  );
}
