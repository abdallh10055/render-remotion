#!/usr/bin/env node
/**
 * Validates one or all standardized video packages inside src/videos/<slug>/
 * Used both locally and inside .github/workflows/render-video.yml before rendering.
 */

import fs from 'node:fs';
import path from 'node:path';

const VIDEOS_DIR = path.resolve(process.cwd(), 'src/videos');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const REQUIRED_FILES = [
  'video.manifest.json',
  'timeline.data.ts',
  'VideoComposition.tsx',
];

const targetIdOrSlug = process.argv[2] || '';

function validateDir(dirPath) {
  const slug = path.basename(dirPath);
  const errors = [];
  const warnings = [];

  for (const file of REQUIRED_FILES) {
    if (!fs.existsSync(path.join(dirPath, file))) {
      errors.push(`[${slug}] Missing required file: ${file}`);
    }
  }

  const manifestPath = path.join(dirPath, 'video.manifest.json');
  let manifest = null;
  if (fs.existsSync(manifestPath)) {
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (!manifest.id || !/^[A-Za-z0-9-]+$/.test(manifest.id)) {
        errors.push(`[${slug}] Invalid manifest.id: "${manifest.id}"`);
      }
      if (!manifest.fps || typeof manifest.fps !== 'number') {
        errors.push(`[${slug}] Invalid manifest.fps`);
      }
      if (!manifest.width || !manifest.height) {
        errors.push(`[${slug}] Missing manifest.width or manifest.height`);
      }
      if (!manifest.durationInFrames || manifest.durationInFrames <= 0) {
        errors.push(`[${slug}] Invalid manifest.durationInFrames`);
      }
      if (manifest.audioPath) {
        const audioFull = path.join(PUBLIC_DIR, manifest.audioPath);
        if (!fs.existsSync(audioFull)) {
          warnings.push(`[${slug}] Audio file not found at public/${manifest.audioPath}`);
        }
      }
    } catch (err) {
      errors.push(`[${slug}] Invalid JSON in video.manifest.json: ${err.message}`);
    }
  }

  const compPath = path.join(dirPath, 'VideoComposition.tsx');
  if (fs.existsSync(compPath)) {
    const code = fs.readFileSync(compPath, 'utf8');
    if (!code.includes('VideoComposition')) {
      errors.push(`[${slug}] VideoComposition.tsx must export VideoComposition`);
    }
    if (code.includes('backdropFilter') || code.includes('backdrop-filter')) {
      warnings.push(`[${slug}] Detected backdropFilter in VideoComposition.tsx (slows down GitHub Actions CPU rendering).`);
    }
  }

  return { slug, manifest, errors, warnings };
}

const entries = fs.readdirSync(VIDEOS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => path.join(VIDEOS_DIR, d.name));

if (entries.length === 0) {
  console.error('No video packages found in src/videos/');
  process.exit(1);
}

let hasFailure = false;
let matched = false;

for (const dir of entries) {
  const res = validateDir(dir);
  const matchesTarget =
    !targetIdOrSlug ||
    res.slug === targetIdOrSlug ||
    res.manifest?.id === targetIdOrSlug;

  if (!matchesTarget) continue;
  matched = true;

  for (const w of res.warnings) {
    console.warn(`WARN: ${w}`);
  }
  for (const e of res.errors) {
    console.error(`ERROR: ${e}`);
    hasFailure = true;
  }

  if (res.errors.length === 0) {
    console.log(
      `OK: ${res.slug} (id=${res.manifest.id}, ${res.manifest.width}x${res.manifest.height}@${res.manifest.fps}fps, ${res.manifest.durationInFrames} frames)`
    );
  }
}

if (targetIdOrSlug && !matched) {
  console.error(`ERROR: Video package "${targetIdOrSlug}" not found in src/videos/`);
  process.exit(1);
}

if (hasFailure) {
  process.exit(1);
}
