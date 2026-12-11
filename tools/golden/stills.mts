import '../../src/subjects/register';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import { compileManifest } from '../../src/core/compiler';
import { renderFrame } from '../../src/core/renderer';
import { SCRIPT_LIBRARY } from '../../src/catalog';

const WIDTH = 1080;
const HEIGHT = 1920;
const BASELINE_DIR = path.resolve(process.cwd(), 'out/stills-baseline');
const CURRENT_DIR = path.resolve(process.cwd(), 'out/stills-current');

function registerFonts(): void {
  const fontsDir =
    process.env.FONTS_DIR ?? path.join(process.cwd(), 'tools/video-pipeline/fonts');
  if (!fs.existsSync(fontsDir)) return;
  for (const file of fs.readdirSync(fontsDir)) {
    if (!file.endsWith('.ttf')) continue;
    const family = file.startsWith('PlusJakarta')
      ? 'Plus Jakarta Sans'
      : file.startsWith('Montserrat')
      ? 'Montserrat'
      : null;
    if (family) {
      GlobalFonts.registerFromPath(path.join(fontsDir, file), family);
    }
  }
}

interface SampleFrame {
  label: 'start' | 'mid' | 'end';
  timeSec: number;
}

function getSampleFrames(duration: number): SampleFrame[] {
  return [
    { label: 'start', timeSec: 0 },
    { label: 'mid', timeSec: duration / 2 },
    { label: 'end', timeSec: Math.max(0, duration - 0.05) },
  ];
}

function run(): void {
  const mode = process.argv[2];
  if (mode !== 'baseline' && mode !== 'compare') {
    console.error('Usage: npm run golden:stills -- <baseline|compare>');
    process.exit(1);
  }

  registerFonts();

  const outDir = mode === 'baseline' ? BASELINE_DIR : CURRENT_DIR;
  fs.mkdirSync(outDir, { recursive: true });

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;

  let totalFrames = 0;
  let okFrames = 0;
  let diffFrames = 0;

  for (const item of SCRIPT_LIBRARY) {
    const timeline = compileManifest(item.manifest);
    const frames = getSampleFrames(timeline.duration);

    for (const frame of frames) {
      totalFrames++;
      renderFrame(ctx, timeline, frame.timeSec, WIDTH, HEIGHT);
      const pngBuffer = canvas.toBuffer('image/png');
      const fileName = `${item.manifest.id}__${frame.label}.png`;
      const outPath = path.join(outDir, fileName);
      fs.writeFileSync(outPath, pngBuffer);

      if (mode === 'compare') {
        const baselinePath = path.join(BASELINE_DIR, fileName);
        if (!fs.existsSync(baselinePath)) {
          diffFrames++;
          console.log(`DIFF ${item.manifest.id} ${frame.label} (missing baseline)`);
          continue;
        }
        const baselineBuffer = fs.readFileSync(baselinePath);
        if (baselineBuffer.equals(pngBuffer)) {
          okFrames++;
          console.log(`OK ${item.manifest.id} ${frame.label}`);
        } else {
          diffFrames++;
          console.log(`DIFF ${item.manifest.id} ${frame.label}`);
        }
      }
    }
  }

  if (mode === 'baseline') {
    console.log(
      `Baseline generated: ${totalFrames} frames (${SCRIPT_LIBRARY.length} lessons × 3) in ${BASELINE_DIR}`
    );
    return;
  }

  console.log(
    `Golden stills compare: ${okFrames}/${totalFrames} OK, ${diffFrames} DIFF (${SCRIPT_LIBRARY.length} lessons × 3)`
  );
  if (diffFrames > 0) {
    process.exit(1);
  }
}

run();
