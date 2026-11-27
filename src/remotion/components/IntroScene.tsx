import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { INTRO_SEGMENT } from '../data/questionsData';

const LAYERS = [
  { label: 'مدخل الشبكة', tech: 'Firewall', color: '#38bdf8' },
  { label: 'مسار الاتصال', tech: 'VPN', color: '#818cf8' },
  { label: 'عزل الخوادم', tech: 'DMZ', color: '#f59e0b' },
  { label: 'الأجهزة الطرفية', tech: 'Endpoint Security', color: '#10b981' },
];

export const IntroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enterSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120, mass: 0.8 },
  });

  const exitOpacity = interpolate(
    frame,
    [durationInFrames - 15, durationInFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const translateY = interpolate(enterSpring, [0, 1], [14, 0]);
  const baseOpacity = interpolate(enterSpring, [0, 1], [0.92, 1]) * exitOpacity;

  return (
    <div
      dir="rtl"
      style={{
        width: '100%',
        maxWidth: 1440,
        opacity: baseOpacity,
        transform: `translate3d(0, ${translateY}px, 0)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 28,
      }}
    >
      <div
        style={{
          padding: '8px 22px',
          borderRadius: 10,
          backgroundColor: 'rgba(14, 165, 233, 0.14)',
          border: '1px solid rgba(56, 189, 248, 0.4)',
          color: '#38bdf8',
          fontSize: 22,
          fontWeight: 700,
        }}
      >
        {INTRO_SEGMENT.unitTitle}
      </div>

      <h1
        style={{
          margin: 0,
          fontSize: 66,
          fontWeight: 800,
          color: '#f8fafc',
          lineHeight: 1.25,
          letterSpacing: '-0.01em',
        }}
      >
        {INTRO_SEGMENT.lessonTitle}
      </h1>

      <p
        style={{
          margin: 0,
          fontSize: 28,
          fontWeight: 600,
          color: '#94a3b8',
          maxWidth: 1020,
          lineHeight: 1.5,
        }}
      >
        {INTRO_SEGMENT.subtitle}
      </p>

      {/* 4 Defense-in-Depth Pillars Preview */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 20,
          width: '100%',
          marginTop: 18,
        }}
      >
        {LAYERS.map((layer, idx) => {
          const itemProgress = spring({
            frame: Math.max(0, frame - idx * 4),
            fps,
            config: { damping: 16, stiffness: 130 },
          });
          return (
            <div
              key={layer.tech}
              style={{
                opacity: interpolate(itemProgress, [0, 1], [0.85, 1]),
                transform: `translate3d(0, ${interpolate(itemProgress, [0, 1], [10, 0])}px, 0)`,
                padding: '24px 20px',
                borderRadius: 16,
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                border: `1px solid ${layer.color}44`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div
                dir="ltr"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 18,
                  fontWeight: 700,
                  color: layer.color,
                }}
              >
                {layer.tech}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#e2e8f0' }}>
                {layer.label}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          marginTop: 10,
          fontSize: 20,
          fontWeight: 700,
          color: '#10b981',
        }}
      >
        40 سؤالاً من أوراق الوزارة الرسمية • عرض مباشر من ملف الـ PDF الأصلي
      </div>
    </div>
  );
};
