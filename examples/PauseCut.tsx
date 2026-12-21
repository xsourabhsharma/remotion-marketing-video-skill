import {AbsoluteFill, Easing, interpolate, interpolateColors, random, useCurrentFrame, useVideoConfig} from "remotion";

const ink = "#112521";
const paper = "#faf7e9";
const orange = "#ff592e";

const envelope = Array.from({length: 144}, (_, i) => {
  const shape = 0.08 + 0.5 * Math.sin(i * 0.142) ** 2 + 0.31 * Math.sin(i * 0.254) ** 4;
  return (0.27 + 0.73 * random("syllable-" + i)) * shape * Math.min(1, (i % 72 + 1) / 6);
});

const eased = (t: number, from: number, to: number) =>
  interpolate(t, [from, to], [0, 1], {
    easing: Easing.bezier(0.65, 0, 0.15, 1),
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

const Mark = () => (
  <svg viewBox="0 0 110 94" width="1.2em" height="1em" fill="currentColor">
    <path d="M0 60V34H14V60ZM24 80V14H38V80ZM48 94V0H62V94ZM72 80V14H86V80ZM96 60V34H110V60Z" />
  </svg>
);

const Waveform = () => {
  const {width, height, fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const portrait = height > width;
  const y = portrait ? 1055 : 585;
  const k = portrait ? 1 : 0.8;
  const edit = eased(t, 2.05, 3.15);
  const pause = 2.4 - 2.1 * edit;
  const gap = pause * width * 0.18;
  const entry = eased(t, 0, 0.61);
  const cursor = interpolate(t, [0, 0.66, 3.6, 4.12, 4.43, 5.16],
    [-0.56 * width, -gap / 2, -0.52 * width, -gap / 2, gap / 2, width * 0.52],
    {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  const color = t < 3.6 ? 1 - eased(t, 0.72, 1.1) : 1;
  const played = interpolateColors(color, [0, 1], [ink, orange]);
  const flash = eased(t, 1.95, 2.48);
  const accent = t > 1.45 && t < 2.06;
  const step = portrait ? 15 : 19;
  return (
    <svg width={width} height={height} style={{position: "absolute", inset: 0}}>
      <g transform={`translate(${width / 2} ${y}) scale(1 ${k})`}>
        <path d={`M${-width / 2} -251h${width}M${-width / 2} 251h${width}`} stroke={ink} opacity="0.28" strokeWidth={2} />
        {Array.from({length: 83}, (_, i) => (
          <path key={i} d={`M${(i - 41) * 24} -251v${i % 5 === 1 ? 35 : 18}`}
            stroke={ink} opacity={0.5} strokeWidth={2} />
        ))}
        <rect x={-gap / 2} y={-205} width={gap} height={430} fill={orange} opacity={0.12 + 0.16 * (1 - edit)} />
        {[-1, 1].map(side => (
          <g key={side} transform={`translate(${side * gap / 2} 0)`}>
            <path d="M0 -208V226" stroke={orange} strokeWidth="6" />
            <rect x={-10} y={-207} width="20" height="54" rx={8} fill={orange} />
            <rect x={-10} y={172} width="20" height="54" rx={8} fill={orange} />
            {envelope.slice(side > 0 ? 72 : 0, side > 0 ? 144 : 72).map((amp, i) => {
              const x = side * (i + 1) * step;
              const h = 5 + amp * (276 + 125 * entry);
              const passed = x + side * gap / 2 < cursor;
              return <rect key={i} x={x - 5} y={8 - h / 2} width={10} height={h} rx="5" fill={passed ? played : ink} />;
            })}
          </g>
        ))}
        <path d={`M${-gap / 2} 8h${gap}`} stroke={orange} strokeWidth="5" strokeDasharray="4 12" />
        <g transform={`translate(0 355) scale(${1 - 0.09 * Math.sin(Math.PI * eased(t, 1.93, 2.13))})`}>
          <rect x={-230} y={-66} width={460} height={132} rx={66} fill={accent ? orange : ink} />
          <text x="0" y="19" fill={accent ? ink : paper} textAnchor="middle" fontFamily="Arial, sans-serif"
            fontWeight={700} fontSize="56" style={{fontVariantNumeric: "tabular-nums"}}>
            {pause.toFixed(1)} s pause
          </text>
          {flash > 0 && flash < 1 ? <circle r={45 + flash * 114} fill="none" stroke={orange} strokeWidth={7} opacity={1 - flash} /> : null}
        </g>
      </g>
    </svg>
  );
};

const Headline = () => {
  const {width, height, fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const portrait = height > width;
  const next = eased(t, 2.73, 3.46);
  return (
    <div style={{position: "absolute", left: 0, width, textAlign: "center", top: portrait ? 335 : 85,
      color: ink, fontFamily: "Arial, sans-serif", fontWeight: 700, fontSize: portrait ? 182 : 154,
      letterSpacing: "-0.075em", lineHeight: 0.92, height: portrait ? 400 : 191, overflow: "hidden"}}>
      {["Trim the ", "Keep the "].map((line, i) => (
        <div key={line} style={{position: "absolute", width, paddingBottom: 38, translate: `0 ${(i - next) * 114}%`}}>
          {line}{portrait ? <br /> : null}
          <span style={{fontFamily: "Georgia, serif", fontStyle: "italic", fontWeight: 400, letterSpacing: "-0.07em"}}>
            {i ? "beat." : "pause."}
          </span>
        </div>
      ))}
    </div>
  );
};

const EndCard = () => {
  const {width, height, fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const cover = eased(t, 5.48, 6.07);
  const arrival = eased(t, 5.58, 6.24);
  return (
    <AbsoluteFill style={{clipPath: `circle(${cover * 75}% at 50% 50%)`, background: orange, color: ink,
      justifyContent: "center", alignItems: "center"}}>
      <div style={{display: "flex", alignItems: "center", fontFamily: "Arial, sans-serif", fontWeight: 700,
        fontSize: height > width ? 143 : 206, letterSpacing: "-0.08em", gap: "0.15em",
        scale: 0.81 + 0.19 * arrival, opacity: arrival}}>
        <Mark />Pausecut
      </div>
    </AbsoluteFill>
  );
};

export const PauseCut = () => (
  <AbsoluteFill style={{background: paper}}>
    <Headline />
    <Waveform />
    <EndCard />
  </AbsoluteFill>
);
