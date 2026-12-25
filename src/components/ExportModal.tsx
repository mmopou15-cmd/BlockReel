import { useEffect, useState } from 'react';
import { Download, Film, X } from 'lucide-react';
import { formatClock } from '../utils/time';

interface ExportModalProps {
  open: boolean;
  totalDuration: number;
  projectTitle: string;
  onClose: () => void;
  onStartExport: (
    resolution: '720x1280' | '540x960',
    onProgress: (pct: number, elapsed: number, total: number) => void
  ) => Promise<Blob>;
  onCancelExport: () => void;
}

export function ExportModal({
  open,
  totalDuration,
  projectTitle,
  onClose,
  onStartExport,
  onCancelExport,
}: ExportModalProps) {
  const [resolution, setResolution] = useState<'720x1280' | '540x960'>('720x1280');
  const [status, setStatus] = useState<'idle' | 'recording' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  if (!open) return null;

  const handleClose = () => {
    if (status === 'recording') {
      onCancelExport();
    }
    setStatus('idle');
    setProgress(0);
    setElapsed(0);
    setErrorMsg('');
    onClose();
  };

  const handleExport = async () => {
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      setBlobUrl(null);
    }
    setStatus('recording');
    setProgress(0);
    setElapsed(0);
    setErrorMsg('');
    try {
      const blob = await onStartExport(resolution, (pct, el) => {
        setProgress(pct);
        setElapsed(el);
      });
      const url = URL.createObjectURL(blob);
      setBlobUrl(url);
      setStatus('done');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Could not record video in this browser.');
    }
  };

  const safeFileName = projectTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'blockreel-r6';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#262B36] bg-[#161920] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Export 9:16 video</h2>
            <p className="mt-1 text-xs text-[#9099AB]">
              Vertical WebM with burned-in captions and synthesized audio ·{' '}
              <span className="font-mono-num">{formatClock(totalDuration)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md p-1.5 text-[#9099AB] hover:bg-[#242934] hover:text-white"
            aria-label="Close export modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {status === 'idle' && (
          <div className="mt-5 flex flex-col gap-4">
            <div>
              <label className="text-xs font-medium text-[#9099AB]">Resolution</label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(
                  [
                    ['720x1280', 'HD 720 × 1280', 'Best clarity'],
                    ['540x960', 'Fast 540 × 960', 'Lighter file'],
                  ] as const
                ).map(([id, title, sub]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setResolution(id)}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      resolution === id
                        ? 'border-[#EF4444] bg-[#EF4444]/12 text-white'
                        : 'border-[#262B36] bg-[#191D26] text-[#CBD5E1] hover:border-[#3A4252]'
                    }`}
                  >
                    <div className="font-mono-num text-xs font-semibold">{title}</div>
                    <div className="mt-0.5 text-[11px] text-[#9099AB]">{sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#9099AB]">
              Recording plays through the timeline in real time ({formatClock(totalDuration)}) so
              camera cuts, particles, captions, and audio stay synchronized. Keep this tab active
              until finished.
            </p>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-[#262B36] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-[#222733]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="flex items-center gap-1.5 rounded-lg bg-[#EF4444] px-4 py-2 text-xs font-semibold text-white hover:bg-[#DC2626]"
              >
                <Film className="h-3.5 w-3.5" />
                Start Recording
              </button>
            </div>
          </div>
        )}

        {status === 'recording' && (
          <div className="mt-5 flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white">Recording vertical reel…</span>
              <span className="font-mono-num text-[#CBD5E1]">
                {progress}% · {formatClock(elapsed)} / {formatClock(totalDuration)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#262B36]">
              <div
                className="h-full bg-[#EF4444] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-[#262B36] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-[#222733]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {status === 'done' && blobUrl && (
          <div className="mt-5 flex flex-col gap-4">
            <video
              src={blobUrl}
              controls
              playsInline
              className="mx-auto max-h-64 rounded-lg border border-[#262B36] bg-black"
              style={{ aspectRatio: '9 / 16' }}
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStatus('idle')}
                className="rounded-lg border border-[#262B36] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-[#222733]"
              >
                Record Again
              </button>
              <a
                href={blobUrl}
                download={`${safeFileName}-${resolution}.webm`}
                className="flex items-center gap-1.5 rounded-lg bg-[#EF4444] px-4 py-2 text-xs font-semibold text-white hover:bg-[#DC2626]"
              >
                <Download className="h-3.5 w-3.5" />
                Download WebM
              </a>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="mt-5 flex flex-col gap-3">
            <p className="text-xs text-[#F87171]">{errorMsg}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-[#262B36] px-4 py-2 text-xs font-medium text-[#CBD5E1]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="rounded-lg bg-[#EF4444] px-4 py-2 text-xs font-semibold text-white"
              >
                Retry
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
