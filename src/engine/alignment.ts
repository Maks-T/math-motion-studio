import { ScenarioStep } from './dsl';

export interface SpeechSegment {
  startTime: number;
  endTime: number;
  energy: number;
}

export interface AlignedTimestampEntry {
  stepId: string;
  triggerWord: string;
  headline: string;
  startTime: number;
  endTime: number;
}

/**
 * Downsample mono/channel PCM audio samples into normalized peak buckets (0..1)
 * for fast Canvas waveform rendering.
 */
export function computeWaveformPeaks(
  samples: Float32Array,
  bucketCount: number = 220
): number[] {
  if (samples.length === 0 || bucketCount <= 0) return [];
  const blockSize = Math.max(1, Math.floor(samples.length / bucketCount));
  const peaks: number[] = [];
  let maxPeak = 0.0001;

  for (let i = 0; i < bucketCount; i++) {
    const start = i * blockSize;
    const end = Math.min(samples.length, start + blockSize);
    let peak = 0;
    for (let j = start; j < end; j++) {
      const abs = Math.abs(samples[j]);
      if (abs > peak) peak = abs;
    }
    peaks.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }

  return peaks.map((p) => Number((p / maxPeak).toFixed(4)));
}

/**
 * Lightweight Web Audio API Voice Activity Detection (VAD).
 * Splits an audio signal into voiced speech segments using RMS energy framing.
 */
export function detectSpeechSegments(
  samples: Float32Array,
  sampleRate: number,
  options?: {
    frameMs?: number;
    energyThreshold?: number;
    minSilenceSec?: number;
    minSpeechSec?: number;
  }
): SpeechSegment[] {
  if (samples.length === 0 || sampleRate <= 0) return [];

  const frameMs = options?.frameMs ?? 40;
  const frameSize = Math.max(1, Math.floor((sampleRate * frameMs) / 1000));
  const frameSec = frameSize / sampleRate;
  const minSilenceSec = options?.minSilenceSec ?? 0.24;
  const minSpeechSec = options?.minSpeechSec ?? 0.22;

  const rmsValues: number[] = [];
  let maxRms = 0.0001;

  for (let offset = 0; offset < samples.length; offset += frameSize) {
    const end = Math.min(samples.length, offset + frameSize);
    let sumSq = 0;
    for (let i = offset; i < end; i++) {
      sumSq += samples[i] * samples[i];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - offset));
    rmsValues.push(rms);
    if (rms > maxRms) maxRms = rms;
  }

  const threshold = (options?.energyThreshold ?? 0.11) * maxRms;
  const rawSegments: SpeechSegment[] = [];
  let inSpeech = false;
  let segStart = 0;
  let segEnergySum = 0;
  let segFrames = 0;

  for (let i = 0; i < rmsValues.length; i++) {
    const active = rmsValues[i] >= threshold;
    if (active && !inSpeech) {
      inSpeech = true;
      segStart = i * frameSec;
      segEnergySum = rmsValues[i];
      segFrames = 1;
    } else if (active && inSpeech) {
      segEnergySum += rmsValues[i];
      segFrames++;
    } else if (!active && inSpeech) {
      inSpeech = false;
      rawSegments.push({
        startTime: segStart,
        endTime: i * frameSec,
        energy: segEnergySum / Math.max(1, segFrames),
      });
    }
  }

  if (inSpeech) {
    rawSegments.push({
      startTime: segStart,
      endTime: samples.length / sampleRate,
      energy: segEnergySum / Math.max(1, segFrames),
    });
  }

  // Merge gaps shorter than minSilenceSec
  const merged: SpeechSegment[] = [];
  for (const seg of rawSegments) {
    const prev = merged[merged.length - 1];
    if (prev && seg.startTime - prev.endTime < minSilenceSec) {
      prev.endTime = seg.endTime;
      prev.energy = (prev.energy + seg.energy) / 2;
    } else {
      merged.push({ ...seg });
    }
  }

  return merged.filter((s) => s.endTime - s.startTime >= minSpeechSec);
}

/**
 * Forced Alignment helper: aligns scenario steps to actual audio duration and
 * VAD speech boundaries by snapping proportional phrase positions to nearby
 * voiced onset timestamps.
 */
export function alignStepsToAudio(
  steps: ScenarioStep[],
  audioDurationSec: number,
  speechSegments: SpeechSegment[]
): ScenarioStep[] {
  if (steps.length === 0 || audioDurationSec <= 0) return steps;

  // Weight each step by its spoken caption + triggerWord character length (fallback to existing duration)
  const weights = steps.map((s) => {
    const textLen = `${s.triggerWord} ${s.caption} ${s.captionAccent ?? ''}`.trim().length;
    const origDur = Math.max(0.8, s.endTime - s.startTime);
    return Math.max(12, textLen) * 0.5 + origDur * 14;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const boundaries: number[] = [0];
  let acc = 0;

  for (let i = 0; i < steps.length - 1; i++) {
    acc += weights[i];
    const targetTime = (acc / totalWeight) * audioDurationSec;

    // Snap to closest speech onset within ±1.2s if available
    let snapped = targetTime;
    let bestDist = 1.25;
    for (const seg of speechSegments) {
      const dist = Math.abs(seg.startTime - targetTime);
      if (dist < bestDist && seg.startTime > boundaries[boundaries.length - 1] + 0.45) {
        bestDist = dist;
        snapped = seg.startTime;
      }
    }

    const minAllowed = boundaries[boundaries.length - 1] + 0.45;
    const maxAllowed = audioDurationSec - (steps.length - 1 - i) * 0.45;
    const finalTime = Math.max(minAllowed, Math.min(maxAllowed, snapped));
    boundaries.push(Number(finalTime.toFixed(2)));
  }

  boundaries.push(Number(audioDurationSec.toFixed(2)));

  return steps.map((step, i) => ({
    ...step,
    startTime: boundaries[i],
    endTime: boundaries[i + 1],
  }));
}

/**
 * Generate a deterministic synthetic waveform preview when no real WAV/MP4 audio
 * is loaded yet, shaped around the step pacing so the timeline always feels alive.
 */
export function generateGuideWaveformPeaks(
  steps: ScenarioStep[],
  bucketCount: number = 200
): number[] {
  if (steps.length === 0) return new Array(bucketCount).fill(0.15);
  const duration = Math.max(1, ...steps.map((s) => s.endTime));
  const peaks: number[] = [];

  for (let i = 0; i < bucketCount; i++) {
    const t = (i / bucketCount) * duration;
    const stepIdx = steps.findIndex((s) => t >= s.startTime && t < s.endTime);
    const step = steps[stepIdx] ?? steps[steps.length - 1];
    const local = (t - step.startTime) / Math.max(0.2, step.endTime - step.startTime);
    // Natural speech cadence envelope: small pause near step edges, voiced formants in middle
    const edgePause = local < 0.06 || local > 0.92 ? 0.14 : 1;
    const syllable =
      0.38 +
      0.32 * Math.abs(Math.sin(t * 7.3 + (stepIdx + 1) * 1.7)) +
      0.22 * Math.abs(Math.cos(t * 13.9));
    peaks.push(Number(Math.min(0.95, Math.max(0.08, syllable * edgePause)).toFixed(3)));
  }

  return peaks;
}

/**
 * Build standard `timestamps.json` payload matching Stage 1 specification.
 */
export function buildTimestampsJson(steps: ScenarioStep[]): {
  generatedAt: string;
  entries: AlignedTimestampEntry[];
} {
  return {
    generatedAt: new Date().toISOString(),
    entries: steps.map((s) => ({
      stepId: s.id,
      triggerWord: s.triggerWord,
      headline: `${s.headlineWhite} ${s.headlineAccent}`.trim(),
      startTime: Number(s.startTime.toFixed(2)),
      endTime: Number(s.endTime.toFixed(2)),
    })),
  };
}
