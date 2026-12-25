import { MusicMood, SkillId } from '../types';
import { splitAudioBufferByLines } from '../utils/splitAudio';

/**
 * Web Audio API synthesizer + voiceover buffer player.
 * Routes SFX, background music, and decoded Gemini TTS WAV voiceovers
 * through one master bus with a MediaStream destination so exported WebM
 * videos capture synchronized speech, SFX, and music.
 */
export class SfxEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private beatTimer: number | null = null;
  private beatStep = 0;
  private currentMood: MusicMood = 'none';
  private enabled = true;

  private voiceBuffers = new Map<string, AudioBuffer>();
  private activeVoiceSource: AudioBufferSourceNode | null = null;

  public ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.9 : 0;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.42;
      this.musicGain.connect(this.masterGain);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = 1.0;
      this.voiceGain.connect(this.masterGain);

      this.streamDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.streamDest);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getAudioStream(): MediaStream | null {
    this.ensureContext();
    return this.streamDest ? this.streamDest.stream : null;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? 0.9 : 0, this.ctx.currentTime, 0.04);
    }
    if (!enabled) {
      this.stopVoiceover();
    }
  }

  public async storeVoiceoverFromBase64(clipId: string, base64: string): Promise<number> {
    const ctx = this.ensureContext();
    if (!ctx) throw new Error('Audio context unavailable.');

    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
    this.voiceBuffers.set(clipId, audioBuffer);
    return audioBuffer.duration;
  }

  public async storeBatchVoiceoverFromBase64(
    clipIds: string[],
    lines: string[],
    base64: string
  ): Promise<number> {
    const ctx = this.ensureContext();
    if (!ctx) throw new Error('Audio context unavailable.');

    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const fullBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
    const segments = splitAudioBufferByLines(ctx, fullBuffer, lines);
    segments.forEach((seg, idx) => {
      if (clipIds[idx]) {
        this.voiceBuffers.set(clipIds[idx], seg);
      }
    });
    return segments.length;
  }

  public hasVoiceover(clipId: string): boolean {
    return this.voiceBuffers.has(clipId);
  }

  public getVoiceoverCount(clipIds: string[]): number {
    let count = 0;
    for (const id of clipIds) {
      if (this.voiceBuffers.has(id)) count += 1;
    }
    return count;
  }

  public clearVoiceover(clipId?: string): void {
    if (clipId) {
      this.voiceBuffers.delete(clipId);
    } else {
      this.voiceBuffers.clear();
    }
  }

  public playVoiceover(clipId: string): boolean {
    if (!this.enabled) return false;
    const buffer = this.voiceBuffers.get(clipId);
    if (!buffer) return false;
    const ctx = this.ensureContext();
    if (!ctx || !this.voiceGain || !this.musicGain) return false;

    this.stopVoiceover();

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.voiceGain);

    // Smoothly duck background music while voiceover speaks
    const now = ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(0.14, now, 0.06);

    src.onended = () => {
      if (this.activeVoiceSource === src) {
        this.activeVoiceSource = null;
        if (this.musicGain && this.ctx) {
          this.musicGain.gain.setTargetAtTime(0.42, this.ctx.currentTime, 0.14);
        }
      }
    };

    this.activeVoiceSource = src;
    src.start(now);
    return true;
  }

  public stopVoiceover(): void {
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.onended = null;
        this.activeVoiceSource.stop();
      } catch {
        // already stopped
      }
      this.activeVoiceSource = null;
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(0.42, this.ctx.currentTime, 0.08);
    }
  }

  public playSkillCue(skill: SkillId): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;
    const now = ctx.currentTime;

    if (skill === 'sword_combo' || skill === 'spin_kick') {
      this.playTone(ctx, this.musicGain, 'sawtooth', 540, 140, 0.16, 0.16, now);
      this.playTone(ctx, this.musicGain, 'triangle', 1200, 620, 0.12, 0.08, now + 0.05);
    } else if (skill === 'jump_slam' || skill === 'backflip') {
      this.playTone(ctx, this.musicGain, 'sine', 190, 42, 0.28, 0.28, now);
      this.playTone(ctx, this.musicGain, 'triangle', 420, 120, 0.14, 0.12, now);
    } else if (skill === 'facepalm_slap') {
      this.playTone(ctx, this.musicGain, 'triangle', 880, 140, 0.12, 0.28, now);
    } else if (skill === 'power_charge') {
      this.playTone(ctx, this.musicGain, 'sine', 180, 680, 0.45, 0.16, now);
      this.playTone(ctx, this.musicGain, 'triangle', 270, 880, 0.4, 0.08, now + 0.05);
    } else if (skill === 'victory_dance' || skill === 'salute' || skill === 'blush_shy') {
      this.playTone(ctx, this.musicGain, 'triangle', 523.25, 523.25, 0.22, 0.11, now);
      this.playTone(ctx, this.musicGain, 'triangle', 659.25, 659.25, 0.22, 0.1, now + 0.08);
      this.playTone(ctx, this.musicGain, 'triangle', 783.99, 783.99, 0.35, 0.11, now + 0.16);
    } else if (skill === 'shocked' || skill === 'point_react') {
      this.playTone(ctx, this.musicGain, 'square', 680, 320, 0.15, 0.07, now);
    } else if (skill === 'wave' || skill === 'sprint' || skill === 'stretch_pose') {
      this.playTone(ctx, this.musicGain, 'sine', 340, 520, 0.12, 0.08, now);
    }
  }

  public startMusic(mood: MusicMood): void {
    this.stopMusic();
    this.currentMood = mood;
    if (mood === 'none' || !this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const tempoMs = mood === 'epic' ? 210 : mood === 'upbeat' ? 190 : 280;
    const scale =
      mood === 'epic'
        ? [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 98]
        : mood === 'upbeat'
        ? [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0]
        : [196.0, 246.94, 293.66, 220.0, 196.0, 246.94, 329.63, 261.63];

    this.beatStep = 0;
    this.beatTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || !this.musicGain || this.currentMood !== mood) return;
      const now = this.ctx.currentTime;
      const step = this.beatStep % 8;

      if (step % 2 === 0) {
        this.playTone(this.ctx, this.musicGain, 'sine', mood === 'epic' ? 115 : 135, 38, 0.14, 0.18, now);
      }
      const freq = scale[step];
      this.playTone(
        this.ctx,
        this.musicGain,
        mood === 'epic' ? 'sawtooth' : 'triangle',
        freq,
        freq * 0.99,
        tempoMs / 1200,
        mood === 'chill' ? 0.045 : 0.06,
        now
      );
      this.beatStep += 1;
    }, tempoMs);
  }

  public stopMusic(): void {
    if (this.beatTimer !== null) {
      window.clearInterval(this.beatTimer);
      this.beatTimer = null;
    }
  }

  private playTone(
    ctx: AudioContext,
    target: AudioNode,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number,
    startTime: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(target);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  public dispose(): void {
    this.stopMusic();
    this.stopVoiceover();
    this.voiceBuffers.clear();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const sfxEngine = new SfxEngine();
