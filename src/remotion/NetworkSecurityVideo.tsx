import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';
import {
  AUDIO_FILE_PATH,
  INTRO_SEGMENT,
  OUTRO_SEGMENT,
  QUESTIONS_DATA,
  secToFrame,
} from './data/questionsData';
import { BackgroundStage } from './components/BackgroundStage';
import { IntroScene } from './components/IntroScene';
import { QuestionScene } from './components/QuestionScene';
import { OutroScene } from './components/OutroScene';

export const NetworkSecurityVideo: React.FC = () => {
  const introStart = secToFrame(INTRO_SEGMENT.startSec);
  const introDuration = secToFrame(INTRO_SEGMENT.endSec) - introStart;

  const outroStart = secToFrame(OUTRO_SEGMENT.startSec);
  const outroDuration = secToFrame(OUTRO_SEGMENT.endSec) - outroStart;

  return (
    <BackgroundStage>
      {/* Master Voiceover Track */}
      <Audio src={staticFile(AUDIO_FILE_PATH)} />

      {/* Opening Title Sequence */}
      <Sequence layout="none" from={introStart} durationInFrames={introDuration}>
        <IntroScene />
      </Sequence>

      {/* 40 Synchronized Authentic PDF Question Sequences */}
      {QUESTIONS_DATA.map((question) => {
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
              totalQuestions={QUESTIONS_DATA.length}
            />
          </Sequence>
        );
      })}

      {/* Closing Recap Sequence */}
      <Sequence layout="none" from={outroStart} durationInFrames={outroDuration}>
        <OutroScene />
      </Sequence>
    </BackgroundStage>
  );
};
