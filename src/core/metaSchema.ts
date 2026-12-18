import { z } from 'zod';
import type { ScenarioManifest, SubjectId } from './dsl';
import type { ThemeId } from '../themes';

export const LessonStatusSchema = z.enum(['draft', 'voiced', 'rendered', 'published']);
export type LessonStatus = z.infer<typeof LessonStatusSchema>;

export const LessonPublishSchema = z.object({
  tiktokUrl: z.string().nullable(),
  publishedAt: z.string().nullable(),
  caption: z.string().nullable(),
});

export const LessonMetaSchema = z.object({
  code: z.string().min(1),
  title: z.string().min(1),
  topic: z.string().min(1),
  expression: z.string().min(1),
  hook: z.string(),
  tags: z.array(z.string()),
  themeId: z.enum(['neon-lime', 'neon-mint', 'neon-blue']),
  status: LessonStatusSchema,
  audio: z.string().nullable(),
  video: z.string().nullable(),
  poster: z.string().nullable(),
  publish: LessonPublishSchema,
});

export type LessonMeta = z.infer<typeof LessonMetaSchema>;

export interface LessonDefinition {
  subject: SubjectId;
  module: string;
  slug: string;
  order: number;
  code: string;
  fileName: string;
  durationSec: number;
  meta: LessonMeta;
  manifest: ScenarioManifest;
}

export type MediaKind = 'voice' | 'video' | 'poster';

const MEDIA_EXT_BY_KIND: Record<MediaKind, readonly string[]> = {
  voice: ['wav', 'mp3', 'm4a', 'ogg'],
  video: ['mp4', 'mov', 'webm'],
  poster: ['png', 'jpg', 'jpeg', 'webp'],
};

export function canonicalMediaDir(subject: SubjectId, module: string, slug: string): string {
  return `lessons/${subject}/${module}/${slug}`;
}

export function canonicalMediaPath(
  subject: SubjectId,
  module: string,
  slug: string,
  kind: MediaKind,
  ext: string
): string {
  const cleanExt = ext.replace(/^\./, '').toLowerCase();
  return `${canonicalMediaDir(subject, module, slug)}/${slug}.${kind}.${cleanExt}`;
}

export function isCanonicalMediaPath(
  relPath: string,
  subject: SubjectId,
  module: string,
  slug: string,
  kind: MediaKind
): boolean {
  const dir = canonicalMediaDir(subject, module, slug);
  const prefix = `${dir}/${slug}.${kind}.`;
  if (!relPath.startsWith(prefix)) return false;
  const ext = relPath.slice(prefix.length).toLowerCase();
  return MEDIA_EXT_BY_KIND[kind].includes(ext);
}

/**
 * Derive media URLs for ScenarioManifest from LessonMeta.
 * If only video is attached (e.g. reference MP4 with baked audio), audioUrl falls back to video.
 */
export function resolveManifestMedia(meta: {
  audio: string | null;
  video: string | null;
  poster?: string | null;
}): {
  audioUrl?: string;
  referenceVideoUrl?: string;
  posterUrl?: string;
  posterDurationSec?: number;
} {
  const audioUrl = meta.audio
    ? `/${meta.audio}`
    : meta.video
    ? `/${meta.video}`
    : undefined;
  const referenceVideoUrl = meta.video ? `/${meta.video}` : undefined;
  const posterUrl = meta.poster ? `/${meta.poster}` : undefined;
  return {
    ...(audioUrl ? { audioUrl } : {}),
    ...(referenceVideoUrl ? { referenceVideoUrl } : {}),
    ...(posterUrl ? { posterUrl, posterDurationSec: 1.5 } : {}),
  };
}

export function resolveLessonThemeId(meta: LessonMeta): ThemeId {
  return meta.themeId;
}
