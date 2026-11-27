import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { OUTRO_SEGMENT } from '../data/questionsData';

const SUMMARY_BADGES = [
  'الفترة الأولى: المهام الأدائية والواجبات',
  'الفترة الثانية: المهام الأدائية والأداءات',
  'التقييم الأسبوعي: النموذج (A)',
  'التقييم الأسبوعي: النموذج (B)',
  'التقييم الأسبوعي: النموذج (C)',
];

export const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const translateY = interpolate(enterSpring, [0, 1], [24, 0]);

  return (
    <div
      dir="rtl"
      style={{
        width: '100%',
        maxWidth: 1320,
        opacity: interpolate(enterSpring, [0, 1], [0.9, 1]),
        transform: `translate3d(0, ${translateY}px, 0)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 26,
      }}
    >
      <div
        style={{
          width: 84,
          height: 84,
          borderRadius: 20,
          backgroundColor: 'rgba(16, 185, 129, 0.16)',
          border: '2px solid rgba(16, 185, 129, 0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 42,
          color: '#34d399',
        }}
      >
        ✓
      </div>

      <h2
        style={{
          margin: 0,
          fontSize: 52,
          fontWeight: 800,
          color: '#f8fafc',
          lineHeight: 1.3,
        }}
      >
        {OUTRO_SEGMENT.title}
      </h2>

      <p
        style={{
          margin: 0,
          fontSize: 26,
          fontWeight: 600,
          color: '#94a3b8',
        }}
      >
        {OUTRO_SEGMENT.subtitle}
      </p>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 14,
          marginTop: 10,
        }}
      >
        {SUMMARY_BADGES.map((item) => (
          <div
            key={item}
            style={{
              padding: '10px 20px',
              borderRadius: 10,
              backgroundColor: 'rgba(15, 23, 42, 0.9)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              color: '#e2e8f0',
              fontSize: 18,
              fontWeight: 700,
            }}
          >
            ✓ {item}
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 14,
          padding: '14px 32px',
          borderRadius: 12,
          backgroundColor: 'rgba(14, 165, 233, 0.16)',
          border: '1px solid rgba(56, 189, 248, 0.45)',
          color: '#38bdf8',
          fontSize: 24,
          fontWeight: 800,
        }}
      >
        بالتوفيق يا أبطال • لا تنسَ الإعجاب والاشتراك في القناة
      </div>
    </div>
  );
};
