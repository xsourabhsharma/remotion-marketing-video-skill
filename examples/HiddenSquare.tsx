import {useLayoutEffect, useRef} from "react";
import {Audio} from "@remotion/media";
import {Composition, registerRoot, staticFile, useCurrentFrame} from "remotion";
import {makeTable, paintSquare} from "./CubeArt";

function Picture() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const table = useRef<ReturnType<typeof makeTable> | null>(null);
  const frame = useCurrentFrame();
  useLayoutEffect(() => {
    const c = canvas.current?.getContext("2d", {willReadFrequently: true});
    if (!c) throw new Error("No drawing surface for the cube proof");
    table.current ??= makeTable();
    paintSquare(c, table.current, frame);
  }, [frame]);
  return <canvas ref={canvas} width={1920} height={1080}/>;
}

function Film() {
  return <>
    <Picture/>
    <Audio src={staticFile("cubes.wav")} name="Maple and felt"/>
  </>;
}

const Root = () => <>
  <Composition id="HiddenSquare" component={Film} width={1920} height={1080} fps={30} durationInFrames={1320}/>
  <Composition id="HiddenPicture" component={Picture} width={1920} height={1080} fps={30} durationInFrames={1320}/>
</>;
registerRoot(Root);
