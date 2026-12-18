import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CompiledTimeline, getPosterIntroDuration } from '../../src/core/dsl';
import { PosterRenderOptions, renderFrame } from '../../src/core/renderer';

export const RENDER_WIDTH = 1080;
export const RENDER_HEIGHT = 1920;
export const RENDER_FPS = 30;

let fontsRegistered = false;

export function registerRenderFonts(fontsDir?: string): { registered: number; dir: string } {
  const dir = fontsDir ?? process.env.FONTS_DIR ?? path.join(process.cwd(), 'tools/video-pipeline/fonts');
  if (fontsRegistered && !fontsDir) {
    return { registered: 0, dir };
  }
  let registered = 0;
  if (fs.existsSync(dir)) {
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.ttf') && !file.endsWith('.otf')) continue;
      const family = file.startsWith('PlusJakarta')
        ? 'Plus Jakarta Sans'
        : file.startsWith('Montserrat')
          ? 'Montserrat'
          : null;
      if (family) {
        GlobalFonts.registerFromPath(path.join(dir, file), family);
        registered++;
      }
    }
  }
  if (!fontsDir) {
    fontsRegistered = true;
  }
  return { registered, dir };
}

export function renderStillToFile(
  timeline: CompiledTimeline,
  timeSec: number,
  outPngPath: string
): void {
  registerRenderFonts();
  fs.mkdirSync(path.dirname(path.resolve(outPngPath)), { recursive: true });
  const canvas = createCanvas(RENDER_WIDTH, RENDER_HEIGHT);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  renderFrame(ctx, timeline, timeSec, RENDER_WIDTH, RENDER_HEIGHT);
  fs.writeFileSync(outPngPath, canvas.toBuffer('image/png'));
}

export function renderStepStills(timeline: CompiledTimeline, outDir: string): string[] {
  registerRenderFonts();
  fs.mkdirSync(outDir, { recursive: true });
  const canvas = createCanvas(RENDER_WIDTH, RENDER_HEIGHT);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const generated: string[] = [];

  for (let i = 0; i < timeline.compiledSteps.length; i++) {
    const step = timeline.compiledSteps[i].step;
    const dur = Math.max(0.05, step.endTime - step.startTime);
    const num = String(i + 1).padStart(2, '0');
    const samples: Array<[string, number]> = [
      ['a', step.startTime + Math.min(0.4, dur * 0.15)],
      ['b', step.startTime + dur * 0.5],
      ['c', Math.max(step.startTime, step.endTime - Math.min(0.3, dur * 0.12))],
    ];

    for (const [suffix, t] of samples) {
      const filePath = path.join(outDir, `step-${num}-${suffix}.png`);
      renderFrame(ctx, timeline, t, RENDER_WIDTH, RENDER_HEIGHT);
      fs.writeFileSync(filePath, canvas.toBuffer('image/png'));
      generated.push(filePath);
    }
  }

  return generated;
}

export async function renderVideoMp4(
  timeline: CompiledTimeline,
  outMp4Path: string,
  audioPath?: string
): Promise<void> {
  registerRenderFonts();
  const absOut = path.resolve(outMp4Path);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });

  const canvas = createCanvas(RENDER_WIDTH, RENDER_HEIGHT);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;

  const posterDur = getPosterIntroDuration(timeline.manifest);
  let poster: PosterRenderOptions | null = null;
  if (posterDur > 0 && timeline.manifest.posterUrl) {
    const rel = timeline.manifest.posterUrl.replace(/^\/+/, '');
    const posterFile = path.join(process.cwd(), 'public', rel);
    if (fs.existsSync(posterFile)) {
      const img = await loadImage(posterFile);
      poster = {
        image: img as unknown as CanvasImageSource,
        width: img.width,
        height: img.height,
        durationSec: posterDur,
      };
    }
  }

  const effectivePosterDur = poster?.durationSec ?? 0;
  const totalDuration = timeline.duration + effectivePosterDur;

  const args = [
    '-y',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    `${RENDER_WIDTH}x${RENDER_HEIGHT}`,
    '-r',
    String(RENDER_FPS),
    '-i',
    '-',
    ...(audioPath
      ? [
          ...(effectivePosterDur > 0 ? ['-itsoffset', String(effectivePosterDur)] : []),
          '-i',
          audioPath,
        ]
      : []),
    '-c:v',
    'libx264',
    '-crf',
    '17',
    '-pix_fmt',
    'yuv420p',
    ...(audioPath ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
    '-movflags',
    '+faststart',
    absOut,
  ];

  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const exitPromise = new Promise<void>((resolve, reject) => {
    ff.on('error', (err) => reject(err));
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code ?? 'unknown'}`));
    });
  });

  const totalFrames = Math.ceil(totalDuration * RENDER_FPS);
  for (let i = 0; i < totalFrames; i++) {
    renderFrame(ctx, timeline, i / RENDER_FPS, RENDER_WIDTH, RENDER_HEIGHT, poster);
    const buf = canvas.data();
    const chunk = Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength);
    if (!ff.stdin.write(chunk)) {
      await new Promise<void>((resolve) => ff.stdin.once('drain', resolve));
    }
  }

  ff.stdin.end();
  await exitPromise;
}
