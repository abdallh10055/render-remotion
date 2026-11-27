import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';
import manifest from './video.manifest.json';
import { TIMELINE_DATA, secToFrame } from './timeline.data';
import { BackgroundStage } from '../../remotion/components/BackgroundStage';
import { IntroScene } from '../../remotion/components/IntroScene';
import { QuestionScene } from '../../remotion/components/QuestionScene';
import { OutroScene } from '../../remotion/components/OutroScene';

/**
 * Standardized VideoComposition export for Example #1:
 * NetworkSecurityAssessment (1920x1080, 30fps, 45,000 frames).
 */
export const VideoComposition: React.FC = () => {
  const introStart = secToFrame(TIMELINE_DATA.intro.startSec);
  const introDuration = secToFrame(TIMELINE_DATA.intro.endSec) - introStart;

  const outroStart = secToFrame(TIMELINE_DATA.outro.startSec);
  const outroDuration = secToFrame(TIMELINE_DATA.outro.endSec) - outroStart;

  return (
    <BackgroundStage>
      <Audio src={staticFile(manifest.audioPath)} />

      <Sequence layout="none" from={introStart} durationInFrames={introDuration}>
        <IntroScene />
      </Sequence>

      {TIMELINE_DATA.segments.map((question) => {
        const from = secToFrame(question.startSec);
        const to = secToFrame(question.endSec);
        const durationInFrames = Math.max(1, to - from);

        return (
          <Sequence
            key={question.id}
            layout="none"
            from={from}
            durationInFrames={durationInFrames}
          >
            <QuestionScene
              question={question}
              totalQuestions={TIMELINE_DATA.segments.length}
            />
          </Sequence>
        );
      })}

      <Sequence layout="none" from={outroStart} durationInFrames={outroDuration}>
        <OutroScene />
      </Sequence>
    </BackgroundStage>
  );
};

export default VideoComposition;
