import React, { useEffect, useRef, useState } from 'react';
import { Upload, Wand2, Sparkles, Plus, Download, AudioLines } from 'lucide-react';
import { ScenarioManifest, ScenarioStep } from '../engine/dsl';
import { ScriptLibraryItem } from '../engine/presets';

interface TimelinePanelProps {
  manifest: ScenarioManifest;
  library: ScriptLibraryItem[];
  currentTime: number;
  duration: number;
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
  library,
  currentTime,
  duration,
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
  onRunVadAlign,
  onRunAiAlign,
  onExportTimestamps,
  onAddStep,
}) => {
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [draggingBoundary, setDraggingBoundary] = useState<number | null>(null);

  // Render interactive audio waveform + step boundaries + playhead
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

    // Background
    ctx.fillStyle = '#0D0F15';
    ctx.fillRect(0, 0, w, h);

    // Active step highlight region
    const selectedStep = manifest.steps.find((s) => s.id === selectedStepId);
    if (selectedStep && duration > 0) {
      const sx = (selectedStep.startTime / duration) * w;
      const ex = (selectedStep.endTime / duration) * w;
      ctx.fillStyle = 'rgba(212, 243, 42, 0.08)';
      ctx.fillRect(sx, 0, Math.max(2, ex - sx), h);
    }

    // Center axis hairline
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    // Waveform bars
    const count = waveformPeaks.length;
    if (count > 0) {
      const stepX = w / count;
      const barW = Math.max(1.5, stepX * 0.62);
      const playProgress = duration > 0 ? currentTime / duration : 0;

      for (let i = 0; i < count; i++) {
        const amp = waveformPeaks[i];
        const barH = Math.max(3, amp * (h * 0.78));
        const x = i * stepX;
        const y = (h - barH) / 2;
        const isPlayed = i / count <= playProgress;
        ctx.fillStyle = isPlayed
          ? hasRealAudio
            ? '#D4F32A'
            : '#A5B4FC'
          : 'rgba(148, 163, 184, 0.34)';
        ctx.fillRect(x, y, barW, barH);
      }
    }

    // Step boundary markers
    if (duration > 0) {
      for (let i = 0; i < manifest.steps.length - 1; i++) {
        const bx = (manifest.steps[i].endTime / duration) * w;
        const isDragging = draggingBoundary === i;
        ctx.strokeStyle = isDragging ? '#D4F32A' : 'rgba(159, 141, 247, 0.55)';
        ctx.lineWidth = isDragging ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx, h);
        ctx.stroke();

        // Small top grip diamond
        ctx.fillStyle = isDragging ? '#D4F32A' : '#9F8DF7';
        ctx.fillRect(bx - 3, 0, 6, 6);
      }

      // Playhead line
      const px = Math.max(1, Math.min(w - 1, (currentTime / duration) * w));
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }

    ctx.restore();
  }, [waveformPeaks, currentTime, duration, manifest.steps, selectedStepId, draggingBoundary, hasRealAudio]);

  const timeFromPointer = (clientX: number) => {
    const el = waveContainerRef.current;
    if (!el || duration <= 0) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * duration;
  };

  const handleWavePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = timeFromPointer(e.clientX);
    // Check if near any step boundary (within 1.8% of total duration)
    const snapTol = Math.max(0.35, duration * 0.018);
    let foundIdx = -1;
    let bestDiff = snapTol;

    for (let i = 0; i < manifest.steps.length - 1; i++) {
      const diff = Math.abs(manifest.steps[i].endTime - t);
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
    onMoveBoundary(draggingBoundary, t);
  };

  const handleWavePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingBoundary !== null) {
      setDraggingBoundary(null);
      if ((e.currentTarget as HTMLDivElement).hasPointerCapture(e.pointerId)) {
        (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
      }
    }
  };

  return (
    <aside
      aria-label="Таймлайн и аудиодорожка"
      className="flex flex-col h-full min-h-0 overflow-hidden bg-[#111319] border-r border-[#1E222E] min-w-0"
    >
      {/* Project Selector */}
      <div className="px-4 py-3.5 border-b border-[#1E222E] space-y-2.5">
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
          className="w-full h-9 px-2.5 text-sm font-medium bg-[#0B0C10] text-[#F5F7FA] border border-[#242938] rounded-md focus:outline-none focus:border-[#D4F32A] transition-colors"
        >
          {library.map((item) => (
            <option key={item.manifest.id} value={item.manifest.id}>
              {item.code}. {item.title} ({item.expression})
            </option>
          ))}
          {!library.some((item) => item.manifest.id === manifest.id) && (
            <option value={manifest.id}>
              ИИ: {manifest.title} ({manifest.baseExpression})
            </option>
          )}
        </select>
      </div>

      {/* Audio & Waveform Block */}
      <div className="px-4 py-3.5 border-b border-[#1E222E] space-y-3">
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
          title="Кликните для перемотки или потяните фиолетовый маркер шага"
          className="relative w-full h-[84px] rounded-md overflow-hidden border border-[#242938] cursor-ew-resize select-none"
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
            <Wand2 className="w-3 h-3 text-[#9F8DF7]" />
            Выровнять VAD
          </button>
          <button
            type="button"
            onClick={onRunAiAlign}
            disabled={isAligningAi}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#D6DBE7] bg-[#181C26] hover:bg-[#222837] disabled:opacity-50 border border-[#252B3B] rounded-md transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3 text-[#D4F32A]" />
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

      {/* Step Markers List */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1E222E]">
        <h2 className="text-xs font-semibold text-[#D6DBE7]">Маркеры фраз</h2>
        <button
          type="button"
          onClick={onAddStep}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#D4F32A] hover:bg-[#D4F32A]/10 rounded transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Шаг
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[#1A1D27]">
        {manifest.steps.map((step: ScenarioStep, index: number) => {
          const isSelected = step.id === selectedStepId;
          const isPlayingNow =
            currentTime >= step.startTime && currentTime < step.endTime;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onSelectStep(step.id, true)}
              className={`w-full text-left px-4 py-2.5 transition-colors flex flex-col gap-0.5 ${
                isSelected
                  ? 'bg-[#191E2A]'
                  : 'hover:bg-[#151822]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-semibold truncate ${
                    isSelected
                      ? 'text-[#D4F32A]'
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
                <span className="font-mono text-[10px] text-[#9F8DF7] shrink-0">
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
