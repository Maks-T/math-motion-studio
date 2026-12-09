import React, { useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Columns2,
} from 'lucide-react';
import { CompiledTimeline, SubjectTheme } from '../engine/dsl';
import { renderFrame } from '../engine/renderer';
import { formatTimeShort } from './TimelinePanel';

interface CanvasPreviewProps {
  timeline: CompiledTimeline;
  theme: SubjectTheme;
  currentTime: number;
  isPlaying: boolean;
  isMuted: boolean;
  showReferenceCompare: boolean;
  hasReferenceVideo: boolean;
  referenceVideoUrl?: string;
  onTogglePlay: () => void;
  onSeek: (timeSec: number) => void;
  onToggleMute: () => void;
  onToggleReferenceCompare: () => void;
}

export const CanvasPreview: React.FC<CanvasPreviewProps> = ({
  timeline,
  theme,
  currentTime,
  isPlaying,
  isMuted,
  showReferenceCompare,
  hasReferenceVideo,
  referenceVideoUrl,
  onTogglePlay,
  onSeek,
  onToggleMute,
  onToggleReferenceCompare,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const refVideoRef = useRef<HTMLVideoElement | null>(null);
  const activeStepRef = useRef<string>('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const evaluated = renderFrame(ctx, timeline, currentTime, canvas.width, canvas.height);
    activeStepRef.current = evaluated.compiledStep.step.id;
  }, [timeline, currentTime]);

  useEffect(() => {
    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        renderFrame(ctx, timeline, currentTime, canvas.width, canvas.height);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [timeline, currentTime]);

  useEffect(() => {
    const vid = refVideoRef.current;
    if (!vid || !showReferenceCompare) return;
    if (Math.abs(vid.currentTime - currentTime) > 0.12) {
      vid.currentTime = currentTime;
    }
    if (isPlaying && vid.paused) {
      vid.play().catch(() => {});
    } else if (!isPlaying && !vid.paused) {
      vid.pause();
    }
  }, [currentTime, isPlaying, showReferenceCompare]);

  const activeStep =
    timeline.compiledSteps.find(
      (cs) => currentTime >= cs.step.startTime && currentTime < cs.step.endTime
    )?.step ?? timeline.compiledSteps[timeline.compiledSteps.length - 1]?.step;

  return (
    <section
      aria-label="Предпросмотр 9:16"
      className="flex flex-col h-full min-h-0 bg-[#0B0C10] min-w-0 overflow-hidden"
    >
      {/* Subtle Preview Toolbar */}
      <div className="flex items-center justify-between px-5 py-2.5 border-b border-[#1A1D27] shrink-0">
        <div className="flex items-center gap-2 text-xs text-[#8B93A7] min-w-0">
          <span className="font-mono text-[#D6DBE7] tabular-nums">1080×1920</span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-[var(--studio-accent)] whitespace-nowrap">
            {theme.label}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate font-mono text-[var(--studio-secondary)]">
            {timeline.manifest.baseExpression}
          </span>
          {activeStep && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate text-[#C5CCDC]">
                {activeStep.headlineWhite} {activeStep.headlineAccent}
              </span>
            </>
          )}
        </div>

        {hasReferenceVideo && (
          <button
            type="button"
            onClick={onToggleReferenceCompare}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              showReferenceCompare
                ? 'bg-white/5 text-[var(--studio-accent)] border-[var(--studio-accent)]'
                : 'bg-[#141720] text-[#B8C0D2] border-[#252A38] hover:text-white'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            {showReferenceCompare ? 'Скрыть референс' : 'Сравнить с референсом'}
          </button>
        )}
      </div>

      {/* Main 9:16 Stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center px-4 py-3 gap-5 overflow-hidden">
        <div className="relative h-full min-h-0 aspect-[9/16] max-w-full rounded-xl overflow-hidden border border-[#232836] bg-[#060F14] shadow-2xl">
          <canvas
            ref={canvasRef}
            width={540}
            height={960}
            data-testid="preview-canvas"
            data-subject={theme.id}
            data-step-id={activeStep?.id ?? ''}
            data-time={currentTime.toFixed(2)}
            data-state={isPlaying ? 'playing' : 'paused'}
            className="absolute inset-0 w-full h-full block"
          />
        </div>

        {showReferenceCompare && referenceVideoUrl && (
          <div className="relative h-full min-h-0 aspect-[9/16] max-w-full rounded-xl overflow-hidden border border-[#232836] bg-black shadow-2xl">
            <video
              ref={refVideoRef}
              src={referenceVideoUrl}
              muted
              playsInline
              preload="auto"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute bottom-2 left-2 right-2 text-center bg-black/70 text-[11px] font-medium text-[#D6DBE7] py-1 px-2 rounded">
              Эталонный референс (.mp4)
            </div>
          </div>
        )}
      </div>

      {/* Transport & Scrubber Bar */}
      <div className="px-5 py-3.5 border-t border-[#1A1D27] bg-[#0F1117] space-y-2.5 shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono tabular-nums text-[#E6E8EE] w-14">
            {formatTimeShort(currentTime)}
          </span>
          <input
            type="range"
            aria-label="Ползунок времени ролика"
            min={0}
            max={Math.max(0.1, timeline.duration)}
            step={0.02}
            value={Math.min(timeline.duration, currentTime)}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="flex-1 h-1.5 accent-[var(--studio-accent)] bg-[#232838] rounded-lg cursor-pointer"
          />
          <span className="text-xs font-mono tabular-nums text-[#8B93A7] w-14 text-right">
            {formatTimeShort(timeline.duration)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSeek(0)}
              aria-label="В начало ролика"
              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#A0A8BC] hover:text-white hover:bg-[#1B1F2B] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSeek(Math.max(0, currentTime - 0.5))}
              aria-label="Назад на 0.5 секунды"
              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#A0A8BC] hover:text-white hover:bg-[#1B1F2B] transition-colors"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
              className="inline-flex items-center gap-2 px-4 h-8 rounded-md bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[#07131A] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  Пауза
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Смотреть
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onSeek(Math.min(timeline.duration, currentTime + 0.5))}
              aria-label="Вперёд на 0.5 секунды"
              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#A0A8BC] hover:text-white hover:bg-[#1B1F2B] transition-colors"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Включить звук' : 'Выключить звук'}
            className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md text-xs text-[#9AA3B8] hover:text-white hover:bg-[#1B1F2B] transition-colors whitespace-nowrap"
          >
            {isMuted ? (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                Без звука
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                Звук вкл.
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
