import { ScenarioManifest } from './dsl';

export interface StoredManifestEnvelope {
  version: 3;
  manifest: ScenarioManifest;
  catalogFingerprint: string | null;
}

/**
 * Deterministic lightweight fingerprint of a built-in catalog manifest.
 * Used to detect when a repository lesson has been updated (e.g., audio
 * attached, step timings re-synced, or copy edited) so stale browser caches
 * are refreshed automatically while still preserving user edits on unchanged
 * lessons or custom scenarios.
 */
export function computeManifestFingerprint(manifest: ScenarioManifest): string {
  const canonical = JSON.stringify({
    id: manifest.id,
    title: manifest.title,
    baseExpression: manifest.baseExpression,
    audioUrl: manifest.audioUrl ?? null,
    referenceVideoUrl: manifest.referenceVideoUrl ?? null,
    posterUrl: manifest.posterUrl ?? null,
    posterDurationSec: manifest.posterDurationSec ?? null,
    script: manifest.script,
    steps: manifest.steps,
  });

  // FNV-1a 32-bit hash encoded in base36 (fast, zero deps, deterministic)
  let hash = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${canonical.length.toString(36)}_${(hash >>> 0).toString(36)}`;
}

export function serializeStoredManifest(
  manifest: ScenarioManifest,
  catalogManifests: readonly ScenarioManifest[]
): string {
  const catalogMatch = catalogManifests.find((item) => item.id === manifest.id);
  const envelope: StoredManifestEnvelope = {
    version: 3,
    manifest,
    catalogFingerprint: catalogMatch
      ? computeManifestFingerprint(catalogMatch)
      : null,
  };
  return JSON.stringify(envelope);
}

function isValidManifest(candidate: unknown): candidate is ScenarioManifest {
  if (!candidate || typeof candidate !== 'object') return false;
  const m = candidate as Partial<ScenarioManifest>;
  return Boolean(m.id && Array.isArray(m.steps) && m.steps.length > 0);
}

/**
 * Resolves the initial manifest from a raw localStorage JSON string,
 * automatically upgrading stale cached versions of built-in catalog lessons.
 */
export function resolveStoredManifest(
  rawJson: string | null,
  catalogManifests: readonly ScenarioManifest[],
  fallback: ScenarioManifest
): ScenarioManifest {
  if (!rawJson) return fallback;

  try {
    const parsed: unknown = JSON.parse(rawJson);

    // Envelope v3 format
    if (
      parsed &&
      typeof parsed === 'object' &&
      (parsed as Partial<StoredManifestEnvelope>).version === 3 &&
      isValidManifest((parsed as Partial<StoredManifestEnvelope>).manifest)
    ) {
      const env = parsed as StoredManifestEnvelope;
      const catalogMatch = catalogManifests.find(
        (item) => item.id === env.manifest.id
      );
      if (catalogMatch) {
        const currentFp = computeManifestFingerprint(catalogMatch);
        if (env.catalogFingerprint !== currentFp) {
          return catalogMatch;
        }
      }
      return env.manifest;
    }

    // Legacy v2 format (raw ScenarioManifest without catalog fingerprint)
    if (isValidManifest(parsed)) {
      const catalogMatch = catalogManifests.find((item) => item.id === parsed.id);
      if (catalogMatch) {
        // Always refresh built-in catalog lessons from legacy cache so newly
        // ingested audio / updated timings appear immediately.
        return catalogMatch;
      }
      return parsed;
    }
  } catch {
    // Ignore malformed JSON
  }

  return fallback;
}
