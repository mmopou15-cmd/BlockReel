import { useMemo, useState } from 'react';
import { Bookmark, BookOpen, Film, Play, Trash2 } from 'lucide-react';
import { DURATION_PRESETS } from '../presets';
import { DurationPreset, SavedStory } from '../types';
import { inferStoryCast, splitStoryLines, STORY_STARTERS } from '../utils/storyParser';

interface StoryPanelProps {
  currentTitle: string;
  currentDuration: DurationPreset;
  savedStories: SavedStory[];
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
}

export function StoryPanel({
  currentTitle,
  currentDuration,
  savedStories,
  onBuildStory,
  onSaveStory,
  onDeleteStory,
  onLoadSavedStory,
  onOpenCurrentAsScript,
}: StoryPanelProps) {
  const [title, setTitle] = useState(currentTitle || 'My R6 Story');
  const [script, setScript] = useState(() => onOpenCurrentAsScript());
  const [duration, setDuration] = useState<DurationPreset>(currentDuration || 30);
  const [pace, setPace] = useState<'snappy' | 'auto'>('auto');
  const [autoStyleCast, setAutoStyleCast] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const lines = useMemo(() => splitStoryLines(script), [script]);
  const matchedCast = useMemo(() => inferStoryCast(title, script), [title, script]);
  const estimatedSeconds = pace === 'snappy' ? lines.length * 2 : duration;

  const flashFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleBuild = () => {
    if (lines.length === 0) {
      flashFeedback('Write at least one story line first.');
      return;
    }
    const cleanTitle = title.trim() || 'Untitled Story';
    onBuildStory(cleanTitle, script, duration, pace, autoStyleCast);
    flashFeedback(
      autoStyleCast
        ? `Built ${lines.length} scenes · styled as ${matchedCast.themeLabel}.`
        : `Built ${lines.length} scenes with your current cast.`
    );
  };

  const handleSave = () => {
    if (lines.length === 0) {
      flashFeedback('Write a story before saving.');
      return;
    }
    const cleanTitle = title.trim() || 'Untitled Story';
    onSaveStory(cleanTitle, script, duration);
    flashFeedback(`Saved "${cleanTitle}".`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header & story writer */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <BookOpen className="h-3.5 w-3.5 text-[#EF4444]" />
            Write your story
          </h2>
          <button
            type="button"
            onClick={() => {
              setTitle(currentTitle);
              setScript(onOpenCurrentAsScript());
              flashFeedback('Loaded current timeline captions.');
            }}
            className="text-[11px] font-medium text-[#9099AB] transition-colors hover:text-white"
          >
            Pull from clips
          </button>
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Story title..."
          className="w-full rounded-lg border border-[#262B36] bg-[#0E1014] px-3 py-2 text-xs font-medium text-white outline-none focus:border-[#EF4444]"
        />

        <textarea
          rows={8}
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder={
            'Write one scene per line...\n\nNormal morning on our street.\nDad walked out flexing!\nThen it started SNOWING!'
          }
          className="studio-scroll w-full resize-y rounded-lg border border-[#262B36] bg-[#0E1014] px-3 py-2.5 text-xs leading-relaxed text-white outline-none focus:border-[#EF4444]"
        />

        <div className="flex items-center justify-between text-[11px] text-[#9099AB]">
          <span className="font-mono-num">
            {lines.length} {lines.length === 1 ? 'scene' : 'scenes'} · ~{estimatedSeconds}s
          </span>
          <button
            type="button"
            onClick={() => setScript('')}
            disabled={!script}
            className="text-[#9099AB] transition-colors hover:text-white disabled:opacity-35"
          >
            Clear
          </button>
        </div>
      </section>

      {/* Starter ideas */}
      <section className="flex flex-col gap-2">
        <span className="text-[11px] font-medium text-[#9099AB]">Quick story starters</span>
        <div className="flex flex-wrap gap-1.5">
          {STORY_STARTERS.map((starter) => (
            <button
              key={starter.label}
              type="button"
              onClick={() => {
                setTitle(starter.title);
                setScript(starter.script);
                flashFeedback(`Loaded "${starter.label}" draft.`);
              }}
              className="rounded-md border border-[#262B36] bg-[#191D26] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] transition-colors hover:border-[#3A4252] hover:text-white"
            >
              {starter.label}
            </button>
          ))}
        </div>
      </section>

      {/* Pace & length */}
      <section className="flex flex-col gap-2.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setPace('auto')}
            className={`rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
              pace === 'auto'
                ? 'border-[#EF4444] bg-[#EF4444]/15 text-white'
                : 'border-[#262B36] bg-[#191D26] text-[#9099AB] hover:text-white'
            }`}
          >
            Fit target length
          </button>
          <button
            type="button"
            onClick={() => setPace('snappy')}
            className={`rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
              pace === 'snappy'
                ? 'border-[#EF4444] bg-[#EF4444]/15 text-white'
                : 'border-[#262B36] bg-[#191D26] text-[#9099AB] hover:text-white'
            }`}
          >
            Quick 2s cuts
          </button>
        </div>

        {pace === 'auto' && (
          <div className="grid grid-cols-3 gap-1.5">
            {DURATION_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setDuration(preset.value)}
                className={`font-mono-num rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                  duration === preset.value
                    ? 'border-[#EF4444] bg-[#EF4444]/15 text-white'
                    : 'border-[#262B36] bg-[#0E1014] text-[#9099AB] hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Story-adaptive cast style toggle & live preview */}
      <section className="rounded-lg border border-[#262B36] bg-[#191D26] p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-white">Auto-style cast & world</span>
          <button
            type="button"
            onClick={() => setAutoStyleCast((prev) => !prev)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              autoStyleCast
                ? 'bg-[#EF4444] text-white'
                : 'bg-[#262B36] text-[#9099AB] hover:text-white'
            }`}
          >
            {autoStyleCast ? 'On' : 'Keep mine'}
          </button>
        </div>
        <div className="mt-2 flex items-center gap-2 text-[11px] text-[#9099AB]">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-sm border border-white/15"
            style={{ backgroundColor: matchedCast.hero.torsoColor }}
          />
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-sm border border-white/15"
            style={{ backgroundColor: matchedCast.rival.torsoColor }}
          />
          <span className="truncate text-[#CBD5E1]">
            {matchedCast.themeLabel} · {matchedCast.hero.name} & {matchedCast.rival.name}
          </span>
        </div>
      </section>

      {/* Primary actions */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleBuild}
            disabled={lines.length === 0}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#EF4444] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#DC2626] disabled:opacity-45"
          >
            <Film className="h-3.5 w-3.5" />
            Build Video from Story
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={lines.length === 0}
            title="Save story to library"
            className="flex items-center justify-center rounded-lg border border-[#262B36] bg-[#191D26] px-2.5 py-2 text-[#CBD5E1] transition-colors hover:border-[#3A4252] hover:text-white disabled:opacity-45"
          >
            <Bookmark className="h-3.5 w-3.5" />
          </button>
        </div>

        {feedback && <p className="text-[11px] font-medium text-[#7DD3FC]">{feedback}</p>}

        <p className="text-[11px] leading-snug text-[#7F8899]">
          Each line becomes a 3D scene with matched outfits, body builds, props, lighting, camera
          cuts, and effects. Keywords like dojo, pool, obby, royal, snow, dad, or boss adapt the cast.
        </p>
      </section>

      <hr className="border-[#262B36]" />

      {/* Saved stories library */}
      <section className="flex flex-col gap-2.5">
        <h3 className="text-xs font-semibold text-[#9099AB]">
          Saved stories · {savedStories.length}
        </h3>
        {savedStories.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#262B36] bg-[#0E1014]/60 px-3 py-3 text-[11px] text-[#7F8899]">
            Save any story above to keep it in your library for reuse.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {savedStories.map((st) => {
              const count = splitStoryLines(st.script).length;
              return (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#262B36] bg-[#191D26] px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setTitle(st.title);
                      setScript(st.script);
                      setDuration(st.duration);
                      onLoadSavedStory(st);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate text-xs font-semibold text-white">{st.title}</div>
                    <div className="font-mono-num text-[11px] text-[#9099AB]">
                      {count} scenes · {st.duration === 180 ? '3:00' : `${st.duration}s`}
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setTitle(st.title);
                        setScript(st.script);
                        setDuration(st.duration);
                        onBuildStory(st.title, st.script, st.duration, pace, autoStyleCast);
                        flashFeedback(`Loaded "${st.title}" onto timeline.`);
                      }}
                      title="Play story on timeline"
                      className="rounded-md p-1.5 text-[#CBD5E1] hover:bg-[#262B36] hover:text-white"
                    >
                      <Play className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStory(st.id)}
                      title="Delete saved story"
                      className="rounded-md p-1.5 text-[#9099AB] hover:bg-[#EF4444]/15 hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
