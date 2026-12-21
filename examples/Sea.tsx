import {useLayoutEffect, useRef} from "react";
import {Audio} from "@remotion/media";
import {Composition, registerRoot, staticFile, useCurrentFrame} from "remotion";
import {ocean, oceanAssets, paintOcean} from "./Shoal";

export function SeaPicture() {
  const f = useCurrentFrame();
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useRef<ReturnType<typeof oceanAssets> | null>(null);
  useLayoutEffect(() => {
    const c = canvas.current?.getContext("2d", {willReadFrequently: true});
    if (!c) throw new Error("Missing ocean canvas");
    model.current ??= oceanAssets();
    paintOcean(c, f, model.current);
  }, [f]);
  return <canvas ref={canvas} width={ocean.width} height={ocean.height} />;
}

function SeaFilm() {
  return <>
    <SeaPicture />
    <Audio src={staticFile("shoal.wav")} name="Shoal" />
  </>;
}

const format = {width:ocean.width, height:ocean.height, fps:ocean.fps, durationInFrames:ocean.frames};
const Root = () => <>
  <Composition id="Shoal" component={SeaFilm} {...format} />
  <Composition id="ShoalPicture" component={SeaPicture} {...format} />
</>;

registerRoot(Root);
