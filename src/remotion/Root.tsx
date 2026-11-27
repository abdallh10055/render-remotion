import React from 'react';
import { Composition } from 'remotion';
import { VIDEO_PACKAGES } from '../videos/registry';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {VIDEO_PACKAGES.map((pkg) => (
        <Composition
          key={pkg.manifest.id}
          id={pkg.manifest.id}
          component={pkg.component}
          durationInFrames={pkg.manifest.durationInFrames}
          fps={pkg.manifest.fps}
          width={pkg.manifest.width}
          height={pkg.manifest.height}
        />
      ))}
    </>
  );
};
