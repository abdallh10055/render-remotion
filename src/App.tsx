import React, { useMemo, useRef, useState } from 'react';
import { Player, PlayerRef } from '@remotion/player';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode,
  FileJson,
  Film,
  FolderGit2,
  Layers,
  Play,
  SkipForward,
  Sparkles,
  Terminal,
  Upload,
} from 'lucide-react';
import { VIDEO_PACKAGES } from './videos/registry';
import {
  REQUIRED_VIDEO_FILES,
  VideoManifest,
  validateVideoManifest,
} from './videos/types';
import {
  INTRO_SEGMENT,
  OUTRO_SEGMENT,
  QUESTIONS_DATA,
  secToFrame,
} from './remotion/data/questionsData';

import exampleManifestRaw from './videos/network-security-example/video.manifest.json?raw';
import exampleTimelineRaw from './videos/network-security-example/timeline.data.ts?raw';
import exampleCompositionRaw from './videos/network-security-example/VideoComposition.tsx?raw';
import aiSkillRaw from '../skills/remotion-github-video-generator/SKILL.md?raw';

type StudioTab = 'preview' | 'actions' | 'skill';
type ExampleFileKey = 'video.manifest.json' | 'timeline.data.ts' | 'VideoComposition.tsx';

interface UploadedPackageState {
  files: Record<string, string>;
  parsedManifest: VideoManifest | null;
  errors: string[];
  warnings: string[];
}

const formatTime = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const EXAMPLE_FILES: Record<ExampleFileKey, string> = {
  'video.manifest.json': exampleManifestRaw,
  'timeline.data.ts': exampleTimelineRaw,
  'VideoComposition.tsx': exampleCompositionRaw,
};

export default function App() {
  const playerRef = useRef<PlayerRef>(null);

  const [activeTab, setActiveTab] = useState<StudioTab>('preview');
  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    VIDEO_PACKAGES[0].manifest.id
  );
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [activeSegmentId, setActiveSegmentId] = useState<string>('intro');

  // GitHub Actions & Package Uploader State
  const [repoSlug, setRepoSlug] = useState<string>('username/remotion-github-studio');
  const [activeExampleFile, setActiveExampleFile] =
    useState<ExampleFileKey>('video.manifest.json');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [uploadedPkg, setUploadedPkg] = useState<UploadedPackageState | null>(null);

  const activePackage = useMemo(
    () =>
      VIDEO_PACKAGES.find((p) => p.manifest.id === selectedPkgId) ??
      VIDEO_PACKAGES[0],
    [selectedPkgId]
  );

  const sections = useMemo(() => {
    const seen = new Map<string, string>();
    for (const q of QUESTIONS_DATA) {
      if (!seen.has(q.sectionId)) {
        seen.set(q.sectionId, q.sectionLabel);
      }
    }
    return Array.from(seen.entries()).map(([id, label]) => ({ id, label }));
  }, []);

  const filteredQuestions = useMemo(() => {
    if (selectedSection === 'all') return QUESTIONS_DATA;
    return QUESTIONS_DATA.filter((q) => q.sectionId === selectedSection);
  }, [selectedSection]);

  const jumpTo = (sec: number, id: string) => {
    setActiveSegmentId(id);
    if (playerRef.current) {
      playerRef.current.seekTo(secToFrame(sec));
      playerRef.current.play();
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const filesMap: Record<string, string> = {};
    for (const file of Array.from(fileList)) {
      filesMap[file.name] = await file.text();
    }

    const errors: string[] = [];
    const warnings: string[] = [];
    let parsedManifest: VideoManifest | null = null;

    for (const reqFile of REQUIRED_VIDEO_FILES) {
      if (!filesMap[reqFile]) {
        errors.push(`الملف المطلوب مفقود: ${reqFile}`);
      }
    }

    if (filesMap['video.manifest.json']) {
      try {
        const raw = JSON.parse(filesMap['video.manifest.json']);
        const res = validateVideoManifest(raw);
        errors.push(...res.errors);
        warnings.push(...res.warnings);
        if (res.valid) {
          parsedManifest = raw as VideoManifest;
        }
      } catch (e) {
        errors.push(
          `خطأ في صيغة JSON داخل video.manifest.json: ${
            e instanceof Error ? e.message : String(e)
          }`
        );
      }
    }

    if (filesMap['timeline.data.ts']) {
      if (!filesMap['timeline.data.ts'].includes('TIMELINE_DATA')) {
        errors.push('الملف timeline.data.ts يجب أن يصدّر TIMELINE_DATA.');
      }
    }

    if (filesMap['VideoComposition.tsx']) {
      const comp = filesMap['VideoComposition.tsx'];
      if (!comp.includes('VideoComposition')) {
        errors.push('الملف VideoComposition.tsx يجب أن يصدّر VideoComposition.');
      }
      if (comp.includes('backdropFilter') || comp.includes('backdrop-filter')) {
        warnings.push(
          'تم اكتشاف backdropFilter داخل VideoComposition.tsx؛ يوصى بإزالته لتسريع الرندرة على GitHub Actions.'
        );
      }
    }

    setUploadedPkg({
      files: filesMap,
      parsedManifest,
      errors,
      warnings,
    });
  };

  const targetVideoId =
    uploadedPkg?.parsedManifest?.id ?? activePackage.manifest.id;
  const targetSlug =
    uploadedPkg?.parsedManifest?.slug ?? activePackage.manifest.slug;

  const ghDispatchCmd = `gh workflow run render-video.yml -R ${repoSlug} -f video_id=${targetVideoId} -f crf=20 -f image_format=jpeg`;
  const gitPushCmd = `mkdir -p src/videos/${targetSlug} public/videos/${targetSlug}\n# ضع الملفات الثلاثة داخل src/videos/${targetSlug}/ وسجّلها في src/videos/registry.ts\ngit add src/videos/${targetSlug} src/videos/registry.ts public/videos/${targetSlug}\ngit commit -m "feat(video): add ${targetSlug}"\ngit push origin main`;

  const actionsBaseUrl = `https://github.com/${repoSlug}/actions`;
  const renderWorkflowUrl = `${actionsBaseUrl}/workflows/render-video.yml`;
  const deployWorkflowUrl = `${actionsBaseUrl}/workflows/deploy-studio.yml`;

  return (
    <div dir="rtl" className="min-h-screen bg-[#05070e] text-slate-100">
      {/* Top Studio Header */}
      <header className="border-b border-slate-800/80 bg-[#080c18]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/35 bg-sky-500/15 text-sky-400">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white">
                استوديو Remotion السحابي — GitHub Actions
              </h1>
              <p className="text-xs font-semibold text-slate-400">
                منصة تشغيل ورندرة الفيديوهات داخل GitHub • عقد موحّد من 3 ملفات برمجية
              </p>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <nav className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition ${
                activeTab === 'preview'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              <Play className="h-3.5 w-3.5" />
              <span>المعاينة والمثال الأول</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('actions')}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition ${
                activeTab === 'actions'
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              <FolderGit2 className="h-3.5 w-3.5" />
              <span>رفع الملفات ورندرة GitHub Actions</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('skill')}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition ${
                activeTab === 'skill'
                  ? 'border-violet-400 bg-violet-500/20 text-violet-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>مهارة الذكاء الاصطناعي (SKILL.md)</span>
            </button>
          </nav>
        </div>
      </header>

      {/* ============================================================ */}
      {/* TAB 1: LIVE PREVIEW & FIRST EXAMPLE                          */}
      {/* ============================================================ */}
      {activeTab === 'preview' && (
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-6 py-6 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-8">
            {/* Active Package Selector Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0a1020] px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 text-[11px] font-extrabold text-emerald-300">
                  المثال الأول المُسجّل
                </span>
                <select
                  value={selectedPkgId}
                  onChange={(e) => setSelectedPkgId(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-[#05070e] px-3 py-1.5 text-xs font-bold text-slate-100 outline-none focus:border-sky-500"
                >
                  {VIDEO_PACKAGES.map((pkg) => (
                    <option key={pkg.manifest.id} value={pkg.manifest.id}>
                      {pkg.manifest.title} ({pkg.manifest.id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-slate-400" dir="ltr">
                <span>{activePackage.manifest.width}x{activePackage.manifest.height}</span>
                <span>•</span>
                <span>{activePackage.manifest.fps}fps</span>
                <span>•</span>
                <span>{activePackage.manifest.durationInFrames} frames</span>
              </div>
            </div>

            {/* Remotion Live Player (must be dir="ltr" so @remotion/player marginLeft scale math works accurately) */}
            <div
              dir="ltr"
              className="overflow-hidden rounded-2xl border border-slate-800 bg-black shadow-2xl"
            >
              <Player
                ref={playerRef}
                component={activePackage.component}
                durationInFrames={activePackage.manifest.durationInFrames}
                fps={activePackage.manifest.fps}
                compositionWidth={activePackage.manifest.width}
                compositionHeight={activePackage.manifest.height}
                style={{ width: '100%' }}
                controls
                clickToPlay
                acknowledgeRemotionLicense
              />
            </div>

            {/* Quick Jump Controls + Render Command */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0a1020] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => jumpTo(INTRO_SEGMENT.startSec, 'intro')}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    activeSegmentId === 'intro'
                      ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  المقدمة (00:00)
                </button>
                <button
                  type="button"
                  onClick={() => jumpTo(OUTRO_SEGMENT.startSec, 'outro')}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    activeSegmentId === 'outro'
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  الخاتمة (24:46)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('actions')}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-500"
              >
                <FolderGit2 className="h-3.5 w-3.5" />
                <span>رندرة عبر GitHub Actions</span>
              </button>
            </div>
          </div>

          {/* Right Sidebar: 40-Question Timeline */}
          <aside className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-[#0a1020] p-4 lg:col-span-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Layers className="h-4 w-4 text-sky-400" />
                <span>جدول مزامنة المثال الأول (40 سؤالاً)</span>
              </div>
              <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                25:00
              </span>
            </div>

            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#05070e] px-3 py-2 text-xs font-bold text-slate-200 outline-none focus:border-sky-500"
            >
              <option value="all">كل الأقسام (40 سؤالاً)</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>

            <div className="flex max-h-[560px] flex-col gap-2 overflow-y-auto pl-1">
              {filteredQuestions.map((q) => {
                const isSelected = activeSegmentId === q.id;
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-3 transition ${
                      isSelected
                        ? 'border-sky-500/60 bg-sky-500/10'
                        : 'border-slate-800 bg-[#05070e]/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-800 font-mono text-xs font-bold text-sky-300">
                          {q.index}
                        </span>
                        <span className="text-xs font-extrabold text-slate-100">
                          {q.questionLabel}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            q.kind === 'mcq'
                              ? 'bg-indigo-500/20 text-indigo-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {q.kind === 'mcq' ? `اختيار (${q.correctChoice})` : 'مقالي'}
                        </span>
                      </div>
                      <span dir="ltr" className="font-mono text-[11px] text-slate-400">
                        {formatTime(q.startSec)} → {formatTime(q.endSec)}
                      </span>
                    </div>

                    <div className="mt-1.5 text-[11px] font-semibold text-slate-400">
                      {q.sectionLabel} • {q.subLabel}
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => jumpTo(q.startSec, q.id)}
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-sky-600 hover:text-white"
                      >
                        <Play className="h-3 w-3" />
                        <span>بداية السؤال</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpTo(q.revealSec, q.id)}
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <SkipForward className="h-3 w-3" />
                        <span>لحظة الإجابة ({formatTime(q.revealSec)})</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: PACKAGE UPLOADER, EXAMPLE 1 FILES & GITHUB ACTIONS    */}
      {/* ============================================================ */}
      {activeTab === 'actions' && (
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-6">
          {/* Top Row: Uploader + GitHub Actions Dispatcher */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Upload & Contract Validator */}
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-[#0a1020] p-5 lg:col-span-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-base font-extrabold text-white">
                  <Upload className="h-5 w-5 text-sky-400" />
                  <span>فحص ورفع ملفات الفيديو (العقد القياسي: 3 ملفات)</span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-400">
                اختر الملفات الثلاثة الناتجة عن الذكاء الاصطناعي للتحقق من توافقها الفوري مع محرك الرندرة في GitHub Actions قبل الدفع والإنشاء:
              </p>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-700 bg-[#05070e] p-6 text-center transition hover:border-sky-500/60">
                <Upload className="h-7 w-7 text-sky-400" />
                <span className="text-sm font-extrabold text-slate-200">
                  اضغط لاختيار الملفات الثلاثة معاً
                </span>
                <span dir="ltr" className="font-mono text-xs text-slate-400">
                  video.manifest.json + timeline.data.ts + VideoComposition.tsx
                </span>
                <input
                  type="file"
                  multiple
                  accept=".json,.ts,.tsx"
                  className="hidden"
                  onChange={(e) => handleUploadFiles(e.target.files)}
                />
              </label>

              {/* Validation Output */}
              {uploadedPkg ? (
                <div className="flex flex-col gap-2.5 rounded-xl border border-slate-800 bg-[#05070e] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-200">
                      نتيجة فحص الحزمة:
                    </span>
                    {uploadedPkg.errors.length === 0 ? (
                      <span className="flex items-center gap-1 rounded-md bg-emerald-500/20 px-2.5 py-1 text-xs font-extrabold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        متوافق 100% مع GitHub Actions
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 rounded-md bg-rose-500/20 px-2.5 py-1 text-xs font-extrabold text-rose-300">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        يحتوي على {uploadedPkg.errors.length} أخطاء
                      </span>
                    )}
                  </div>

                  {uploadedPkg.parsedManifest && (
                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-900/70 p-2.5 text-xs">
                      <div>
                        <span className="text-slate-400">ID: </span>
                        <span className="font-mono font-bold text-sky-300">
                          {uploadedPkg.parsedManifest.id}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Slug: </span>
                        <span className="font-mono font-bold text-slate-200">
                          {uploadedPkg.parsedManifest.slug}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">الأبعاد: </span>
                        <span className="font-mono text-slate-200">
                          {uploadedPkg.parsedManifest.width}×
                          {uploadedPkg.parsedManifest.height}@
                          {uploadedPkg.parsedManifest.fps}fps
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">الإطارات: </span>
                        <span className="font-mono text-slate-200">
                          {uploadedPkg.parsedManifest.durationInFrames}
                        </span>
                      </div>
                    </div>
                  )}

                  {uploadedPkg.errors.map((err, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300"
                    >
                      ✗ {err}
                    </div>
                  ))}
                  {uploadedPkg.warnings.map((warn, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300"
                    >
                      ⚠ {warn}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {REQUIRED_VIDEO_FILES.map((f) => (
                    <div
                      key={f}
                      dir="ltr"
                      className="rounded-lg border border-slate-800 bg-[#05070e] px-2.5 py-2 text-center font-mono text-[11px] font-bold text-slate-300"
                    >
                      {f}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* GitHub Actions Control Card */}
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-[#0a1020] p-5 lg:col-span-6">
              <div className="flex items-center gap-2 text-base font-extrabold text-white">
                <FolderGit2 className="h-5 w-5 text-emerald-400" />
                <span>تشغيل الموقع والرندرة عبر GitHub Actions</span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-400">
                  اسم المستودع على GitHub (owner/repo):
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={repoSlug}
                  onChange={(e) => setRepoSlug(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#05070e] px-3.5 py-2 font-mono text-xs text-sky-300 outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <a
                  href={deployWorkflowUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-xs font-extrabold text-sky-300 hover:bg-sky-500/20"
                >
                  <div>
                    <div>1. تشغيل الموقع (GitHub Pages)</div>
                    <div dir="ltr" className="mt-0.5 font-mono text-[10px] text-sky-400/80">
                      deploy-studio.yml
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4" />
                </a>

                <a
                  href={renderWorkflowUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-extrabold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <div>
                    <div>2. رندرة الفيديو (MP4 Artifact)</div>
                    <div dir="ltr" className="mt-0.5 font-mono text-[10px] text-emerald-400/80">
                      render-video.yml
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>

              {/* CLI Dispatch Command */}
              <div className="rounded-xl border border-slate-800 bg-[#05070e] p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                    <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                    تشغيل الرندرة من سطر الأوامر (GitHub CLI):
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('gh', ghDispatchCmd)}
                    className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-emerald-500/50"
                  >
                    {copiedKey === 'gh' ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>نسخ</span>
                      </>
                    )}
                  </button>
                </div>
                <pre dir="ltr" className="overflow-x-auto font-mono text-[11px] text-emerald-300">
                  {ghDispatchCmd}
                </pre>
              </div>

              {/* Git Push Steps */}
              <div className="rounded-xl border border-slate-800 bg-[#05070e] p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">
                    رفع فيديو جديد وتشغيل الرندرة تلقائياً عند الـ Push:
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('git', gitPushCmd)}
                    className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-sky-500/50"
                  >
                    {copiedKey === 'git' ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>نسخ</span>
                      </>
                    )}
                  </button>
                </div>
                <pre dir="ltr" className="overflow-x-auto font-mono text-[11px] text-slate-300">
                  {gitPushCmd}
                </pre>
              </div>
            </div>
          </div>

          {/* Bottom Row: Inspect & Download First Example Files */}
          <div className="rounded-2xl border border-slate-800 bg-[#0a1020] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-base font-extrabold text-white">
                <Code2 className="h-5 w-5 text-sky-400" />
                <span>ملفات الكود للمثال الأول (src/videos/network-security-example/)</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(Object.keys(EXAMPLE_FILES) as ExampleFileKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    dir="ltr"
                    onClick={() => setActiveExampleFile(key)}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition ${
                      activeExampleFile === key
                        ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {key.endsWith('.json') ? (
                      <FileJson className="h-3.5 w-3.5" />
                    ) : (
                      <FileCode className="h-3.5 w-3.5" />
                    )}
                    <span>{key}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#05070e]">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
                <span dir="ltr" className="font-mono text-xs font-bold text-slate-400">
                  src/videos/network-security-example/{activeExampleFile}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(activeExampleFile, EXAMPLE_FILES[activeExampleFile])
                    }
                    className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-bold text-slate-200 hover:border-sky-500/50"
                  >
                    {copiedKey === activeExampleFile ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>نسخ الكود</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(activeExampleFile, EXAMPLE_FILES[activeExampleFile])
                    }
                    className="flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1 text-xs font-bold text-white hover:bg-sky-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>تنزيل الملف</span>
                  </button>
                </div>
              </div>
              <pre
                dir="ltr"
                className="max-h-[420px] overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200"
              >
                {EXAMPLE_FILES[activeExampleFile]}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: AI SKILL (SKILL.md) VIEWER & EXPORTER                 */}
      {/* ============================================================ */}
      {activeTab === 'skill' && (
        <div className="mx-auto flex max-w-[1160px] flex-col gap-5 px-6 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-500/30 bg-[#0a1020] p-5">
            <div>
              <div className="flex items-center gap-2 text-base font-extrabold text-white">
                <Sparkles className="h-5 w-5 text-violet-400" />
                <span>مهارة الذكاء الاصطناعي: remotion-github-video-generator</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                انسخ هذه المهارة (SKILL.md) أو نزّلها وأعطها لأي نموذج ذكاء اصطناعي ليكتب لك أي فيديو جديد بنفس عدد الملفات (3 ملفات برمجية + مجلد وسائط) وبالتوافق التام مع هذا الموقع وGitHub Actions.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyText('skill', aiSkillRaw)}
                className="flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/15 px-4 py-2 text-xs font-extrabold text-violet-200 hover:bg-violet-500/25"
              >
                {copiedKey === 'skill' ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span>تم نسخ المهارة</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>نسخ SKILL.md</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => downloadFile('SKILL.md', aiSkillRaw)}
                className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-violet-500"
              >
                <Download className="h-4 w-4" />
                <span>تنزيل SKILL.md</span>
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#05070e]">
            <div className="border-b border-slate-800 bg-[#080c18] px-4 py-2.5 font-mono text-xs font-bold text-slate-400" dir="ltr">
              skills/remotion-github-video-generator/SKILL.md
            </div>
            <pre
              dir="ltr"
              className="max-h-[680px] overflow-auto p-5 font-mono text-xs leading-relaxed text-slate-200"
            >
              {aiSkillRaw}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
