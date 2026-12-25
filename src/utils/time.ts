import { TimelineClip } from '../types';

export function formatTimecode(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const tenths = Math.floor((s - Math.floor(s)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function getTotalDuration(clips: TimelineClip[]): number {
  return clips.reduce((sum, c) => sum + Math.max(0.5, c.duration), 0);
}

export interface ClipLookup {
  clip: TimelineClip;
  index: number;
  startTime: number;
  endTime: number;
  localTime: number;
  progress: number;
}

export function findClipAtTime(clips: TimelineClip[], time: number): ClipLookup | null {
  if (clips.length === 0) return null;
  const clampedTime = Math.max(0, time);
  let cursor = 0;
  for (let i = 0; i < clips.length; i += 1) {
    const clip = clips[i];
    const dur = Math.max(0.5, clip.duration);
    if (clampedTime < cursor + dur || i === clips.length - 1) {
      const localTime = Math.min(dur, Math.max(0, clampedTime - cursor));
      return {
        clip,
        index: i,
        startTime: cursor,
        endTime: cursor + dur,
        localTime,
        progress: dur > 0 ? localTime / dur : 0,
      };
    }
    cursor += dur;
  }
  return null;
}
