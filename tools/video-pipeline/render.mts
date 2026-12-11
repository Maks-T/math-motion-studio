// usage: npx tsx tools/video-pipeline/render.mts MANIFEST.json OUT.mp4 [AUDIO.wav]   |   ... still OUT.png SECONDS
// Note: Prefer `npm run msm -- ingest <id> <audio.wav> --write --render` for the standard lesson workflow.
import '../../src/subjects/register';
import fs from 'node:fs';
import { compileManifest } from '../../src/core/compiler';
import type { ScenarioManifest } from '../../src/core/dsl';
import { renderStillToFile, renderVideoMp4 } from '../msm/render';

async function main(): Promise<void> {
  const [, , src, out, a3, a4] = process.argv;
  if (!src || !out) {
    console.error(
      'usage: npx tsx tools/video-pipeline/render.mts MANIFEST.json OUT.mp4 [AUDIO.wav] | ... still OUT.png SECONDS'
    );
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(src, 'utf8')) as ScenarioManifest;
  const tl = compileManifest(manifest);
  console.log(
    'valid',
    tl.isValid,
    'duration',
    tl.duration,
    tl.validationIssues.map((i) => `${i.severity}: ${i.message}`).join(' | ')
  );

  if (a3 === 'still') {
    renderStillToFile(tl, Number(a4), out);
  } else {
    await renderVideoMp4(tl, out, a3);
  }
}

main();
