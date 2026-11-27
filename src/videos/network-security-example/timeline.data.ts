import {
  INTRO_SEGMENT,
  OUTRO_SEGMENT,
  QUESTIONS_DATA,
  QuestionSegment,
  secToFrame,
} from '../../remotion/data/questionsData';

export type { QuestionSegment };
export { INTRO_SEGMENT, OUTRO_SEGMENT, QUESTIONS_DATA, secToFrame };

/**
 * Standardized timeline export required by the GitHub Actions Render Studio contract.
 */
export const TIMELINE_DATA = {
  intro: INTRO_SEGMENT,
  segments: QUESTIONS_DATA,
  outro: OUTRO_SEGMENT,
};
