# Project setup

Inspect the target project's package manifest, lockfile, existing entry point, composition IDs and working changes. Keep its package manager and project conventions. Never scaffold over a nonempty project. Use a separate target folder for a new film. The skill folder itself is not a Remotion project.

## Start clean when needed

```bash
npx create-video@latest --yes --blank my-video
cd my-video
npx remotion versions
```

Check whether dependencies were installed before installing again. Use the equivalent local runner for pnpm, Yarn or Bun. With an existing project, keep its working Remotion version. For example, add only the packages needed by footage and transitions with `npx remotion add @remotion/media @remotion/transitions`. Align official Remotion package versions. Avoid unrelated upgrades.

## A working entry point

For a small demo, use `src/index.ts` and `src/Root.tsx` below with `src/ProductVideo.tsx` and `src/beats.ts` from [scenes](scenes.md). The entry calls `registerRoot` once. Add the composition to the existing root when working in a larger project.

```ts file=index.ts
import {registerRoot} from "remotion";
import {RemotionRoot} from "./Root";

registerRoot(RemotionRoot);
```

```tsx file=Root.tsx
import {Composition} from "remotion";
import {ProductVideo} from "./ProductVideo";
import {totalFrames} from "./beats";

export const RemotionRoot = () => (
  <Composition id="ProductVideo" component={ProductVideo}
    width={1920} height={1080} fps={30} durationInFrames={totalFrames} />
);
```

Keep fixed dimensions and frame rate on the composition. Read them with `useVideoConfig()` in child components. Keep design tokens such as `theme.color.accent` in a separate module. If duration, size or props vary by input, use [calculateMetadata](https://www.remotion.dev/docs/calculate-metadata) and validate the data before rendering.

Use `public/` beside the project's package manifest for local media and `staticFile("footage/take.mp4")` for a file inside it. Check path case, file readability, loading and font fallbacks in the actual renderer. Avoid remote requests during individual frames.

## Start a review

Use the existing development script or `npx remotion studio src/index.ts --no-open`. Open the actual local URL if browser access is available. Otherwise use [stills and range checks](preview_approval_loop.md). Run `npx remotion compositions src/index.ts` for the actual IDs and dimensions. Check scripts with the project's normal type checker.

For working examples without a new app, use the [demo guide](examples.md). For unfamiliar APIs, check the installed types and [primary sources](research_sources.md).
