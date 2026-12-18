import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { CompiledTimeline, getPosterIntroDuration, ScenarioManifest } from './dsl';
import { PosterRenderOptions, renderFrame } from './renderer';

async function loadBrowserPoster(
  manifest: ScenarioManifest
): Promise<PosterRenderOptions | null> {
  const durationSec = getPosterIntroDuration(manifest);
  if (!manifest.posterUrl || durationSec <= 0) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () =>
      resolve({
        image: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        durationSec,
      });
    img.onerror = () => resolve(null);
    img.src = manifest.posterUrl!;
  });
}

export interface ExportOptions {
  width: number;
  height: number;
  fps: 30 | 60;
  onProgress?: (progress: number, label: string) => void;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
  format: 'mp4' | 'webm';
}

/**
 * In-browser deterministic video export:
 * Primary path: WebCodecs VideoEncoder (H.264) + mp4-muxer -> true .mp4
 * Fallback path: Canvas.captureStream + MediaRecorder -> .webm
 */
export async function exportTimelineVideo(
  timeline: CompiledTimeline,
  options: ExportOptions
): Promise<ExportResult> {
  const { width, height, fps, onProgress } = options;
  const safeId = timeline.manifest.id.replace(/[^a-zA-Z0-9_-]/g, '_');

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Не удалось инициализировать 2D Canvas для экспорта.');

  const poster = await loadBrowserPoster(timeline.manifest);
  const totalDuration = timeline.duration + (poster?.durationSec ?? 0);

  // Check WebCodecs H.264 support
  const supportsWebCodecs =
    typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';

  if (supportsWebCodecs) {
    try {
      const codec = width >= 1080 ? 'avc1.4d0032' : 'avc1.4d002a';
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate: width >= 1080 ? 8_000_000 : 4_500_000,
        framerate: fps,
      });

      if (support.supported) {
        return await encodeWithWebCodecsMp4(canvas, ctx, timeline, {
          width,
          height,
          fps,
          codec,
          safeId,
          totalDuration,
          poster,
          onProgress,
        });
      }
    } catch {
      // Fall through cleanly to MediaRecorder WebM
    }
  }

  return await encodeWithMediaRecorder(canvas, ctx, timeline, {
    width,
    height,
    fps,
    safeId,
    totalDuration,
    poster,
    onProgress,
  });
}

async function encodeWithWebCodecsMp4(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  timeline: CompiledTimeline,
  cfg: {
    width: number;
    height: number;
    fps: number;
    codec: string;
    safeId: string;
    totalDuration: number;
    poster: PosterRenderOptions | null;
    onProgress?: (progress: number, label: string) => void;
  }
): Promise<ExportResult> {
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width: cfg.width,
      height: cfg.height,
    },
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  encoder.configure({
    codec: cfg.codec,
    width: cfg.width,
    height: cfg.height,
    bitrate: cfg.width >= 1080 ? 8_000_000 : 4_500_000,
    framerate: cfg.fps,
  });

  const totalFrames = Math.max(1, Math.ceil(cfg.totalDuration * cfg.fps));
  const frameDurationUs = Math.round(1_000_000 / cfg.fps);

  for (let i = 0; i < totalFrames; i++) {
    if (encodeError) throw encodeError;
    const tSec = i / cfg.fps;
    renderFrame(ctx, timeline, tSec, cfg.width, cfg.height, cfg.poster);

    const frame = new VideoFrame(canvas, {
      timestamp: i * frameDurationUs,
      duration: frameDurationUs,
    });
    const keyFrame = i % (cfg.fps * 2) === 0;
    encoder.encode(frame, { keyFrame });
    frame.close();

    if (i % 6 === 0) {
      cfg.onProgress?.(
        Math.min(0.96, i / totalFrames),
        `Рендер кадра ${i + 1} / ${totalFrames} (WebCodecs H.264)`
      );
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  cfg.onProgress?.(0.98, 'Сборка MP4 контейнера...');
  await encoder.flush();
  encoder.close();
  muxer.finalize();

  const blob = new Blob([target.buffer], { type: 'video/mp4' });
  cfg.onProgress?.(1, 'Готово');
  return {
    blob,
    filename: `${cfg.safeId}_${cfg.width}x${cfg.height}_${cfg.fps}fps.mp4`,
    format: 'mp4',
  };
}

async function encodeWithMediaRecorder(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  timeline: CompiledTimeline,
  cfg: {
    width: number;
    height: number;
    fps: number;
    safeId: string;
    totalDuration: number;
    poster: PosterRenderOptions | null;
    onProgress?: (progress: number, label: string) => void;
  }
): Promise<ExportResult> {
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const stream = canvas.captureStream(cfg.fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 5_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  recorder.start();
  const totalFrames = Math.max(1, Math.ceil(cfg.totalDuration * Math.min(30, cfg.fps)));
  const stepMs = 1000 / Math.min(30, cfg.fps);

  for (let i = 0; i < totalFrames; i++) {
    const tSec = (i / totalFrames) * cfg.totalDuration;
    renderFrame(ctx, timeline, tSec, cfg.width, cfg.height, cfg.poster);
    if (i % 5 === 0) {
      cfg.onProgress?.(
        Math.min(0.96, i / totalFrames),
        `Запись потока ${i + 1} / ${totalFrames} (WebM fallback)`
      );
    }
    await new Promise((r) => setTimeout(r, stepMs));
  }

  recorder.stop();
  const blob = await done;
  cfg.onProgress?.(1, 'Готово');
  return {
    blob,
    filename: `${cfg.safeId}_${cfg.width}x${cfg.height}.webm`,
    format: 'webm',
  };
}

/**
 * Generates the Stage 5 Kaggle / Cloud headless batch renderer script (`kaggle/shorts.py`)
 * matching the user's architecture plan (Playwright + FFmpeg CRF 17, x264, AAC).
 */
export function generateKaggleShortsPython(manifest: ScenarioManifest): string {
  const safeId = manifest.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `#!/usr/bin/env python3
"""
MathMotion Studio — Headless Batch Renderer (Stage 5: Playwright + FFmpeg)
Project: ${manifest.title} (${manifest.baseExpression})
Output: 1080x1920 60 FPS H.264 (CRF 17) + AAC voiceover
"""
import json
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

PROJECT_ID = "${safeId}"
MANIFEST_PATH = Path(f"projects/{PROJECT_ID}/manifest.json")
AUDIO_PATH = Path(f"projects/{PROJECT_ID}/audio.wav")
FRAMES_DIR = Path(f"build/{PROJECT_ID}/frames")
OUTPUT_MP4 = Path(f"build/{PROJECT_ID}/{PROJECT_ID}_1080x1920.mp4")
STUDIO_URL = "http://localhost:3000"
FPS = 60

def render_project():
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    duration = max(step["endTime"] for step in manifest["steps"])
    total_frames = int(duration * FPS)
    FRAMES_DIR.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1080, "height": 1920})
        page.goto(f"{STUDIO_URL}/?headless=1")
        page.evaluate("(m) => window.__MATHMOTION_LOAD__?.(m)", manifest)

        for idx in range(total_frames):
            t_sec = idx / FPS
            page.evaluate("(t) => window.__MATHMOTION_SEEK__?.(t)", t_sec)
            page.locator("canvas[data-testid='preview-canvas']").screenshot(
                path=str(FRAMES_DIR / f"frame_{idx:05d}.png")
            )
        browser.close()

    cmd = [
        "ffmpeg", "-y",
        "-framerate", str(FPS),
        "-i", str(FRAMES_DIR / "frame_%05d.png"),
        "-i", str(AUDIO_PATH),
        "-c:v", "libx264",
        "-crf", "17",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        str(OUTPUT_MP4),
    ]
    subprocess.run(cmd, check=True)
    print(f"Rendered: {OUTPUT_MP4}")

if __name__ == "__main__":
    render_project()
`;
}

export function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
