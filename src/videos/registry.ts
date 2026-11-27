import { VideoPackage } from './types';
import networkSecurityManifest from './network-security-example/video.manifest.json';
import NetworkSecurityComposition from './network-security-example/VideoComposition';

/**
 * Central Registry of all Video Packages.
 * Every package added here is automatically registered in:
 *  1) Remotion CLI (src/remotion/Root.tsx) -> `npx remotion render ... <id>`
 *  2) GitHub Actions workflow (.github/workflows/render-video.yml)
 *  3) The Web Studio Player (src/App.tsx)
 */
export const VIDEO_PACKAGES: VideoPackage[] = [
  {
    manifest: networkSecurityManifest,
    component: NetworkSecurityComposition,
  },
];

export const getVideoPackageById = (id: string): VideoPackage | undefined =>
  VIDEO_PACKAGES.find((pkg) => pkg.manifest.id === id || pkg.manifest.slug === id);
