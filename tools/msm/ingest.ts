import { execFileSync, spawnSync } from 'node:child_process';
import type { ScenarioStep } from '../../src/core/dsl';

export interface PauseInterval {
  start: number;
  end: number;
}

export interface StepTiming {
  id: string;
  startTime: number;
  endTime: number;
}

const VOWEL_RE = /[аеёиоуыэюяaeiouy]/gi;

export function countRussianVowels(text: string): number {
  const matches = text.match(VOWEL_RE);
  return Math.max(1, matches ? matches.length : 0);
}

export function parseSilencedetectOutput(stderr: string): PauseInterval[] {
  const pauses: PauseInterval[] = [];
  let currentStart: number | null = null;

  for (const line of stderr.split(/\r?\n/)) {
    const startMatch = line.match(/silence_start:\s*([\d.]+)/);
    if (startMatch) {
      currentStart = Number(startMatch[1]);
      continue;
    }
    const endMatch = line.match(/silence_end:\s*([\d.]+)/);
    if (endMatch && currentStart !== null) {
      const end = Number(endMatch[1]);
      if (Number.isFinite(currentStart) && Number.isFinite(end) && end > currentStart) {
        pauses.push({ start: currentStart, end });
      }
      currentStart = null;
    }
  }

  return pauses;
}

export function probeAudioDuration(audioPath: string): number {
  const stdout = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=nw=1:nk=1',
      audioPath,
    ],
    { encoding: 'utf8' }
  ).trim();
  const dur = Number(stdout);
  if (!Number.isFinite(dur) || dur <= 0) {
    throw new Error(`Не удалось определить длительность аудиофайла: ${audioPath}`);
  }
  return dur;
}

export function detectSilencePauses(
  audioPath: string,
  noiseDb = '-38dB',
  minDurSec = 0.12
): PauseInterval[] {
  const res = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-i',
      audioPath,
      '-af',
      `silencedetect=noise=${noiseDb}:d=${minDurSec}`,
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8' }
  );
  if (res.error) {
    throw res.error;
  }
  if (res.status !== 0) {
    throw new Error(`ffmpeg silencedetect завершился с кодом ${res.status ?? 'unknown'}: ${res.stderr}`);
  }
  return parseSilencedetectOutput(res.stderr ?? '');
}

export function parseManualOverrides(setFlags: string[]): Record<number, number> {
  const overrides: Record<number, number> = {};
  for (const raw of setFlags) {
    const m = raw.trim().match(/^(\d+)=([\d.]+)$/);
    if (!m) {
      throw new Error(
        `Некорректный формат --set "${raw}". Ожидается <номер_шага>=<секунды>, например --set 3=8.4`
      );
    }
    const stepNum = Number(m[1]);
    const sec = Number(m[2]);
    if (!Number.isInteger(stepNum) || stepNum < 1 || !Number.isFinite(sec) || sec < 0) {
      throw new Error(`Некорректное значение --set "${raw}".`);
    }
    overrides[stepNum] = sec;
  }
  return overrides;
}

export function estimateStepWeights(steps: ScenarioStep[], script: string): number[] {
  const paragraphs = script
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === steps.length && steps.length > 0) {
    return paragraphs.map((p) => countRussianVowels(p));
  }

  const durWeights = steps.map((s) => Math.max(0, s.endTime - s.startTime));
  const durTotal = durWeights.reduce((acc, v) => acc + v, 0);
  if (durTotal > 0) {
    return durWeights.map((v) => Math.max(0.2, v));
  }

  return steps.map(() => 1);
}

export function dpSelectPauses(
  expectedBounds: number[],
  candidates: PauseInterval[],
  distanceWeight = 1.0
): number[] {
  const n = expectedBounds.length;
  const m = candidates.length;
  if (n === 0 || m < n) return [];

  const mids = candidates.map((c) => (c.start + c.end) / 2);
  const durs = candidates.map((c) => c.end - c.start);

  const INF = 1e12;
  const dp: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(INF));
  const prev: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(-1));

  for (let j = 0; j < m; j++) {
    const diff = mids[j] - expectedBounds[0];
    const bonus = Math.min(durs[j], 0.8) * 18;
    dp[0][j] = diff * diff * distanceWeight - bonus;
  }

  for (let i = 1; i < n; i++) {
    for (let j = i; j < m; j++) {
      const diff = mids[j] - expectedBounds[i];
      const bonus = Math.min(durs[j], 0.8) * 18;
      const stepCost = diff * diff * distanceWeight - bonus;

      let bestPrevCost = INF;
      let bestK = -1;
      for (let k = i - 1; k < j; k++) {
        if (dp[i - 1][k] < bestPrevCost) {
          bestPrevCost = dp[i - 1][k];
          bestK = k;
        }
      }
      if (bestK !== -1) {
        dp[i][j] = bestPrevCost + stepCost;
        prev[i][j] = bestK;
      }
    }
  }

  let bestEnd = n - 1;
  for (let j = n; j < m; j++) {
    if (dp[n - 1][j] < dp[n - 1][bestEnd]) {
      bestEnd = j;
    }
  }

  const chosen = new Array<number>(n);
  let cur = bestEnd;
  for (let i = n - 1; i >= 0; i--) {
    chosen[i] = cur;
    cur = prev[i][cur];
  }
  return chosen;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function computeRetimedSteps(
  steps: ScenarioStep[],
  script: string,
  totalDuration: number,
  pauses: PauseInterval[],
  manualOverrides: Record<number, number> = {}
): StepTiming[] {
  const n = steps.length;
  if (n === 0) return [];

  const cleanTotal = round2(totalDuration);
  const starts: number[] = new Array<number>(n).fill(0);

  if (n > 1) {
    const weights = estimateStepWeights(steps, script);
    const totalW = weights.reduce((a, b) => a + b, 0);
    const usableEnd = Math.max(0.5, cleanTotal - 0.35);

    const expectedBounds: number[] = [];
    let acc = 0;
    for (let i = 0; i < n - 1; i++) {
      acc += weights[i];
      expectedBounds.push((usableEnd * acc) / totalW);
    }

    const interior = pauses.filter((p) => p.start > 0.3 && p.end < cleanTotal - 0.15);
    const longPauses = interior.filter((p) => p.end - p.start >= 0.3);

    const pool =
      longPauses.length >= expectedBounds.length
        ? longPauses
        : interior.length >= expectedBounds.length
          ? interior
          : [];

    if (pool.length >= expectedBounds.length) {
      const selected = dpSelectPauses(expectedBounds, pool, 1.0);
      for (let i = 0; i < selected.length; i++) {
        starts[i + 1] = Math.max(0.05, pool[selected[i]].end - 0.05);
      }
    } else {
      for (let i = 0; i < expectedBounds.length; i++) {
        starts[i + 1] = expectedBounds[i];
      }
    }
  }

  for (const [stepKey, sec] of Object.entries(manualOverrides)) {
    const idx = Number(stepKey) - 1;
    if (idx >= 0 && idx < n) {
      starts[idx] = Math.min(Math.max(0, sec), Math.max(0, cleanTotal - 0.1));
    }
  }

  starts[0] = manualOverrides[1] !== undefined ? round2(starts[0]) : 0;
  for (let i = 1; i < n; i++) {
    const minAllowed = round2(starts[i - 1] + 0.1);
    const maxAllowed = round2(Math.max(minAllowed, cleanTotal - (n - i) * 0.1));
    starts[i] = round2(Math.min(Math.max(starts[i], minAllowed), maxAllowed));
  }

  return steps.map((step, i) => ({
    id: step.id,
    startTime: round2(starts[i]),
    endTime: i + 1 < n ? round2(starts[i + 1]) : cleanTotal,
  }));
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function applyStepTimingsToLessonSource(
  source: string,
  timings: StepTiming[]
): string {
  let updated = source;

  for (const timing of timings) {
    const idPat = escapeRegExp(timing.id);
    const blockRe = new RegExp(
      `(id:\\s*['"]${idPat}['"],[\\s\\S]*?startTime:\\s*)([-\\d.]+)(,[\\s\\S]*?endTime:\\s*)([-\\d.]+)`,
      'm'
    );
    if (!blockRe.test(updated)) {
      throw new Error(
        `Не удалось найти шаг "${timing.id}" с полями startTime/endTime в lesson.ts`
      );
    }
    updated = updated.replace(
      blockRe,
      `$1${timing.startTime.toFixed(2)}$3${timing.endTime.toFixed(2)}`
    );
  }

  if (timings.length > 0) {
    const finalDur = timings[timings.length - 1].endTime;
    updated = updated.replace(
      /(durationSec:\s*)([-\d.]+)/,
      `$1${finalDur.toFixed(2)}`
    );
  }

  return updated;
}
