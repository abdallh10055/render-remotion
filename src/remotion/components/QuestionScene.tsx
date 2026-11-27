import React from 'react';
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { QuestionSegment, secToFrame } from '../data/questionsData';

interface QuestionSceneProps {
  question: QuestionSegment;
  totalQuestions: number;
}

export const QuestionScene: React.FC<QuestionSceneProps> = ({
  question,
  totalQuestions,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const startFrame = secToFrame(question.startSec);
  const revealOffsetFrame = Math.max(
    12,
    secToFrame(question.revealSec) - startFrame
  );

  // Smooth entrance over first 10 frames
  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 20, stiffness: 180, mass: 0.7 },
  });

  // Smooth exit over last 8 frames
  const exitOpacity = interpolate(
    frame,
    [durationInFrames - 8, durationInFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const containerOpacity = Math.min(
    interpolate(enterProgress, [0, 1], [0.88, 1]),
    exitOpacity
  );
  const containerTranslateY = interpolate(enterProgress, [0, 1], [10, 0]);

  // Non-destructive answer reveal animation triggered at exact voiceover reveal time
  const isRevealed = frame >= revealOffsetFrame;
  const revealSpring = isRevealed
    ? spring({
        frame: frame - revealOffsetFrame,
        fps,
        config: { damping: 18, stiffness: 160, mass: 0.75 },
      })
    : 0;

  const revealTranslateY = interpolate(revealSpring, [0, 1], [14, 0]);

  return (
    <div
      dir="rtl"
      style={{
        width: '100%',
        maxWidth: 1580,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 20,
        opacity: containerOpacity,
        transform: `translate3d(0, ${containerTranslateY}px, 0)`,
      }}
    >
      {/* Top Question Context Strip */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              padding: '6px 16px',
              borderRadius: 8,
              backgroundColor: 'rgba(14, 165, 233, 0.16)',
              border: '1px solid rgba(56, 189, 248, 0.38)',
              color: '#38bdf8',
              fontSize: 19,
              fontWeight: 800,
            }}
          >
            {question.questionLabel}
          </span>
          <span
            style={{
              padding: '6px 16px',
              borderRadius: 8,
              backgroundColor: 'rgba(30, 41, 59, 0.92)',
              border: '1px solid rgba(148, 163, 184, 0.24)',
              color: '#e2e8f0',
              fontSize: 18,
              fontWeight: 700,
            }}
          >
            {question.subLabel}
          </span>
        </div>

        <div
          style={{
            padding: '6px 18px',
            borderRadius: 8,
            backgroundColor: isRevealed
              ? 'rgba(16, 185, 129, 0.18)'
              : 'rgba(245, 158, 11, 0.14)',
            border: isRevealed
              ? '1px solid rgba(16, 185, 129, 0.55)'
              : '1px solid rgba(245, 158, 11, 0.4)',
            color: isRevealed ? '#34d399' : '#fbbf24',
            fontSize: 17,
            fontWeight: 800,
          }}
        >
          {isRevealed
            ? question.kind === 'mcq' && question.correctChoice
              ? `✓ الإجابة الصحيحة: ( ${question.correctChoice} )`
              : '✓ الإجابة النموذجية'
            : `سؤال ${question.index} من ${totalQuestions} • استمع للشرح`}
        </div>
      </div>

      {/* Authentic Cropped Ministry PDF Paper Card (NEVER altered or re-typed) */}
      <div
        style={{
          width: '100%',
          backgroundColor: '#ffffff',
          borderRadius: 18,
          padding: '28px 36px',
          border: isRevealed
            ? '3px solid rgba(16, 185, 129, 0.85)'
            : '3px solid rgba(148, 163, 184, 0.25)',
          boxShadow: '0 18px 42px rgba(0, 0, 0, 0.52)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Img
          src={staticFile(question.imagePath)}
          style={{
            width: '100%',
            maxHeight: 500,
            objectFit: 'contain',
            display: 'block',
          }}
        />
      </div>

      {/* Non-Destructive Answer Reveal Panel below the PDF card */}
      <div
        style={{
          width: '100%',
          minHeight: 132,
          display: 'flex',
          alignItems: 'stretch',
        }}
      >
        {isRevealed ? (
          <div
            style={{
              width: '100%',
              opacity: revealSpring,
              transform: `translate3d(0, ${revealTranslateY}px, 0)`,
              borderRadius: 16,
              backgroundColor: 'rgba(6, 78, 59, 0.32)',
              border: '1.5px solid rgba(16, 185, 129, 0.55)',
              padding: '20px 28px',
              display: 'flex',
              alignItems: 'center',
              gap: 22,
            }}
          >
            {question.kind === 'mcq' && question.correctChoice ? (
              <div
                style={{
                  minWidth: 74,
                  height: 74,
                  borderRadius: 14,
                  backgroundColor: '#10b981',
                  color: '#042f2e',
                  fontSize: 36,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {question.correctChoice}
              </div>
            ) : (
              <div
                style={{
                  padding: '10px 18px',
                  borderRadius: 12,
                  backgroundColor: 'rgba(16, 185, 129, 0.2)',
                  border: '1px solid rgba(52, 211, 153, 0.45)',
                  color: '#34d399',
                  fontSize: 20,
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                الإجابة الصح
              </div>
            )}

            <div
              style={{
                fontSize: 25,
                fontWeight: 700,
                color: '#ecfdf5',
                lineHeight: 1.55,
              }}
            >
              {question.answerSummary}
            </div>
          </div>
        ) : (
          <div
            style={{
              width: '100%',
              borderRadius: 16,
              backgroundColor: 'rgba(15, 23, 42, 0.55)',
              border: '1px dashed rgba(148, 163, 184, 0.22)',
              padding: '18px 28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#64748b',
              fontSize: 20,
              fontWeight: 600,
            }}
          >
            فكّر في الإجابة أثناء قراءة السؤال... ستظهر الإجابة النموذجية هنا فور إعلانها
          </div>
        )}
      </div>
    </div>
  );
};
