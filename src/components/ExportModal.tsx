import React, { useState } from 'react';
import { X, Film, FileJson, Terminal, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { CompiledTimeline, getPosterIntroDuration } from '../core/dsl';
import {
  exportTimelineVideo,
  generateKaggleShortsPython,
  triggerFileDownload,
} from '../core/exporter';
import { buildTimestampsJson } from '../core/alignment';

interface ExportModalProps {
  isOpen: boolean;
  timeline: CompiledTimeline;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  timeline,
  onClose,
}) => {
  const [resolution, setResolution] = useState<'1080p' | '720p'>('1080p');
  const [fps, setFps] = useState<30 | 60>(30);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('');
  const [doneFile, setDoneFile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const posterDur = getPosterIntroDuration(timeline.manifest);
  const totalDur = timeline.duration + posterDur;

  const handleRenderVideo = async () => {
    setIsExporting(true);
    setProgress(0);
    setDoneFile(null);
    setError(null);
    setStatusLabel('Инициализация кодировщика...');

    try {
      const dims =
        resolution === '1080p'
          ? { width: 1080, height: 1920 }
          : { width: 720, height: 1280 };

      const result = await exportTimelineVideo(timeline, {
        width: dims.width,
        height: dims.height,
        fps,
        onProgress: (p, label) => {
          setProgress(p);
          setStatusLabel(label);
        },
      });
      triggerFileDownload(result.blob, result.filename);
      setDoneFile(result.filename);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Не удалось выполнить экспорт видео.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadManifest = () => {
    const blob = new Blob([JSON.stringify(timeline.manifest, null, 2)], {
      type: 'application/json',
    });
    triggerFileDownload(blob, `${timeline.manifest.id}_manifest.json`);
  };

  const handleDownloadTimestamps = () => {
    const payload = buildTimestampsJson(timeline.manifest.steps);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    triggerFileDownload(blob, `${timeline.manifest.id}_timestamps.json`);
  };

  const handleDownloadShortsPy = () => {
    const script = generateKaggleShortsPython(timeline.manifest);
    const blob = new Blob([script], { type: 'text/x-python' });
    triggerFileDownload(blob, 'shorts.py');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-lg bg-[#111319] border border-[#242938] rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#1E222E] flex items-center justify-between">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-[#F5F7FA]">
              Экспорт и пакетный рендер
            </h2>
            <p className="text-xs text-[#8B93A7] mt-0.5">
              {timeline.manifest.title} · {totalDur.toFixed(1)} сек
              {posterDur > 0 ? ` (постер ${posterDur.toFixed(1)}с)` : ''} · 9:16
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно экспорта"
            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#8B93A7] hover:text-white hover:bg-[#1C212E] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Resolution & FPS */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-[#8B93A7] mb-1.5">
                Разрешение
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0C10] border border-[#242938] rounded-md">
                {(['1080p', '720p'] as const).map((res) => (
                  <button
                    key={res}
                    type="button"
                    onClick={() => setResolution(res)}
                    className={`py-1.5 text-xs font-medium rounded transition-colors ${
                      resolution === res
                        ? 'bg-[#222838] text-[#F5F7FA]'
                        : 'text-[#8B93A7] hover:text-white'
                    }`}
                  >
                    {res === '1080p' ? '1080×1920' : '720×1280'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#8B93A7] mb-1.5">
                Частота кадров
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0C10] border border-[#242938] rounded-md">
                {([30, 60] as const).map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setFps(rate)}
                    className={`py-1.5 text-xs font-medium rounded transition-colors font-mono tabular-nums ${
                      fps === rate
                        ? 'bg-[#222838] text-[#F5F7FA]'
                        : 'text-[#8B93A7] hover:text-white'
                    }`}
                  >
                    {rate} FPS
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Local Browser WebCodecs MP4 Export */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleRenderVideo}
              className="w-full inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] disabled:opacity-60 text-[#07131A] rounded-md transition-colors"
            >
              <Film className="w-4 h-4" />
              {isExporting ? 'Рендеринг видео...' : 'Скачать MP4 (WebCodecs + mp4-muxer)'}
            </button>

            {isExporting && (
              <div className="space-y-1.5">
                <div className="w-full h-1.5 bg-[#1B1F2B] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--studio-accent)] transition-all duration-150"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#8B93A7]">
                  <span>{statusLabel}</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(progress * 100)}%
                  </span>
                </div>
              </div>
            )}

            {doneFile && (
              <div className="flex items-center gap-2 text-xs text-[#2EE6B8]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Файл сохранён: {doneFile}</span>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 text-xs text-[#F5A8A8]">
                <AlertCircle className="w-4 h-4 text-[#FF5D6C] shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Headless Pipeline Artifacts (Stage 5 Kaggle / FFmpeg) */}
          <div className="pt-4 border-t border-[#1E222E] space-y-2.5">
            <div className="text-xs font-medium text-[#D6DBE7]">
              Файлы для серверного рендера (Playwright + FFmpeg CRF 17)
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleDownloadManifest}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-medium text-[#D6DBE7] bg-[#181C26] hover:bg-[#222837] border border-[#262C3D] rounded-md transition-colors whitespace-nowrap"
              >
                <FileJson className="w-3.5 h-3.5 text-[var(--studio-secondary)]" />
                manifest.json
              </button>
              <button
                type="button"
                onClick={handleDownloadTimestamps}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-medium text-[#D6DBE7] bg-[#181C26] hover:bg-[#222837] border border-[#262C3D] rounded-md transition-colors whitespace-nowrap"
              >
                <Clock className="w-3.5 h-3.5 text-[#FFBE42]" />
                timestamps
              </button>
              <button
                type="button"
                onClick={handleDownloadShortsPy}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-medium text-[#D6DBE7] bg-[#181C26] hover:bg-[#222837] border border-[#262C3D] rounded-md transition-colors whitespace-nowrap"
              >
                <Terminal className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                shorts.py
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
