import {Audio, Video} from "@remotion/media";
import {AbsoluteFill, Composition, Easing, Sequence, interpolate, registerRoot, staticFile, useCurrentFrame, useVideoConfig} from "remotion";

const glide = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {
  easing: Easing.bezier(0.67, 0, 0.2, 1),
  extrapolateLeft: "clamp", extrapolateRight: "clamp",
});

const Posters = () => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const spread = glide(t, 0.2, 1.02);
  const zoom = glide(t, 3.43, 4.15);
  const size = 840 - 244 * spread + 278 * zoom;
  return (
    <AbsoluteFill style={{backgroundColor: "#fff2cc"}}>
      {[-1, 1, 0].map(column => (
        <div key={column} style={{position: "absolute", left: 960 - size / 2 + column * (size + 24),
          top: 540 - size / 2, width: size, height: size, opacity: column === 0 ? 1 : spread,
          boxShadow: `0 ${14 * spread}px ${35 * spread}px rgba(100,55,25,${0.17 * spread})`}}>
          <Video name="Print pass" muted src={staticFile("cuts/Offset.mp4")}
            trimBefore={30 + column * 6} playbackRate={1.5}
            style={{width: "100%", height: "100%"}} />
        </div>
      ))}
    </AbsoluteFill>
  );
};

const SoundEdit = () => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const slide = 1 - glide(t, 0, 0.55);
  return (
    <AbsoluteFill style={{background: "#faf7e9", overflow: "hidden"}}>
      {[-1, 1].map(side => (
        <div key={side} style={{position: "absolute", left: side < 0 ? 0 : 1264, width: 656,
          height: 1080, overflow: "hidden", translate: `${side * slide * 100}% 0`}}>
          <Video name="Wave detail" muted src={staticFile("cuts/Pausecut.mp4")} trimBefore={15}
            playbackRate={1.25} style={{position: "absolute", left: side < 0 ? -180 : -1864,
              top: -2098, width: 2700, height: 4800}} />
        </div>
      ))}
      <Video name="Phone edit" muted src={staticFile("cuts/Pausecut.mp4")}
        trimBefore={15} playbackRate={1.25}
        style={{position: "absolute", left: 656, top: 0, width: 608, height: 1080}} />
    </AbsoluteFill>
  );
};

const Credit = () => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const appear = glide(t, 0.21, 0.88);
  const command = "npx skills add xsourabhsharma/remotion-marketing-video-skill";
  const typed = Math.round(command.length * glide(t, 0.79, 2.3));
  return (
    <AbsoluteFill>
      {["#ff5527", "#151819"].map((color, i) => (
        <AbsoluteFill key={color} style={{background: color, clipPath: `inset(${(1 - glide(t, i * 0.11, 0.38 + i * 0.11)) * 100}% 0 0)`}} />
      ))}
      <AbsoluteFill style={{color: "#fff7e5", alignItems: "center", justifyContent: "center",
        fontFamily: "Arial, sans-serif", opacity: appear, translate: `0 ${70 * (1 - appear)}px`}}>
        <div style={{display: "flex", gap: 13, marginBottom: 50}}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{width: 40, height: 115, background: ["#ff5a29", "#ff9753", "#ffe4ac"][i],
              transform: `skewX(-23deg) scaleY(${glide(t, 0.28 + i * 0.08, 0.77 + i * 0.08) * (1 + 0.085 * Math.sin(4 * t - i * 1.3))})`}} />
          ))}
        </div>
        <div style={{fontSize: 86, fontFamily: "Georgia, serif", fontStyle: "italic", letterSpacing: "-0.05em"}}>A video skill for</div>
        <div style={{fontSize: 231, lineHeight: 1, fontWeight: 700, letterSpacing: "-0.082em", paddingRight: 14}}>Remotion</div>
        <div style={{fontSize: 43, marginTop: 79, fontFamily: "Consolas, monospace", opacity: glide(t, 0.66, 1)}}>
          <span style={{color: "#ff9753"}}>{command.slice(0, Math.min(15, typed))}</span>
          {command.slice(15, Math.max(15, typed))}
          <span style={{opacity: 1 - glide(t, 2.31, 2.53)}}>|</span>
          <span style={{visibility: "hidden"}}>{command.slice(typed)}</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Reel = () => (
  <AbsoluteFill style={{background: "#151819"}}>
    <Video name="Approach" muted src={staticFile("cuts/Umbra.mp4")} trimBefore={36} durationInFrames={120}
      style={{width: "100%", height: "100%"}} />
    <Sequence name="Print" from={120} durationInFrames={120}><Posters /></Sequence>
    <Sequence name="Trim" from={240} durationInFrames={127}><SoundEdit /></Sequence>
    <Sequence name="Credit" from={352} durationInFrames={128}><Credit /></Sequence>
    <Audio name="Reel mix" src={staticFile("studies/reel.wav")} />
  </AbsoluteFill>
);

registerRoot(() => <Composition id="Reel" component={Reel} width={1920} height={1080} fps={30} durationInFrames={480} />);
