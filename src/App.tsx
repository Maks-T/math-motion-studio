import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import {
  CompiledTimeline,
  DEFAULT_POSTER_DURATION_SEC,
  getPosterIntroDuration,
  getSubjectTheme,
  resolveManifestSubject,
  ScenarioManifest,
  ScenarioStep,
  SUBJECT_THEMES,
  SubjectId,
} from './core/dsl';
import { compileManifest } from './core/compiler';
import {
  CHEM_04_MR_AL2SO43,
  SCRIPT_LIBRARY,
  ScriptLibraryItem,
} from './catalog';
import {
  SpeechSegment,
  alignStepsToAudio,
  buildTimestampsJson,
  computeWaveformPeaks,
  detectSpeechSegments,
  generateGuideWaveformPeaks,
} from './core/alignment';
import { triggerFileDownload } from './core/exporter';
import { resolveStoredManifest, serializeStoredManifest } from './core/storage';
import { TimelinePanel } from './components/TimelinePanel';
import { CanvasPreview } from './components/CanvasPreview';
import { InspectorPanel } from './components/InspectorPanel';
import { ScriptLibraryView } from './components/ScriptLibraryView';
import { AiDirectorView } from './components/AiDirectorView';
import { DslInspectorView } from './components/DslInspectorView';
import { ExportModal } from './components/ExportModal';

type WorkspaceTab = 'studio' | 'library' | 'director' | 'dsl';

const STORAGE_KEY = 'mathmotion_studio_active_manifest_v2';

declare global {
  interface Window {
    __MATHMOTION_SEEK__?: (timeSec: number) => void;
    __MATHMOTION_LOAD__?: (manifest: ScenarioManifest) => void;
  }
}

const CATALOG_MANIFESTS = SCRIPT_LIBRARY.map((item) => item.manifest);

function loadInitialManifest(): ScenarioManifest {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return resolveStoredManifest(saved, CATALOG_MANIFESTS, CHEM_04_MR_AL2SO43);
  } catch {
    // Ignore invalid storage
  }
  return CHEM_04_MR_AL2SO43;
}

async function fileToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const comma = res.indexOf(',');
      resolve(comma >= 0 ? res.slice(comma + 1) : res);
    };
    reader.onerror = () => reject(new Error('Не удалось прочитать аудиофайл'));
    reader.readAsDataURL(blob);
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('studio');
  const [manifest, setManifest] = useState<ScenarioManifest>(loadInitialManifest);
  const [selectedStepId, setSelectedStepId] = useState<string>(
    () => loadInitialManifest().steps[0]?.id ?? 'c4_1'
  );
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showReferenceCompare, setShowReferenceCompare] = useState<boolean>(false);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  // Audio state (real decoded PCM waveform + VAD segments + uploaded blob)
  const [audioObjectUrl, setAudioObjectUrl] = useState<string | null>(null);
  const [audioFileName, setAudioFileName] = useState<string | null>(null);
  const [uploadedAudioBlob, setUploadedAudioBlob] = useState<Blob | null>(null);
  const [decodedDuration, setDecodedDuration] = useState<number | null>(null);
  const [realWaveformPeaks, setRealWaveformPeaks] = useState<number[] | null>(null);
  const [speechSegments, setSpeechSegments] = useState<SpeechSegment[]>([]);
  const [isAligningAi, setIsAligningAi] = useState<boolean>(false);
  const [alignMessage, setAlignMessage] = useState<string | null>(null);

  // Poster intro local upload state (non-persisted blob URL overrides manifest.posterUrl)
  const [posterObjectUrl, setPosterObjectUrl] = useState<string | null>(null);
  const [posterFileName, setPosterFileName] = useState<string | null>(null);

  // Director prefill state when jumping from Script Library
  const [directorSeed, setDirectorSeed] = useState<{
    expression: string;
    script: string;
    title: string;
    subject: SubjectId;
  }>(() => ({
    expression: loadInitialManifest().baseExpression,
    script: loadInitialManifest().script,
    title: loadInitialManifest().title,
    subject: resolveManifestSubject(loadInitialManifest()),
  }));

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);
  const currentTimeRef = useRef<number>(0);
  const isMutedRef = useRef<boolean>(isMuted);
  const isPrimingAudioRef = useRef<boolean>(false);
  const audioStartTriggeredRef = useRef<boolean>(false);

  // Active subject theme & compiled timeline
  const activeTheme = useMemo(() => getSubjectTheme(manifest), [manifest]);
  const timeline = useMemo(() => compileManifest(manifest), [manifest]);

  const effectivePosterUrl = posterObjectUrl ?? manifest.posterUrl ?? undefined;
  const posterDurationSec = useMemo(
    () =>
      getPosterIntroDuration({
        posterUrl: effectivePosterUrl,
        posterDurationSec: manifest.posterDurationSec,
      }),
    [effectivePosterUrl, manifest.posterDurationSec]
  );
  const totalDuration = timeline.duration + posterDurationSec;

  const exportTimeline = useMemo<CompiledTimeline>(() => {
    if (!posterObjectUrl) return timeline;
    return {
      ...timeline,
      manifest: {
        ...timeline.manifest,
        posterUrl: posterObjectUrl,
      },
    };
  }, [timeline, posterObjectUrl]);

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    return () => {
      if (posterObjectUrl) URL.revokeObjectURL(posterObjectUrl);
    };
  }, [posterObjectUrl]);

  // Sync studio UI accent tokens with active subject theme
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--studio-accent', activeTheme.uiAccent);
    root.style.setProperty('--studio-accent-hover', activeTheme.uiAccentHover);
    root.style.setProperty('--studio-secondary', activeTheme.uiSecondary);
  }, [activeTheme]);

  // Persist manifest changes with catalog fingerprint for stale-cache detection
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        serializeStoredManifest(manifest, CATALOG_MANIFESTS)
      );
    } catch {
      // Quota or private mode
    }
  }, [manifest]);

  const effectiveAudioUrl = audioObjectUrl ?? manifest.audioUrl ?? null;

  // Decode audio waveform & VAD segments whenever effectiveAudioUrl changes
  useEffect(() => {
    let cancelled = false;
    if (!effectiveAudioUrl) {
      setRealWaveformPeaks(null);
      setSpeechSegments([]);
      setDecodedDuration(null);
      return;
    }

    (async () => {
      try {
        const resp = await fetch(effectiveAudioUrl);
        if (!resp.ok || cancelled) return;
        const arrayBuf = await resp.arrayBuffer();
        if (cancelled) return;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;

        const ctx = new AudioCtx();
        const audioBuffer = await ctx.decodeAudioData(arrayBuf.slice(0));
        await ctx.close();
        if (cancelled) return;

        const mono = audioBuffer.getChannelData(0);
        const peaks = computeWaveformPeaks(mono, 210);
        const segments = detectSpeechSegments(mono, audioBuffer.sampleRate);

        setRealWaveformPeaks(peaks);
        setSpeechSegments(segments);
        setDecodedDuration(audioBuffer.duration);
      } catch {
        if (!cancelled) {
          setRealWaveformPeaks(null);
          setSpeechSegments([]);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [effectiveAudioUrl]);

  const waveformPeaks = useMemo(() => {
    if (realWaveformPeaks && realWaveformPeaks.length > 0) return realWaveformPeaks;
    return generateGuideWaveformPeaks(manifest.steps, 210);
  }, [realWaveformPeaks, manifest.steps]);

  useEffect(() => {
    if (!manifest.steps.some((s) => s.id === selectedStepId)) {
      setSelectedStepId(manifest.steps[0]?.id ?? '');
    }
  }, [manifest.steps, selectedStepId]);

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const handleSeek = useCallback(
    (timeSec: number) => {
      const clamped = Math.max(0, Math.min(totalDuration, timeSec));
      currentTimeRef.current = clamped;
      setCurrentTime(clamped);
      const lessonTime = Math.max(0, clamped - posterDurationSec);
      if (audioElRef.current && effectiveAudioUrl) {
        if (clamped < posterDurationSec) {
          audioStartTriggeredRef.current = false;
          if (!audioElRef.current.paused && !isPrimingAudioRef.current) {
            audioElRef.current.pause();
          }
          try {
            audioElRef.current.currentTime = 0;
          } catch {
            // Audio metadata may still be loading
          }
        } else {
          try {
            audioElRef.current.currentTime = lessonTime;
          } catch {
            // Audio metadata may still be loading
          }
        }
      }
      if (clamped >= posterDurationSec) {
        const matched = timeline.manifest.steps.find(
          (s) => lessonTime >= s.startTime && lessonTime < s.endTime
        );
        if (matched) {
          setSelectedStepId(matched.id);
        }
      }
    },
    [totalDuration, posterDurationSec, timeline.manifest.steps, effectiveAudioUrl]
  );

  // Playback loop (supports optional poster intro before audio starts at posterDurationSec)
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      audioStartTriggeredRef.current = false;
      if (audioElRef.current && !audioElRef.current.paused) {
        audioElRef.current.pause();
      }
      return;
    }

    const audio = audioElRef.current;
    const startVideoTime =
      currentTimeRef.current >= totalDuration - 0.05 ? 0 : currentTimeRef.current;
    if (startVideoTime !== currentTimeRef.current) {
      currentTimeRef.current = startVideoTime;
      setCurrentTime(startVideoTime);
    }

    if (audio && effectiveAudioUrl && startVideoTime >= posterDurationSec) {
      const audioTarget = Math.max(0, startVideoTime - posterDurationSec);
      audio.muted = isMutedRef.current;
      if (audio.paused) {
        if (Math.abs(audio.currentTime - audioTarget) > 0.15) {
          try {
            audio.currentTime = audioTarget;
          } catch {
            // Audio metadata may still be loading
          }
        }
        audioStartTriggeredRef.current = true;
        audio.play().catch(() => {});
      }
    } else {
      audioStartTriggeredRef.current = false;
    }

    lastTickRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTickRef.current) / 1000));
      lastTickRef.current = now;

      const cur = currentTimeRef.current;

      if (cur < posterDurationSec) {
        const next = cur + dt;
        if (next >= posterDurationSec) {
          currentTimeRef.current = next;
          setCurrentTime(next);
          if (audio && effectiveAudioUrl && !audioStartTriggeredRef.current) {
            audioStartTriggeredRef.current = true;
            isPrimingAudioRef.current = false;
            audio.muted = isMutedRef.current;
            try {
              audio.currentTime = Math.max(0, next - posterDurationSec);
            } catch {
              // Ignore metadata not ready
            }
            audio.play().catch(() => {});
          }
        } else {
          currentTimeRef.current = next;
          setCurrentTime(next);
        }
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (
        audio &&
        effectiveAudioUrl &&
        !audio.paused &&
        !isPrimingAudioRef.current &&
        !Number.isNaN(audio.currentTime)
      ) {
        const nextTime = posterDurationSec + audio.currentTime;
        if (nextTime >= totalDuration) {
          currentTimeRef.current = totalDuration;
          setCurrentTime(totalDuration);
          setIsPlaying(false);
          return;
        }
        currentTimeRef.current = nextTime;
        setCurrentTime(nextTime);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (
        audio &&
        effectiveAudioUrl &&
        audio.paused &&
        !audioStartTriggeredRef.current &&
        !audio.ended
      ) {
        audioStartTriggeredRef.current = true;
        audio.muted = isMutedRef.current;
        try {
          audio.currentTime = Math.max(0, cur - posterDurationSec);
        } catch {
          // Ignore
        }
        audio.play().catch(() => {});
      }

      const advanced = cur + dt;
      if (advanced >= totalDuration) {
        currentTimeRef.current = totalDuration;
        setCurrentTime(totalDuration);
        setIsPlaying(false);
        return;
      }
      currentTimeRef.current = advanced;
      setCurrentTime(advanced);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, effectiveAudioUrl, totalDuration, posterDurationSec]);

  // Expose headless hooks for Playwright / FFmpeg rendering
  useEffect(() => {
    window.__MATHMOTION_SEEK__ = (t: number) => {
      setIsPlaying(false);
      handleSeek(t);
    };
    window.__MATHMOTION_LOAD__ = (m: ScenarioManifest) => {
      setIsPlaying(false);
      setManifest(m);
      setSelectedStepId(m.steps[0]?.id ?? '');
      currentTimeRef.current = 0;
      setCurrentTime(0);
    };
    return () => {
      delete window.__MATHMOTION_SEEK__;
      delete window.__MATHMOTION_LOAD__;
    };
  }, [handleSeek]);

  const handleTogglePlay = useCallback(() => {
    const nextPlaying = !isPlaying;
    const targetTime = currentTimeRef.current >= totalDuration - 0.05 ? 0 : currentTimeRef.current;
    if (currentTimeRef.current >= totalDuration - 0.05) {
      handleSeek(0);
    }
    if (nextPlaying && audioElRef.current && effectiveAudioUrl) {
      const audio = audioElRef.current;
      if (targetTime >= posterDurationSec) {
        const audioTarget = Math.max(0, targetTime - posterDurationSec);
        audio.muted = isMutedRef.current;
        if (Math.abs(audio.currentTime - audioTarget) > 0.15) {
          try {
            audio.currentTime = audioTarget;
          } catch {
            // Audio metadata may still be loading
          }
        }
        audioStartTriggeredRef.current = true;
        audio.play().catch(() => {});
      } else {
        // Unlock browser audio autoplay synchronously inside the user gesture so
        // delayed audio start at t = posterDurationSec plays reliably with sound.
        isPrimingAudioRef.current = true;
        audio.muted = true;
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (currentTimeRef.current < posterDurationSec) {
              audio.pause();
              try {
                audio.currentTime = 0;
              } catch {
                // Ignore
              }
            }
            audio.muted = isMutedRef.current;
            isPrimingAudioRef.current = false;
          }).catch(() => {
            audio.muted = isMutedRef.current;
            isPrimingAudioRef.current = false;
          });
        } else {
          audio.pause();
          audio.muted = isMutedRef.current;
          isPrimingAudioRef.current = false;
        }
      }
    }
    setIsPlaying(nextPlaying);
  }, [isPlaying, totalDuration, posterDurationSec, effectiveAudioUrl, handleSeek]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (activeTab !== 'studio' || isExportOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(currentTime - 0.5);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleSeek(currentTime + 0.5);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, isExportOpen, currentTime, handleSeek, handleTogglePlay]);

  const handleSelectPreset = (id: string) => {
    const found = SCRIPT_LIBRARY.find((item) => item.manifest.id === id);
    if (!found) return;
    setIsPlaying(false);
    setAudioObjectUrl(null);
    setAudioFileName(null);
    setUploadedAudioBlob(null);
    setPosterObjectUrl(null);
    setPosterFileName(null);
    setAlignMessage(null);
    setShowReferenceCompare(false);
    setManifest(found.manifest);
    setSelectedStepId(found.manifest.steps[0]?.id ?? '');
    currentTimeRef.current = 0;
    setCurrentTime(0);
  };

  const handleSelectStep = (stepId: string, seek = true) => {
    setSelectedStepId(stepId);
    if (seek) {
      const target = manifest.steps.find((s) => s.id === stepId);
      if (target) {
        setIsPlaying(false);
        const offset = Math.min(0.65, (target.endTime - target.startTime) * 0.45);
        handleSeek(posterDurationSec + target.startTime + offset);
      }
    }
  };

  const handleMoveBoundary = (boundaryIndex: number, newTimeSec: number) => {
    setManifest((prev) => {
      const steps = [...prev.steps];
      const left = steps[boundaryIndex];
      const right = steps[boundaryIndex + 1];
      if (!left || !right) return prev;
      const minT = left.startTime + 0.4;
      const maxT = right.endTime - 0.4;
      const clamped = Number(Math.max(minT, Math.min(maxT, newTimeSec)).toFixed(2));
      steps[boundaryIndex] = { ...left, endTime: clamped };
      steps[boundaryIndex + 1] = { ...right, startTime: clamped };
      return { ...prev, steps };
    });
  };

  const handleUpdateStep = (stepId: string, patch: Partial<ScenarioStep>) => {
    setManifest((prev) => ({
      ...prev,
      steps: prev.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)),
    }));
  };

  const handleChangeSubject = (subject: SubjectId) => {
    const theme = SUBJECT_THEMES[subject];
    setManifest((prev) => ({
      ...prev,
      subject,
      category: theme.categoryLabel,
    }));
  };

  const handleAddStep = () => {
    setManifest((prev) => {
      const last = prev.steps[prev.steps.length - 1];
      const start = last ? last.endTime : 0;
      const newStep: ScenarioStep = {
        id: `s_${Date.now().toString(36)}`,
        startTime: Number(start.toFixed(1)),
        endTime: Number((start + 3.0).toFixed(1)),
        triggerWord: 'новый шаг',
        headlineWhite: 'НОВЫЙ',
        headlineAccent: 'ШАГ',
        accentMode: 'lime',
        action: 'drop_term',
        cards: last?.cards ? last.cards.map((c) => ({ ...c })) : [],
        transitionStyle: 'fade',
        caption: 'Пояснение к шагу.',
      };
      setSelectedStepId(newStep.id);
      return { ...prev, steps: [...prev.steps, newStep] };
    });
  };

  const handleDeleteStep = (stepId: string) => {
    setManifest((prev) => {
      if (prev.steps.length <= 1) return prev;
      const next = prev.steps.filter((s) => s.id !== stepId);
      setSelectedStepId(next[0].id);
      return { ...prev, steps: next };
    });
  };

  const handleUploadAudio = (file: File) => {
    if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl);
    const url = URL.createObjectURL(file);
    setIsPlaying(false);
    setAudioObjectUrl(url);
    setAudioFileName(file.name);
    setUploadedAudioBlob(file);
    currentTimeRef.current = 0;
    setCurrentTime(0);
    setAlignMessage(`Дорожка «${file.name}» загружена. Нажмите «Выровнять VAD» или «ИИ-таймкоды».`);
  };

  const handleUploadPoster = (file: File) => {
    const url = URL.createObjectURL(file);
    setIsPlaying(false);
    setPosterObjectUrl(url);
    setPosterFileName(file.name);
    setManifest((prev) => ({
      ...prev,
      posterDurationSec:
        prev.posterDurationSec && prev.posterDurationSec > 0
          ? prev.posterDurationSec
          : DEFAULT_POSTER_DURATION_SEC,
    }));
    currentTimeRef.current = 0;
    setCurrentTime(0);
  };

  const handleChangePosterDuration = (sec: number) => {
    setIsPlaying(false);
    const nextSec = Math.max(0, Math.min(5, sec));
    setManifest((prev) => ({ ...prev, posterDurationSec: nextSec }));
    if (nextSec === 0 && currentTimeRef.current < posterDurationSec) {
      currentTimeRef.current = 0;
      setCurrentTime(0);
    }
  };

  const handleRemovePoster = () => {
    setIsPlaying(false);
    setPosterObjectUrl(null);
    setPosterFileName(null);
    setManifest((prev) => ({
      ...prev,
      posterUrl: undefined,
      posterDurationSec: 0,
    }));
    currentTimeRef.current = 0;
    setCurrentTime(0);
  };

  const handleRunVadAlign = () => {
    const targetDur = decodedDuration ?? timeline.duration;
    const aligned = alignStepsToAudio(manifest.steps, targetDur, speechSegments);
    setManifest((prev) => ({ ...prev, steps: aligned }));
    setAlignMessage(
      speechSegments.length > 0
        ? `Выровнено по ${speechSegments.length} речевым сегментам VAD (${targetDur.toFixed(1)}с).`
        : `Таймкоды распределены пропорционально фразам (${targetDur.toFixed(1)}с).`
    );
  };

  const handleRunAiAlign = async () => {
    setIsAligningAi(true);
    setAlignMessage('Отправляем аудиодорожку в Gemini Transcribe для выравнивания...');
    try {
      let blobToUse = uploadedAudioBlob;
      if (!blobToUse && effectiveAudioUrl) {
        const resp = await fetch(effectiveAudioUrl);
        if (!resp.ok) throw new Error('Не удалось прочитать текущее аудио.');
        blobToUse = await resp.blob();
      }
      if (!blobToUse) {
        throw new Error('Сначала загрузите аудиофайл (.wav / .mp3) или выберите проект с озвучкой.');
      }

      const audioBase64 = await fileToBase64(blobToUse);
      const resp = await fetch('/api/audio/align', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: blobToUse.type || 'audio/wav',
          durationSec: decodedDuration ?? timeline.duration,
          steps: manifest.steps.map((s) => ({
            id: s.id,
            triggerWord: s.triggerWord,
            caption: `${s.caption} ${s.captionAccent ?? ''}`.trim(),
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || `Ошибка сервера (${resp.status})`);

      const timings: Array<{ id: string; startTime: number; endTime: number }> =
        data.timings ?? [];
      if (timings.length > 0) {
        const map = new Map(timings.map((t) => [t.id, t]));
        setManifest((prev) => ({
          ...prev,
          steps: prev.steps.map((s) => {
            const match = map.get(s.id);
            return match && match.endTime > match.startTime
              ? {
                  ...s,
                  startTime: Number(match.startTime.toFixed(2)),
                  endTime: Number(match.endTime.toFixed(2)),
                }
              : s;
          }),
        }));
        setAlignMessage('Таймкоды синхронизированы по расшифровке голоса.');
      } else {
        setAlignMessage('ИИ вернул пустой список таймкодов — попробуйте VAD.');
      }
    } catch (err) {
      setAlignMessage(
        err instanceof Error ? err.message : 'Не удалось выполнить ИИ-выравнивание.'
      );
    } finally {
      setIsAligningAi(false);
    }
  };

  const handleExportTimestamps = () => {
    const payload = buildTimestampsJson(manifest.steps);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    triggerFileDownload(blob, `${manifest.id}_timestamps.json`);
  };

  const handleOpenLibraryItem = (item: ScriptLibraryItem) => {
    handleSelectPreset(item.manifest.id);
    setActiveTab('studio');
  };

  const handleSendLibraryToDirector = (item: ScriptLibraryItem) => {
    setDirectorSeed({
      expression: item.expression,
      script: item.manifest.script,
      title: item.title,
      subject: item.subject,
    });
    setActiveTab('director');
  };

  const handleApplyNewManifest = (nextManifest: ScenarioManifest) => {
    setIsPlaying(false);
    setManifest(nextManifest);
    setSelectedStepId(nextManifest.steps[0]?.id ?? '');
    setCurrentTime(0);
    setActiveTab('studio');
  };

  const selectedStepIndex = Math.max(
    0,
    manifest.steps.findIndex((s) => s.id === selectedStepId)
  );
  const selectedStep = manifest.steps[selectedStepIndex] ?? manifest.steps[0] ?? null;

  const navItems: Array<{ id: WorkspaceTab; label: string }> = [
    { id: 'studio', label: 'Студия' },
    { id: 'library', label: 'Сценарии' },
    { id: 'director', label: 'ИИ-Режиссёр' },
    { id: 'dsl', label: 'DSL и JSON' },
  ];

  return (
    <div
      data-subject={activeTheme.id}
      className="h-screen w-screen flex flex-col bg-[#0B0C10] text-[#E6E8EE] overflow-hidden"
    >
      {effectiveAudioUrl && (
        <audio
          ref={audioElRef}
          src={effectiveAudioUrl}
          muted={isMuted}
          preload="auto"
        />
      )}

      {/* Top Bar Contract: Strict 3 zones, gap-8, single-line controls */}
      <header className="h-14 px-6 border-b border-[#1E222E] bg-[#0F1117] flex items-center justify-between gap-8 shrink-0">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#studio"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('studio');
          }}
          className="text-[15px] font-bold tracking-tight text-[#F5F7FA] whitespace-nowrap shrink-0"
        >
          MathMotion Studio
        </a>

        {/* Zone 2: 4 Clean Single-Line Nav Links */}
        <nav aria-label="Разделы студии" className="flex items-center gap-6 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative h-14 px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#F5F7FA]'
                    : 'text-[#8B93A7] hover:text-[#D6DBE7]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--studio-accent)]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            className="inline-flex items-center gap-2 h-9 px-4 text-xs font-semibold bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[#07131A] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Экспорт MP4
          </button>
        </div>
      </header>

      {/* Main Workspace Viewport */}
      <main className="flex-1 min-h-0 flex overflow-hidden">
        {activeTab === 'studio' && (
          <div className="w-full h-full min-h-0 grid grid-cols-1 lg:grid-cols-[330px_minmax(0,1fr)_350px] lg:grid-rows-[minmax(0,1fr)] overflow-hidden">
            <TimelinePanel
              manifest={manifest}
              theme={activeTheme}
              library={SCRIPT_LIBRARY}
              currentTime={currentTime}
              duration={totalDuration}
              posterUrl={effectivePosterUrl}
              posterDurationSec={posterDurationSec}
              posterFileName={posterFileName}
              selectedStepId={selectedStep?.id ?? ''}
              waveformPeaks={waveformPeaks}
              hasRealAudio={Boolean(realWaveformPeaks)}
              audioFileName={audioFileName}
              isAligningAi={isAligningAi}
              alignMessage={alignMessage}
              onSelectPreset={handleSelectPreset}
              onSelectStep={handleSelectStep}
              onSeek={handleSeek}
              onMoveBoundary={handleMoveBoundary}
              onUploadAudio={handleUploadAudio}
              onUploadPoster={handleUploadPoster}
              onChangePosterDuration={handleChangePosterDuration}
              onRemovePoster={handleRemovePoster}
              onRunVadAlign={handleRunVadAlign}
              onRunAiAlign={handleRunAiAlign}
              onExportTimestamps={handleExportTimestamps}
              onAddStep={handleAddStep}
            />

            <CanvasPreview
              timeline={timeline}
              theme={activeTheme}
              currentTime={currentTime}
              totalDuration={totalDuration}
              posterUrl={effectivePosterUrl}
              posterDurationSec={posterDurationSec}
              isPlaying={isPlaying}
              isMuted={isMuted}
              showReferenceCompare={showReferenceCompare}
              hasReferenceVideo={Boolean(manifest.referenceVideoUrl)}
              referenceVideoUrl={manifest.referenceVideoUrl}
              onTogglePlay={handleTogglePlay}
              onSeek={handleSeek}
              onToggleMute={() => setIsMuted((m) => !m)}
              onToggleReferenceCompare={() => setShowReferenceCompare((v) => !v)}
            />

            <InspectorPanel
              step={selectedStep}
              stepIndex={selectedStepIndex}
              totalSteps={manifest.steps.length}
              baseExpression={manifest.baseExpression}
              theme={activeTheme}
              validationIssues={timeline.validationIssues}
              onChangeBaseExpression={(expr) =>
                setManifest((prev) => ({ ...prev, baseExpression: expr }))
              }
              onChangeSubject={handleChangeSubject}
              onUpdateStep={handleUpdateStep}
              onDeleteStep={handleDeleteStep}
            />
          </div>
        )}

        {activeTab === 'library' && (
          <ScriptLibraryView
            library={SCRIPT_LIBRARY}
            activeManifestId={manifest.id}
            onOpenInStudio={handleOpenLibraryItem}
            onSendToDirector={handleSendLibraryToDirector}
          />
        )}

        {activeTab === 'director' && (
          <AiDirectorView
            key={`${directorSeed.subject}_${directorSeed.title}_${directorSeed.expression}`}
            initialExpression={directorSeed.expression}
            initialScript={directorSeed.script}
            initialTitle={directorSeed.title}
            initialSubject={directorSeed.subject}
            library={SCRIPT_LIBRARY}
            onApplyManifest={handleApplyNewManifest}
          />
        )}

        {activeTab === 'dsl' && (
          <DslInspectorView
            timeline={timeline}
            onApplyManifest={handleApplyNewManifest}
          />
        )}
      </main>

      <ExportModal
        isOpen={isExportOpen}
        timeline={exportTimeline}
        onClose={() => setIsExportOpen(false)}
      />
    </div>
  );
}
