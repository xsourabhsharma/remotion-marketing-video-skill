# Code-First UI Kit Reference

Prefer real approved product media. If the design is conceptual, mark it as a mock in review and keep the fictional data out of claims. Draw just enough of the screen to make an action legible. A desktop window is useful only when context matters.

Start from the real brand. The dark palette and 1480px shell below are sample values for a landscape shot. On a phone, cut to a detail and rearrange the control and result vertically. Check the actual exported size. Load fonts from permitted sources and verify the fallback in the renderer.

## Theme Contract

Keep fixed canvas dimensions on the composition.

```ts file=theme.ts
export const theme = {
  color: {
    bg: "#07080b",
    surface: "#101319",
    surface2: "#171b23",
    line: "rgba(255,255,255,0.12)",
    text: "#f7f8fb",
    muted: "#9aa3b2",
    accent: "#6ee7b7",
    warning: "#f8c15c",
  },
  radius: {sm: 8, md: 12, lg: 20},
  shadow: {
    panel: "0 28px 90px rgba(0,0,0,0.45)",
    glow: "0 0 42px rgba(110,231,183,0.22)",
  },
  font: {
    sans: "Inter, system-ui, sans-serif",
    mono: "JetBrains Mono, ui-monospace, monospace",
  },
};
```

## Browser Shell

```tsx file=BrowserShell.tsx
import {theme} from "./theme";

export const BrowserShell: React.FC<{
  url?: string;
  children: React.ReactNode;
}> = ({url = "app.example.com", children}) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      width: 1480,
      height: 840,
      overflow: "hidden",
      borderRadius: 18,
      background: theme.color.surface,
      border: `1px solid ${theme.color.line}`,
      boxShadow: theme.shadow.panel,
    }}
  >
    <div
      style={{
        height: 48,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "0 16px",
        borderBottom: `1px solid ${theme.color.line}`,
      }}
    >
      {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
        <div key={color} style={{width: 12, height: 12, borderRadius: 999, background: color}} />
      ))}
      <div
        style={{
          marginLeft: 24,
          height: 28,
          minWidth: 420,
          borderRadius: 8,
          background: "rgba(255,255,255,0.06)",
          color: theme.color.muted,
          display: "flex",
          alignItems: "center",
          padding: "0 12px",
          font: `500 13px ${theme.font.sans}`,
        }}
      >
        {url}
      </div>
    </div>
    {children}
  </div>
);
```

## Dashboard Mock UI

Here the numbers are counts within one fictional import. Use domain labels and make the arithmetic agree.

```tsx file=DashboardMock.tsx
import {theme} from "./theme";

const metrics = [
  {label: "Rows read", value: "84"},
  {label: "Ready to import", value: "81"},
  {label: "Need review", value: "3"},
];

export const DashboardMock = () => (
  <div style={{display: "grid", gridTemplateColumns: "260px 1fr", flex: 1, minHeight: 0}}>
    <aside style={{padding: 24, borderRight: `1px solid ${theme.color.line}`}}>
      <div style={{font: `800 22px ${theme.font.sans}`, color: theme.color.text}}>Imports</div>
      {["Files", "Review", "History", "Settings"].map((item, index) => (
        <div
          key={item}
          style={{
            marginTop: index === 0 ? 34 : 10,
            padding: "12px 14px",
            borderRadius: 10,
            color: index === 1 ? theme.color.text : theme.color.muted,
            background: index === 1 ? "rgba(110,231,183,0.13)" : "transparent",
          }}
        >
          {item}
        </div>
      ))}
    </aside>
    <main style={{padding: 34}}>
      <div style={{font: `800 38px ${theme.font.sans}`, color: theme.color.text}}>
        Check three rows before importing
      </div>
      <div style={{display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18, marginTop: 28}}>
        {metrics.map((metric) => (
          <div key={metric.label} style={{padding: 22, borderRadius: 16, background: theme.color.surface2}}>
            <div style={{color: theme.color.muted, font: `600 28px ${theme.font.sans}`}}>{metric.label}</div>
            <div style={{color: theme.color.text, font: `800 60px ${theme.font.sans}`, marginTop: 12}}>
              {metric.value}
            </div>
          </div>
        ))}
      </div>
    </main>
  </div>
);
```

## Number Ticker

```tsx file=NumberTicker.tsx
import {interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";

export const NumberTicker = ({
  from,
  to,
  start,
  suffix = "",
}: {
  from: number;
  to: number;
  start: number;
  suffix?: string;
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = Math.min(1, spring({frame: frame - start, fps, config: {damping: 22, stiffness: 90}}));
  const value = Math.round(interpolate(p, [0, 1], [from, to]));
  return <>{value}{suffix}</>;
};
```

## Text Reveal Patterns

Use typing for prompts and commands. Reveal whole phrases for reading. This example needs Intl.Segmenter. For a long script, segment once when preparing data.

```tsx file=Typewriter.tsx
import {interpolate, useCurrentFrame, useVideoConfig} from "remotion";

export const Typewriter = ({text, start, charsPerSecond = 22}: {
  text: string;
  start: number;
  charsPerSecond?: number;
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!text) return null;
  if (!Number.isFinite(charsPerSecond) || charsPerSecond <= 0) throw new Error("Typing rate must be positive.");
  const units = Array.from(new Intl.Segmenter(undefined, {granularity: "grapheme"}).segment(text), s => s.segment);
  const count = Math.floor(
    interpolate(frame - start, [0, (units.length / charsPerSecond) * fps], [0, units.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );
  return <>{units.slice(0, count).join("")}</>;
};
```

## 3D and Procedural Visuals

Use `@remotion/three`, `three`, and React Three Fiber for 3D only when it helps the message. Let the shot reveal a spatial relationship.

SVG paths and CSS gradients can carry these details.

- Data flows
- Radar sweeps
- Abstract grids
- Product architecture diagrams
- Progress rings
- Timeline paths

Do not add image, video, audio, or font assets to this skill repository.
