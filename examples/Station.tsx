import {AbsoluteFill, Img, staticFile} from "remotion";
import {Poster, flex, grotesk, middle, rect} from "./Poster";
import {clamp} from "./DesignTools";
import type {SculptureProps} from "./TurnObject";

type Props = Pick<SculptureProps, "model" | "optical"> & {f: number};

function TileStation({model, f}: Omit<Props, "optical">) {
  const pan = (f / 191 - 0.5) * 2;
  const view = clamp((f - 46) / 99) * 120;
  const size = 0.642 + 0.024 * (1 - pan * pan);
  const mesh = "repeating-linear-gradient(to bottom,transparent 0 52px,#0728225e 52px 54px),repeating-linear-gradient(to right,transparent 0 133px,#07282242 133px 135px)";
  const pillars = [1, -1].map(sign => {
    const left = 960 + (sign * 1785 - pan * 1555) - 267;
    return <div key={sign} style={{...rect(left, -104, 534, 1320), transform: `skewY(${sign * 3.1}deg)`,
      filter: "blur(3px)", borderRadius: 19, overflow: "hidden", boxShadow: "0 0 26px #04111530",
      background: "linear-gradient(90deg,#0d3531 0%,#205b53 47%,#113634 48%,#041e21 50%,#08211d 89%,#153932)"}}>
      <AbsoluteFill style={{background: "repeating-linear-gradient(0deg,transparent 0 169px,#031c20 169px 175px,#366660 175px 179px)"}}/>
      <div style={{...rect(0, 476, 534, 35), background: "linear-gradient(to right,#d1891d,#e9b129 47%,#704915 49%,#ac7323)"}} />
      <AbsoluteFill style={{background: "linear-gradient(0deg,#001519cf,transparent 49%,#a8f5fb2b 66%,transparent 90%)"}} />
    </div>;
  });
  return <AbsoluteFill style={{background: "#152827", overflow: "hidden", fontFamily: grotesk}}>
    <AbsoluteFill style={{perspective: 1730}}>
      <AbsoluteFill style={{transform: `translateX(${-24 * pan}px) scale(${size / 0.653}) rotateY(${pan * 25}deg)`}}>
        <div style={{...rect(-2040, -146, 6000, 1160),
          background: mesh + ",linear-gradient(#25362d,#bfcdc0 15%,#397365 15%,#367263 20%,#cbcfc0 20%,#889b92 79%,#154e45 79%,#082a27 96%,#111f1d 96%)"}} />
        <div style={{...rect(-1880, 19, 5800, 35), background: "#0a1918"}} />
        <div style={{...rect(-1880, 24, 5800, 24), background: "repeating-linear-gradient(90deg,#fffce4 0 471px,#14352c 471px 484px)", boxShadow: "0 12px 48px #eaffd4"}} />
        {[-1, 1].map(sign => <div key={sign} style={{...rect(960 + sign * 904 - 175, 355, 350, 99), ...flex,
          background: "#101818", boxShadow: "0 6px 9px #08120b68", color: "white", fontSize: 48,
          fontWeight: 600, letterSpacing: "-.055em", padding: 15, gap: 15}}>
          <div style={{...middle, width: 65, height: 65, color: "#121715", background: "#fdbe33"}}>3</div>
          {sign === 1 ? "North Hall" : "West Exit"}
        </div>)}
        <div style={{...rect(320, 170, 1280, 720), boxShadow: "0 0 0 9px #151815, 0 0 0 12px #99a096,0 0 0 23px #1a211e,0 26px 28px #17251c9e"}}>
          <Poster scale={2 / 3} {...{model, view}} optical={false} />
          <AbsoluteFill style={{background: "linear-gradient(137deg,transparent 33%,#fff4 45%,transparent 67%)",
            transform: `translateX(${pan * 143}px)`}} />
        </div>
        <div style={{...rect(-1740, 1003, 5400, 400), background: "linear-gradient(180deg,#283433,#62706e)"}}>
          <div style={{...rect(1880, -1, 1640, 280), filter: "blur(38px)", background: "#dbe4cc44"}} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
    {pillars}
  </AbsoluteFill>;
}

export function Station({f, model, optical}: Props) {
  const frame = Math.max(0, Math.min(optical ? 180 : 191, Math.round(f)));
  return <AbsoluteFill style={{background: "#06110f", overflow: "hidden"}}>
    {optical ? <Img style={{width: 1920, height: 1080}} src={staticFile(`turn/station/${String(frame).padStart(3, "0")}.png`)} />
      : <TileStation f={frame} model={model} />}
    <AbsoluteFill style={{background: "radial-gradient(ellipse at 50% 50%,transparent 48%,#0a18142b 90%,#0a181455 110%)"}} />
  </AbsoluteFill>;
}
