import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  Wand2,
  Sparkles,
  Plus,
  Download,
  AudioLines,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { ScenarioManifest, ScenarioStep, SubjectId, SubjectTheme } from '../core/dsl';
import { ScriptLibraryItem } from '../catalog';

const POSTER_DURATION_OPTIONS: Array<{ label: string; value: number }> = [
  { label: 'Выкл', value: 0 },
  { label: '1с', value: 1 },
  { label: '1.5с', value: 1.5 },
  { label: '2с', value: 2 },
];

interface TimelinePanelProps {
  manifest: ScenarioManifest;
  theme: SubjectTheme;
  library: ScriptLibraryItem[];
  currentTime: number;
  duration: number;
  posterUrl?: string;
  posterDurationSec: number;
  posterFileName: string | null;
  selectedStepId: string;
  waveformPeaks: number[];
  hasRealAudio: boolean;
  audioFileName: string | null;
  isAligningAi: boolean;
  alignMessage: string | null;
  onSelectPreset: (id: string) => void;
  onSelectStep: (stepId: string, seek?: boolean) => void;
  onSeek: (timeSec: number) => void;
  onMoveBoundary: (boundaryIndex: number, newTimeSec: number) => void;
  onUploadAudio: (file: File) => void;
  onUploadPoster: (file: File) => void;
  onChangePosterDuration: (sec: number) => void;
  onRemovePoster: () => void;
  onRunVadAlign: () => void;
  onRunAiAlign: () => void;
  onExportTimestamps: () => void;
  onAddStep: () => void;
}

export function formatTimeShort(sec: number): string {
  const clamped = Math.max(0, sec);
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

export const TimelinePanel: React.FC<TimelinePanelProps> = ({
  manifest,
  theme,
  library,
  currentTime,
  duration,
  posterUrl,
  posterDurationSec,
  posterFileName,
  selectedStepId,
  waveformPeaks,
  hasRealAudio,
  audioFileName,
  isAligningAi,
  alignMessage,
  onSelectPreset,
  onSelectStep,
  onSeek,
  onMoveBoundary,
  onUploadAudio,
  onUploadPoster,
  onChangePosterDuration,
  onRemovePoster,
  onRunVadAlign,
  onRunAiAlign,
  onExportTimestamps,
  onAddStep,
}) => {
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const posterInputRef = useRef<HTMLInputElement | null>(null);
  const [draggingBoundary, setDraggingBoundary] = useState<number | null>(null);
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>(() =>
    theme.id === 'neon-lime' ? 'algebra' : 'chemistry'
  );

  // Sync subject filter when user opens a preset from Library
  useEffect(() => {
    const activeSubject: SubjectId | null =
      theme.id === 'neon-mint' ? 'chemistry' : theme.id === 'neon-lime' ? 'algebra' : null;
    if (subjectFilter !== 'all' && activeSubject && activeSubject !== subjectFilter) {
      setSubjectFilter(activeSubject);
    }
  }, [theme.id, subjectFilter]);

  const filteredLibrary = useMemo(() => {
    if (subjectFilter === 'all') return library;
    return library.filter((item) => item.subject === subjectFilter);
  }, [library, subjectFilter]);

  const handleChangeFilter = (next: 'all' | SubjectId) => {
    setSubjectFilter(next);
    if (next !== 'all') {
      const currentMatches = library.some(
        (item) => item.manifest.id === manifest.id && item.subject === next
      );
      if (!currentMatches) {
        const firstForSubject = library.find((item) => item.subject === next);
        if (firstForSubject) {
          onSelectPreset(firstForSubject.manifest.id);
        }
      }
    }
  };

  // Render interactive audio waveform + poster intro band + step boundaries + playhead
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width));
    const h = Math.max(76, Math.round(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0D0F15';
    ctx.fillRect(0, 0, w, h);

    const posterEndX = duration > 0 ? (posterDurationSec / duration) * w : 0;
    const audioDuration = Math.max(0.01, duration - posterDurationSec);

    // Poster intro highlight band at start of video
    if (posterDurationSec > 0 && duration > 0) {
      const visualW = Math.max(4, posterEndX);
      ctx.fillStyle =
        theme.id === 'neon-mint'
          ? 'rgba(46, 230, 184, 0.22)'
          : 'rgba(212, 243, 42, 0.22)';
      ctx.fillRect(0, 0, visualW, h);
      ctx.fillStyle = theme.uiAccent;
      ctx.fillRect(0, 0, Math.min(2, visualW), h);
    }

    // Active step highlight region (shifted by posterDurationSec)
    const selectedStep = manifest.steps.find((s) => s.id === selectedStepId);
    if (selectedStep && duration > 0) {
      const sx = ((posterDurationSec + selectedStep.startTime) / duration) * w;
      const ex = ((posterDurationSec + selectedStep.endTime) / duration) * w;
      ctx.fillStyle =
        theme.id === 'neon-mint'
          ? 'rgba(46, 230, 184, 0.10)'
          : 'rgba(212, 243, 42, 0.08)';
      ctx.fillRect(sx, 0, Math.max(2, ex - sx), h);
    }

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const count = waveformPeaks.length;
    if (count > 0) {
      const audioW = Math.max(1, w - posterEndX);
      const stepX = audioW / count;
      const barW = Math.max(1.5, stepX * 0.62);

      for (let i = 0; i < count; i++) {
        const amp = waveformPeaks[i];
        const barH = Math.max(3, amp * (h * 0.78));
        const x = posterEndX + i * stepX;
        const y = (h - barH) / 2;
        const barTime = posterDurationSec + (i / count) * audioDuration;
        const isPlayed = barTime <= currentTime;
        ctx.fillStyle = isPlayed
          ? hasRealAudio
            ? theme.uiAccent
            : theme.uiSecondary
          : 'rgba(148, 163, 184, 0.34)';
        ctx.fillRect(x, y, barW, barH);
      }
    }

    if (duration > 0) {
      for (let i = 0; i < manifest.steps.length - 1; i++) {
        const bx = ((posterDurationSec + manifest.steps[i].endTime) / duration) * w;
        const isDragging = draggingBoundary === i;
        ctx.strokeStyle = isDragging ? theme.uiAccent : `${theme.uiSecondary}88`;
        ctx.lineWidth = isDragging ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx, h);
        ctx.stroke();

        ctx.fillStyle = isDragging ? theme.uiAccent : theme.uiSecondary;
        ctx.fillRect(bx - 3, 0, 6, 6);
      }

      const px = Math.max(1, Math.min(w - 1, (currentTime / duration) * w));
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }

    ctx.restore();
  }, [
    waveformPeaks,
    currentTime,
    duration,
    posterDurationSec,
    manifest.steps,
    selectedStepId,
    draggingBoundary,
    hasRealAudio,
    theme,
  ]);

  const timeFromPointer = (clientX: number) => {
    const el = waveContainerRef.current;
    if (!el || duration <= 0) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * duration;
  };

  const handleWavePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = timeFromPointer(e.clientX);
    const snapTol = Math.max(0.35, duration * 0.018);
    let foundIdx = -1;
    let bestDiff = snapTol;

    for (let i = 0; i < manifest.steps.length - 1; i++) {
      const boundaryVideoTime = posterDurationSec + manifest.steps[i].endTime;
      const diff = Math.abs(boundaryVideoTime - t);
      if (diff < bestDiff) {
        bestDiff = diff;
        foundIdx = i;
      }
    }

    if (foundIdx !== -1) {
      setDraggingBoundary(foundIdx);
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    } else {
      onSeek(t);
    }
  };

  const handleWavePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingBoundary === null) return;
    const t = timeFromPointer(e.clientX);
    onMoveBoundary(draggingBoundary, t - posterDurationSec);
  };

  const handleWavePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingBoundary !== null) {
      setDraggingBoundary(null);
      if ((e.currentTarget as HTMLDivElement).hasPointerCapture(e.pointerId)) {
        (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
      }
    }
  };

  const lessonTime = currentTime - posterDurationSec;
  const isPosterPlayingNow = posterDurationSec > 0 && currentTime < posterDurationSec;

  return (
    <aside
      aria-label="Таймлайн и аудиодорожка"
      className="flex flex-col h-full min-h-0 overflow-hidden bg-[#111319] border-r border-[#1E222E] min-w-0"
    >
      {/* Subject Filter + Project Selector */}
      <div className="px-4 py-3.5 border-b border-[#1E222E] space-y-2.5">
        <div
          role="group"
          aria-label="Фильтр предмета"
          className="grid grid-cols-3 gap-1 p-0.5 bg-[#0B0C10] border border-[#242938] rounded-md"
        >
          {(
            [
              { id: 'chemistry', label: 'Химия' },
              { id: 'algebra', label: 'Алгебра' },
              { id: 'all', label: 'Все' },
            ] as const
          ).map((tab) => {
            const active = subjectFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleChangeFilter(tab.id)}
                className={`py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--studio-accent)] text-[#07131A] font-semibold'
                    : 'text-[#8B93A7] hover:text-[#E6E8EE]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="project-preset-select"
            className="text-xs font-medium text-[#8B93A7]"
          >
            Проект сценария
          </label>
          <span className="text-xs font-mono tabular-nums text-[#8B93A7]">
            {manifest.steps.length} шагов · {duration.toFixed(1)}с
          </span>
        </div>

        <select
          id="project-preset-select"
          value={manifest.id}
          onChange={(e) => onSelectPreset(e.target.value)}
          className="w-full h-9 px-2.5 text-sm font-medium bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
        >
          {filteredLibrary.map((item) => (
            <option key={item.manifest.id} value={item.manifest.id}>
              {item.code}. {item.title} ({item.expression})
            </option>
          ))}
          {!filteredLibrary.some((item) => item.manifest.id === manifest.id) && (
            <option value={manifest.id}>
              {manifest.category}: {manifest.title} ({manifest.baseExpression})
            </option>
          )}
        </select>
      </div>

      {/* Audio & Waveform Block */}
      <div className="px-4 py-3 border-b border-[#1E222E] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <AudioLines className="w-3.5 h-3.5 text-[#8B93A7] shrink-0" />
            <span className="text-xs font-medium text-[#D6DBE7] truncate">
              {audioFileName ?? (hasRealAudio ? 'Аудио из референса' : 'Синтетический ритм')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#E6E8EE] bg-[#191D28] hover:bg-[#222837] border border-[#2A3040] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3 h-3" />
            Загрузить WAV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,video/mp4"
            className="hidden"
            aria-label="Загрузить голосовую дорожку"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadAudio(file);
              e.target.value = '';
            }}
          />
        </div>

        {/* Interactive Waveform Canvas */}
        <div
          ref={waveContainerRef}
          onPointerDown={handleWavePointerDown}
          onPointerMove={handleWavePointerMove}
          onPointerUp={handleWavePointerUp}
          title="Кликните для перемотки или потяните маркер границы шага"
          className="relative w-full h-[76px] rounded-md overflow-hidden border border-[#242938] cursor-ew-resize select-none"
        >
          <canvas
            ref={waveCanvasRef}
            data-testid="waveform-canvas"
            className="w-full h-full block"
          />
        </div>

        {/* Alignment Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRunVadAlign}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#D6DBE7] bg-[#181C26] hover:bg-[#222837] border border-[#252B3B] rounded-md transition-colors whitespace-nowrap"
          >
            <Wand2 className="w-3 h-3 text-[var(--studio-secondary)]" />
            Выровнять VAD
          </button>
          <button
            type="button"
            onClick={onRunAiAlign}
            disabled={isAligningAi}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#D6DBE7] bg-[#181C26] hover:bg-[#222837] disabled:opacity-50 border border-[#252B3B] rounded-md transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3 text-[var(--studio-accent)]" />
            {isAligningAi ? 'Сверка...' : 'ИИ-таймкоды'}
          </button>
          <button
            type="button"
            onClick={onExportTimestamps}
            aria-label="Скачать timestamps.json"
            title="Скачать timestamps.json"
            className="inline-flex items-center justify-center w-8 h-8 text-[#8B93A7] hover:text-[#F5F7FA] bg-[#181C26] hover:bg-[#222837] border border-[#252B3B] rounded-md transition-colors shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>

        {alignMessage && (
          <p className="text-[11px] leading-snug text-[#9AA3B8]">{alignMessage}</p>
        )}
      </div>

      {/* Poster Intro Control Block */}
      <div className="px-4 py-2.5 border-b border-[#1E222E] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {posterUrl ? (
              <img
                src={posterUrl}
                alt="Миниатюра постера"
                className="w-5 h-8 rounded-[3px] object-cover border border-[#2C3346] shrink-0"
              />
            ) : (
              <ImageIcon className="w-3.5 h-3.5 text-[#8B93A7] shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-xs font-medium text-[#D6DBE7] truncate">
                Постер-интро
              </div>
              <div className="text-[10px] text-[#7F889E] truncate">
                {posterUrl
                  ? posterFileName ?? 'Обложка урока'
                  : 'Нет обложки'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => posterInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#E6E8EE] bg-[#191D28] hover:bg-[#222837] border border-[#2A3040] rounded-md transition-colors whitespace-nowrap"
            >
              <Upload className="w-3 h-3" />
              {posterUrl ? 'Заменить' : 'Загрузить'}
            </button>
            {posterUrl && (
              <button
                type="button"
                onClick={onRemovePoster}
                aria-label="Убрать постер"
                title="Убрать постер"
                className="inline-flex items-center justify-center w-6 h-6 text-[#8B93A7] hover:text-white bg-[#191D28] hover:bg-[#222837] border border-[#2A3040] rounded-md transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <input
            ref={posterInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            aria-label="Загрузить постер для начала ролика"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadPoster(file);
              e.target.value = '';
            }}
          />
        </div>

        {posterUrl && (
          <div
            role="group"
            aria-label="Длительность показа постера"
            className="grid grid-cols-4 gap-1 p-0.5 bg-[#0B0C10] border border-[#242938] rounded-md"
          >
            {POSTER_DURATION_OPTIONS.map((opt) => {
              const active = Math.abs(posterDurationSec - opt.value) < 0.05;
              return (
                <button
                  key={opt.label}
                  type="button"
                  data-testid={`poster-dur-${opt.value}`}
                  onClick={() => onChangePosterDuration(opt.value)}
                  className={`py-1 text-[11px] font-medium font-mono tabular-nums rounded transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--studio-accent)] text-[#07131A] font-semibold'
                      : 'text-[#8B93A7] hover:text-[#E6E8EE]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Step Markers List */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#1E222E]">
        <h2 className="text-xs font-semibold text-[#D6DBE7]">Маркеры фраз</h2>
        <button
          type="button"
          onClick={onAddStep}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[var(--studio-accent)] hover:bg-white/5 rounded transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Шаг
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[#1A1D27]">
        {posterUrl && posterDurationSec > 0 && (
          <button
            type="button"
            onClick={() => onSeek(0)}
            className={`w-full text-left px-4 py-2 transition-colors flex items-center justify-between gap-2 ${
              isPosterPlayingNow ? 'bg-[#191E2A]' : 'hover:bg-[#151822]'
            }`}
          >
            <span
              className={`text-xs font-semibold truncate ${
                isPosterPlayingNow ? 'text-[var(--studio-accent)]' : 'text-[#CFD5E3]'
              }`}
            >
              00. Постер-интро
            </span>
            <span className="text-[11px] font-mono tabular-nums text-[#7F889E] shrink-0">
              0.0–{posterDurationSec.toFixed(1)}с
            </span>
          </button>
        )}

        {manifest.steps.map((step: ScenarioStep, index: number) => {
          const isSelected = !isPosterPlayingNow && step.id === selectedStepId;
          const isPlayingNow =
            lessonTime >= step.startTime && lessonTime < step.endTime;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onSelectStep(step.id, true)}
              className={`w-full text-left px-4 py-2.5 transition-colors flex flex-col gap-0.5 ${
                isSelected ? 'bg-[#191E2A]' : 'hover:bg-[#151822]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-semibold truncate ${
                    isSelected
                      ? 'text-[var(--studio-accent)]'
                      : isPlayingNow
                      ? 'text-[#F5F7FA]'
                      : 'text-[#CFD5E3]'
                  }`}
                >
                  {String(index + 1).padStart(2, '0')}. {step.headlineWhite}{' '}
                  {step.headlineAccent}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[#7F889E] shrink-0">
                  {step.startTime.toFixed(1)}–{step.endTime.toFixed(1)}с
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#7F889E] truncate">
                <span className="truncate">
                  {step.triggerWord ? `«${step.triggerWord}»` : step.caption}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[10px] text-[var(--studio-secondary)] shrink-0">
                  {step.action}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
};
