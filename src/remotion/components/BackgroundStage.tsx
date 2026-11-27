import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { QUESTIONS_DATA, secToFrame } from '../data/questionsData';

interface BackgroundStageProps {
  children: React.ReactNode;
}

const formatTimecode = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const BackgroundStage: React.FC<BackgroundStageProps> = ({ children }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const currentSec = frame / fps;
  const totalSec = durationInFrames / fps;
  const progressRatio = interpolate(frame, [0, durationInFrames - 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Determine active question for top contextual bar
  const activeQuestion = QUESTIONS_DATA.find((q) => {
    const startF = secToFrame(q.startSec);
    const endF = secToFrame(q.endSec);
    return frame >= startF && frame < endF;
  });

  return (
    <div
      dir="rtl"
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#05070e',
        color: '#f8fafc',
        fontFamily: "'Cairo', 'Segoe UI', Tahoma, sans-serif",
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Lightweight static cyber-grid backdrop (zero blur filters for fast rendering) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(56, 189, 248, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(56, 189, 248, 0.035) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle top radial accent via static CSS gradient (no blur cost) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 75% 45% at 50% 0%, rgba(14, 165, 233, 0.11) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Top Educational Header Bar */}
      <header
        style={{
          position: 'relative',
          zIndex: 10,
          height: 76,
          padding: '0 64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
          backgroundColor: 'rgba(8, 12, 24, 0.92)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              backgroundColor: 'rgba(14, 165, 233, 0.15)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#38bdf8',
              fontWeight: 800,
              fontSize: 18,
            }}
          >
            🛡️
          </div>
          <div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 800,
                color: '#f1f5f9',
                lineHeight: 1.2,
              }}
            >
              تصميم أمان الشبكات — حل تقييمات الوزارة
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: '#94a3b8',
              }}
            >
              الوحدة الثانية: الأمن السيبراني • الصف الثاني الثانوي
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {activeQuestion ? (
            <>
              <div
                style={{
                  padding: '6px 16px',
                  borderRadius: 8,
                  backgroundColor: 'rgba(30, 41, 59, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                  fontSize: 15,
                  fontWeight: 700,
                  color: '#cbd5e1',
                }}
              >
                {activeQuestion.sectionLabel}
              </div>
              <div
                style={{
                  padding: '6px 16px',
                  borderRadius: 8,
                  backgroundColor: 'rgba(14, 165, 233, 0.14)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  fontSize: 15,
                  fontWeight: 800,
                  color: '#38bdf8',
                  fontFamily: "'JetBrains Mono', monospace",
                }}
              >
                {activeQuestion.index} / {QUESTIONS_DATA.length}
              </div>
            </>
          ) : (
            <div
              style={{
                padding: '6px 16px',
                borderRadius: 8,
                backgroundColor: 'rgba(14, 165, 233, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                fontSize: 15,
                fontWeight: 700,
                color: '#38bdf8',
              }}
            >
              الشرح الكامل بالصوت والصورة
            </div>
          )}
        </div>
      </header>

      {/* Main Content Stage */}
      <main
        style={{
          position: 'relative',
          zIndex: 5,
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '28px 64px 36px',
        }}
      >
        {children}
      </main>

      {/* Subtle Bottom Progress Footer */}
      <footer
        style={{
          position: 'relative',
          zIndex: 10,
          height: 44,
          padding: '0 64px',
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          backgroundColor: 'rgba(8, 12, 24, 0.92)',
          borderTop: '1px solid rgba(148, 163, 184, 0.12)',
        }}
      >
        <div
          dir="ltr"
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 13,
            fontWeight: 700,
            color: '#94a3b8',
            minWidth: 112,
          }}
        >
          {formatTimecode(currentSec)} / {formatTimecode(totalSec)}
        </div>

        {/* Deterministic Progress Track */}
        <div
          dir="ltr"
          style={{
            flex: 1,
            height: 6,
            borderRadius: 999,
            backgroundColor: 'rgba(148, 163, 184, 0.16)',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <div
            style={{
              width: `${progressRatio * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 55%, #10b981 100%)',
              borderRadius: 999,
            }}
          />
        </div>

        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: '#64748b',
          }}
        >
          {Math.round(progressRatio * 100)}%
        </div>
      </footer>
    </div>
  );
};
