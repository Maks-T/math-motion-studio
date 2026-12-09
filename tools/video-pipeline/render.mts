// usage: npx tsx tools/video-pipeline/render.mts MANIFEST.json OUT.mp4 [AUDIO.wav]   |   ... still OUT.png SECONDS
// needs: npm i -D @napi-rs/canvas tsx ; fonts: Montserrat installed in the system (or FONTS_DIR with *.ttf), Plus Jakarta Sans ttf in FONTS_DIR
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { compileManifest } from '../../src/engine/compiler';
import { renderFrame } from '../../src/engine/renderer';

const FONTS = process.env.FONTS_DIR ?? path.join(process.cwd(), 'tools/video-pipeline/fonts');
if (fs.existsSync(FONTS)) for (const f of fs.readdirSync(FONTS).filter((x) => x.endsWith('.ttf'))) {
  const family = f.startsWith('PlusJakarta') ? 'Plus Jakarta Sans' : f.startsWith('Montserrat') ? 'Montserrat' : null;
  if (family) GlobalFonts.registerFromPath(path.join(FONTS, f), family);
}
const [, , src, out, a3, a4] = process.argv;
const tl = compileManifest(JSON.parse(fs.readFileSync(src, 'utf8')));
console.log('valid', tl.isValid, 'duration', tl.duration, tl.validationIssues.map((i: any) => i.severity + ': ' + i.message).join(' | '));
const W = 1080, H = 1920, FPS = 30;
const canvas = createCanvas(W, H);
const ctx: any = canvas.getContext('2d');
if (a3 === 'still') {
  renderFrame(ctx, tl, Number(a4), W, H);
  fs.writeFileSync(out, canvas.toBuffer('image/png'));
} else {
  const audio = a3;
  const args = ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    ...(audio ? ['-i', audio] : []), '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p',
    ...(audio ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : []), '-movflags', '+faststart', out];
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.ceil(tl.duration * FPS);
  for (let i = 0; i < total; i++) {
    renderFrame(ctx, tl, i / FPS, W, H);
    const buf = canvas.data();
    if (!ff.stdin.write(Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
}
