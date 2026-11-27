import { Config } from '@remotion/cli/config';

/**
 * Fast-rendering Remotion configuration for long-form 1080p YouTube export.
 * - jpeg intermediate frames render significantly faster than PNG with identical visual fidelity on H.264.
 * - yuv420p + h264 ensures universal YouTube & player compatibility.
 */
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(90);
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer('angle');
