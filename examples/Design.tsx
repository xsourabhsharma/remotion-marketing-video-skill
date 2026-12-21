import {Audio} from "@remotion/media";
import {AbsoluteFill, Composition, registerRoot, staticFile, useCurrentFrame} from "remotion";
import {Composer, Wordmark, ink, mix, out, step} from "./DesignTools";
import {pace} from "./DesignTime";
import {Editor} from "./Editor";
import {flex, middle, rect, ui} from "./Poster";
import {Station} from "./Station";
import {useGeometry} from "./TurnObject";

function EndCard({f}: {f: number}) {
  const open = step(f, 899, 933);
  const caption = out(f, 927, 955);
  const caret = step(f, 889, 896) * (1 - step(f, 912, 922));
  return <AbsoluteFill style={{...middle, background: "white", color: ink, fontFamily: ui}}>
    <div style={{...rect(0, 406, 1920, 181), ...middle, transform: `translateY(${(1 - caption) * 40}px)`,
      clipPath: `inset(0 ${(1 - open) * 50}% 0 ${(1 - open) * 50}%)`}}>
      <Wordmark size={124} />
    </div>
    <div style={{...rect(954, 463, 12, 148), background: ink, opacity: caret, borderRadius: 6}} />
    <div style={{...rect(0, 618 + (1 - caption) * 20, 1920, 69), ...flex, justifyContent: "center", opacity: caption,
      color: "#656562", fontSize: 32, fontWeight: 400, letterSpacing: "-.022em"}}>An independent product concept</div>
  </AbsoluteFill>;
}

export function DesignPicture({optical}: {optical: boolean}) {
  const f = useCurrentFrame();
  const model = useGeometry();
  if (!model) return null;
  const closing = step(f, 870, 896);
  const width = mix(1920, 12, closing);
  const height = mix(1080, 148, closing);
  return <AbsoluteFill style={{background: "white", overflow: "hidden"}}>
    {f < 184 && <Composer f={f} />}
    {f > 166 && f < pace.ride && <Editor {...{f, model, optical}} />}
    {f >= 870 && <EndCard f={f} />}
    {f >= pace.ride && f < pace.end && <div style={{...rect(960 - width / 2, 540 - height / 2, width, height),
      overflow: "hidden", borderRadius: 42 * closing}}>
      <div style={{...rect(width / 2 - 960, height / 2 - 540, 1920, 1080), transform: `scale(${height / 1080})`}}>
        <Station f={f - pace.ride} model={model} optical={optical} />
      </div>
      <AbsoluteFill style={{background: ink, opacity: step(f, 885, 896)}} />
    </div>}
  </AbsoluteFill>;
}

function Film({optical}: {optical: boolean}) {
  return <>
    <DesignPicture optical={optical} />
    <Audio name="Fold and turn" src={staticFile("turn/mix.wav")} />
  </>;
}
const Ink = () => <Film optical={false} />;
const Studio = () => <Film optical />;
const format = {width: 1920, height: 1080, fps: pace.fps, durationInFrames: pace.frames};

export const Design = () => <>
  <Composition id="ChatGPTDesign" component={Ink} {...format} />
  <Composition id="ChatGPTDesignStudio" component={Studio} {...format} />
</>;

registerRoot(Design);
