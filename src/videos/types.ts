import React from 'react';

export interface VideoManifest {
  /** Remotion Composition ID (alphanumeric & hyphens only, e.g. "NetworkSecurityAssessment") */
  id: string;
  /** Folder slug inside src/videos/<slug>/ */
  slug: string;
  /** Human-readable video title */
  title: string;
  /** Short description for studio & YouTube metadata */
  description: string;
  /** Frames per second (recommended: 30) */
  fps: number;
  /** Video width in pixels (1920 for 1080p) */
  width: number;
  /** Video height in pixels (1080 for 1080p) */
  height: number;
  /** Total duration in frames (seconds * fps) */
  durationInFrames: number;
  /** Path to master audio inside public/ (e.g. "videos/my-video/voiceover.mp3") */
  audioPath: string;
  /** Optional category or grade level tag */
  category?: string;
}

export interface VideoPackage {
  manifest: VideoManifest;
  component: React.FC;
}

export interface PackageValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export const REQUIRED_VIDEO_FILES = [
  'video.manifest.json',
  'timeline.data.ts',
  'VideoComposition.tsx',
] as const;

export function validateVideoManifest(raw: unknown): PackageValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['الملف video.manifest.json يجب أن يكون كائن JSON صالح.'], warnings };
  }

  const m = raw as Record<string, unknown>;

  if (typeof m.id !== 'string' || !/^[A-Za-z0-9-]+$/.test(m.id)) {
    errors.push('الحقل "id" مطلوب ويجب أن يحتوي على حروف إنجليزية أو أرقام أو شرطات فقط (بدون مسافات).');
  }
  if (typeof m.slug !== 'string' || !/^[a-z0-9-]+$/.test(m.slug)) {
    errors.push('الحقل "slug" مطلوب ويجب أن يكون بصيغة kebab-case (حروف صغيرة وأرقام وشرطات).');
  }
  if (typeof m.title !== 'string' || m.title.trim().length === 0) {
    errors.push('الحقل "title" مطلوب.');
  }
  if (typeof m.fps !== 'number' || m.fps <= 0 || m.fps > 60) {
    errors.push('الحقل "fps" يجب أن يكون رقماً موجباً (يفضل 30).');
  }
  if (typeof m.width !== 'number' || typeof m.height !== 'number' || m.width < 640 || m.height < 360) {
    errors.push('الحقلان "width" و "height" مطلوبان بأبعاد صالحة (مثل 1920×1080).');
  }
  if (typeof m.durationInFrames !== 'number' || m.durationInFrames <= 0) {
    errors.push('الحقل "durationInFrames" يجب أن يكون عدداً موجباً.');
  }
  if (typeof m.audioPath !== 'string' || m.audioPath.trim().length === 0) {
    warnings.push('يفضل تحديد "audioPath" لربط الملف الصوتي داخل مجلد public/.');
  }

  if (m.fps === 60) {
    warnings.push('استخدام 60fps يضاعف وقت الرندرة على GitHub Actions؛ يوصى بـ 30fps للفيديوهات الطويلة.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
